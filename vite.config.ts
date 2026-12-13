import https from 'node:https'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

const ICY_ALLOWED_HOSTS = new Set([
  'media-ice.musicradio.com',
  'media-the.musicradio.com',
  'media-ssl.musicradio.com',
  'listen-misoul.sharp-stream.com',
  'admin.stream.rinse.fm',
  'radio.canstream.co.uk',
  'stream-al.planetradio.co.uk',
  'stream-mz.planetradio.co.uk',
  'edge-bauerall-01-gos2.sharp-stream.com',
])

const AUDIO_PROXY_ALLOWED_HOSTS = new Set([
  ...ICY_ALLOWED_HOSTS,
  'stream.live.vc.bbcmedia.co.uk',
  'as-hls-ww-live.akamaized.net',
])

function proxyRadioAudioStream(
  targetUrl: string,
  clientReq: IncomingMessage,
  clientRes: ServerResponse,
  hops = 0
): void {
  if (hops > 3) {
    clientRes.statusCode = 502
    clientRes.end('Too many redirects')
    return
  }
  let parsed: URL
  try {
    parsed = new URL(targetUrl)
  } catch {
    clientRes.statusCode = 400
    clientRes.end('Invalid URL')
    return
  }
  if (parsed.protocol !== 'https:' || (hops === 0 && !AUDIO_PROXY_ALLOWED_HOSTS.has(parsed.hostname))) {
    clientRes.statusCode = 403
    clientRes.end('Host not allowed')
    return
  }

  const upstreamReq = https.get(
    targetUrl,
    {
      headers: {
        'User-Agent': 'QashqaiDashboard/3.1',
      },
      timeout: 12000,
    },
    (upstreamRes) => {
      const code = upstreamRes.statusCode ?? 200
      if ([301, 302, 307, 308].includes(code) && upstreamRes.headers.location) {
        const nextUrl = new URL(upstreamRes.headers.location, targetUrl).toString()
        upstreamRes.resume()
        proxyRadioAudioStream(nextUrl, clientReq, clientRes, hops + 1)
        return
      }
      clientRes.statusCode = code
      clientRes.setHeader('Access-Control-Allow-Origin', '*')
      clientRes.setHeader('Cache-Control', 'no-store')
      clientRes.setHeader(
        'Content-Type',
        upstreamRes.headers['content-type'] || 'audio/mpeg'
      )
      upstreamRes.pipe(clientRes)
    }
  )

  upstreamReq.on('timeout', () => {
    upstreamReq.destroy()
    if (!clientRes.headersSent) {
      clientRes.statusCode = 504
      clientRes.end('Upstream timeout')
    }
  })

  upstreamReq.on('error', () => {
    if (!clientRes.headersSent) {
      clientRes.statusCode = 502
      clientRes.end('Upstream error')
    }
  })

  clientReq.on('close', () => {
    upstreamReq.destroy()
  })
}

function fetchIcyStreamTitle(targetUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    let parsed: URL
    try {
      parsed = new URL(targetUrl)
    } catch {
      resolve(null)
      return
    }
    if (parsed.protocol !== 'https:' || !ICY_ALLOWED_HOSTS.has(parsed.hostname)) {
      resolve(null)
      return
    }

    let settled = false
    const finish = (title: string | null) => {
      if (settled) return
      settled = true
      resolve(title)
    }

    const req = https.get(
      targetUrl,
      {
        headers: {
          'Icy-MetaData': '1',
          'User-Agent': 'QashqaiDashboard/3.1',
        },
        timeout: 5000,
      },
      (res) => {
        const rawMetaint = res.headers['icy-metaint']
        const metaint = Number(Array.isArray(rawMetaint) ? rawMetaint[0] : rawMetaint)
        if (!Number.isFinite(metaint) || metaint <= 0) {
          req.destroy()
          res.destroy()
          finish(null)
          return
        }

        let audioRemaining = metaint
        let metaRemaining = -1
        const metaChunks: Buffer[] = []

        res.on('data', (chunk: Buffer) => {
          let offset = 0
          while (offset < chunk.length) {
            if (audioRemaining > 0) {
              const skip = Math.min(audioRemaining, chunk.length - offset)
              audioRemaining -= skip
              offset += skip
              continue
            }
            if (metaRemaining === -1) {
              const lenByte = chunk[offset]
              offset += 1
              metaRemaining = lenByte * 16
              if (metaRemaining === 0) {
                req.destroy()
                res.destroy()
                finish(null)
                return
              }
              continue
            }
            const take = Math.min(metaRemaining, chunk.length - offset)
            metaChunks.push(chunk.subarray(offset, offset + take))
            metaRemaining -= take
            offset += take
            if (metaRemaining === 0) {
              const raw = Buffer.concat(metaChunks).toString('utf8').replace(/\0+$/g, '')
              const match = raw.match(/StreamTitle='([^']*)'/)
              const clean = match?.[1]?.trim() ?? ''
              req.destroy()
              res.destroy()
              if (!clean || /^now playing info goes here$/i.test(clean)) {
                finish(null)
              } else {
                finish(clean.replace(/\s+-\s+/, ' — '))
              }
              return
            }
          }
        })

        res.on('error', () => finish(null))
        res.on('end', () => finish(null))
      }
    )

    req.on('timeout', () => {
      req.destroy()
      finish(null)
    })
    req.on('error', () => finish(null))
  })
}

function attachIcyMiddleware(middlewares: {
  use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void
}) {
  middlewares.use((req, res, next) => {
    if (!req.url) {
      next()
      return
    }
    if (req.url.startsWith('/api/radio-audio')) {
      const reqUrl = new URL(req.url, 'http://localhost')
      const target = reqUrl.searchParams.get('url') || ''
      proxyRadioAudioStream(target, req, res)
      return
    }
    if (!req.url.startsWith('/api/radio-icy')) {
      next()
      return
    }
    const reqUrl = new URL(req.url, 'http://localhost')
    const target = reqUrl.searchParams.get('url') || ''
    fetchIcyStreamTitle(target)
      .then((title) => {
        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(JSON.stringify({ title }))
      })
      .catch(() => {
        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ title: null }))
      })
  })
}

function radioIcyPlugin(): Plugin {
  return {
    name: 'radio-icy-metadata',
    configureServer(server) {
      attachIcyMiddleware(server.middlewares)
    },
    configurePreviewServer(server) {
      attachIcyMiddleware(server.middlewares)
    },
  }
}

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  plugins: [react(), tailwindcss(), radioIcyPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/api/bbc-rms': {
        target: 'https://rms.api.bbc.co.uk',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/bbc-rms/, ''),
      },
      '/api/planet-radio': {
        target: 'https://listenapi.planetradio.co.uk',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/planet-radio/, ''),
      },
    },
  },
  preview: {
    proxy: {
      '/api/bbc-rms': {
        target: 'https://rms.api.bbc.co.uk',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/bbc-rms/, ''),
      },
      '/api/planet-radio': {
        target: 'https://listenapi.planetradio.co.uk',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/planet-radio/, ''),
      },
    },
  },
})
