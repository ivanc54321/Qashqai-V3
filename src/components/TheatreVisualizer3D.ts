import * as THREE from 'three';
import { sampleTheatreAudioBands } from '../utils/audioAnalyser';

export type TheatreShaderPreset =
  | 'obsidian-gold'
  | 'electric'
  | 'cyan'
  | 'synthwave'
  | 'emerald'
  | 'rainbow';

export interface TheatreVisualConfig {
  preset: TheatreShaderPreset;
  accentColor: string;
  rainbowMode: boolean;
  glowIntensity: number;
  showGrid: boolean;
  gridOpacity: number;
  showReflections: boolean;
  showPeakCaps: boolean;
  barWidth: number;
  releaseSpeed: number;
  centeredLayout: boolean;
  autoOrbit: boolean;
  bassTrim: number;
  gain: number;
}

export const DEFAULT_THEATRE_VISUAL_CONFIG: TheatreVisualConfig = {
  preset: 'obsidian-gold',
  accentColor: '#f5b856',
  rainbowMode: false,
  glowIntensity: 1.0,
  showGrid: false,
  gridOpacity: 1.0,
  showReflections: true,
  showPeakCaps: false,
  barWidth: 0.78,
  releaseSpeed: 10,
  centeredLayout: true,
  autoOrbit: false,
  bassTrim: 0.7,
  gain: 1.15,
};

export const THEATRE_SHADER_PRESETS: Record<
  TheatreShaderPreset,
  { label: string; hex: string; rainbow: boolean }
> = {
  'obsidian-gold': { label: 'Obsidian Gold (Reference)', hex: '#f5b856', rainbow: false },
  electric: { label: 'Electric Blue', hex: '#3370ff', rainbow: false },
  cyan: { label: 'Cyber Cyan', hex: '#00d8ff', rainbow: false },
  synthwave: { label: 'Synthwave Magenta', hex: '#ff2e97', rainbow: false },
  emerald: { label: 'Emerald Matrix', hex: '#14f195', rainbow: false },
  rainbow: { label: 'Rainbow Spectrum', hex: '#f5b856', rainbow: true },
};

const N_BARS = 17;
const BAR_SPACING = 0.80;
const BASE_BAR_WIDTH = 0.62;
const START_X = -6.40;
const BAR_Z = -3.35;

// Reference silhouette matching the 17-bar Obsidian-Gold equalizer behind the Qashqai
const STATIC_HEIGHTS = [
  0.13, 0.13, 0.14, 0.18,
  0.32, 0.60, 1.02, 1.62,
  3.15, 2.75, 1.48, 0.56,
  0.22, 0.15, 0.13, 0.13, 0.13,
];

const CENTERED_MAP = [8, 9, 7, 10, 6, 11, 5, 12, 4, 13, 3, 14, 2, 15, 1, 16, 0];

function hslColorForIndex(i: number): THREE.Color {
  const c = new THREE.Color();
  c.setHSL(i / N_BARS, 0.95, 0.62);
  return c;
}

export class TheatreVisualizer3D {
  public readonly group = new THREE.Group();

  private readonly currentHeights: number[] = [...STATIC_HEIGHTS];
  private readonly targetHeights: number[] = [...STATIC_HEIGHTS];
  private readonly peakHeights: number[] = [...STATIC_HEIGHTS];
  private readonly peakHoldTimers = new Float32Array(N_BARS);

  private readonly floorGeo: THREE.PlaneGeometry;
  private readonly floorMat: THREE.ShaderMaterial;
  private readonly floorMesh: THREE.Mesh;

  private readonly unitBox: THREE.BoxGeometry;
  private readonly capBox: THREE.BoxGeometry;

  private readonly barMeshes: THREE.Mesh[] = [];
  private readonly reflMeshes: THREE.Mesh[] = [];
  private readonly capMeshes: THREE.Mesh[] = [];

  private readonly accentColor = new THREE.Color(DEFAULT_THEATRE_VISUAL_CONFIG.accentColor);
  private config: TheatreVisualConfig = { ...DEFAULT_THEATRE_VISUAL_CONFIG };
  private prevBass = 0;

  constructor() {
    this.group.visible = false;

    // 1. Reflective brushed studio floor + warm golden bounce light
    this.floorGeo = new THREE.PlaneGeometry(42, 42);
    this.floorGeo.rotateX(-Math.PI / 2);

    this.floorMat = new THREE.ShaderMaterial({
      uniforms: {
        uBarHeights: { value: this.currentHeights },
        uStartX: { value: START_X },
        uSpacing: { value: BAR_SPACING },
        uBarZ: { value: BAR_Z },
        uAccentColor: { value: this.accentColor },
        uRainbowMode: { value: 0.0 },
        uGlowIntensity: { value: 1.0 },
        uShowGrid: { value: 0.0 },
        uGridOpacity: { value: 1.0 },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uBarHeights[17];
        uniform float uStartX;
        uniform float uSpacing;
        uniform float uBarZ;
        uniform vec3  uAccentColor;
        uniform float uRainbowMode;
        uniform float uGlowIntensity;
        uniform float uShowGrid;
        uniform float uGridOpacity;
        varying vec3 vWorldPos;

        vec3 hue2rgb(float h) {
          vec3 k = vec3(1.0, 2.0/3.0, 1.0/3.0);
          vec3 p = abs(fract(vec3(h) + k) * 6.0 - 3.0);
          return clamp(p - 1.0, 0.0, 1.0);
        }

        void main() {
          vec2 gridCoord = vec2(vWorldPos.x * 1.38 + 0.5, (vWorldPos.z - uBarZ) * 1.38 + 0.5);
          vec2 fw = max(fwidth(gridCoord), vec2(0.0005));
          vec2 cell = abs(fract(gridCoord - 0.5) - 0.5) / fw;
          float line = 1.0 - clamp(min(cell.x, cell.y), 0.0, 1.0);

          vec2 nodeDist = abs(fract(gridCoord - 0.5) - 0.5);
          float node = smoothstep(0.075, 0.012, length(nodeDist));

          vec3 broadGlowRGB = vec3(0.0);
          vec3 ribbonGlowRGB = vec3(0.0);
          float totalGlow = 0.0;

          for (int i = 0; i < 17; i++) {
            float bx = uStartX + float(i) * uSpacing;
            float h = uBarHeights[i];
            float pwr = 0.22 + 1.15 * pow(clamp(h / 3.2, 0.0, 1.0), 0.85);
            vec2 d = vWorldPos.xz - vec2(bx, uBarZ);

            // Broad warm reflection spilling forward under the Qashqai
            float rb = length(vec2(d.x * 1.15, d.y * 0.42));
            float bg = pwr * exp(-rb * rb * 0.42);

            // Crisp glowing contact ribbon right along the bar row
            float rr = length(vec2(d.x * 1.45, d.y * 3.1));
            float rg = (0.34 + 0.95 * clamp(h / 2.2, 0.0, 1.0)) * exp(-rr * rr * 2.1);

            vec3 barHue = mix(uAccentColor, hue2rgb(float(i) / 17.0) * 1.1, uRainbowMode);
            broadGlowRGB += barHue * bg;
            ribbonGlowRGB += mix(barHue, vec3(1.0, 0.94, 0.82), 0.48) * rg;
            totalGlow += bg;
          }

          // Subtle brushed studio floor sheen variation
          float brush = 0.94 + 0.06 * sin(vWorldPos.z * 28.0 + sin(vWorldPos.x * 4.5) * 1.8);

          float radialD2 = vWorldPos.x * vWorldPos.x * 0.012 + (vWorldPos.z + 0.6) * (vWorldPos.z + 0.6) * 0.014;
          float floorFade = exp(-radialD2) * smoothstep(19.0, 3.0, length(vWorldPos.xz));

          vec3 baseFloor = vec3(0.010, 0.009, 0.008) * mix(0.45, 1.0, uShowGrid);
          vec3 gridCol = (vec3(0.026, 0.022, 0.018) * line + vec3(0.065, 0.055, 0.042) * node)
                       * uShowGrid * uGridOpacity;

          vec3 bounce = (broadGlowRGB * 0.34 + ribbonGlowRGB * 0.42) * uGlowIntensity * brush;
          vec3 litGrid = gridCol * (1.0 + totalGlow * 1.55 * uGlowIntensity);

          vec3 col = (baseFloor + litGrid + bounce) * floorFade;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.floorMesh = new THREE.Mesh(this.floorGeo, this.floorMat);
    this.floorMesh.position.y = 0.0015;
    this.floorMesh.renderOrder = 0;
    this.group.add(this.floorMesh);

    // 2. Unit bar geometry & peak cap geometry
    this.unitBox = new THREE.BoxGeometry(BASE_BAR_WIDTH, 1.0, BASE_BAR_WIDTH);
    this.unitBox.translate(0, 0.5, 0);
    this.capBox = new THREE.BoxGeometry(BASE_BAR_WIDTH, 0.045, BASE_BAR_WIDTH);

    for (let i = 0; i < N_BARS; i++) {
      const x = START_X + i * BAR_SPACING;

      const bar = new THREE.Mesh(this.unitBox, this.createBarShader(i, STATIC_HEIGHTS[i], false));
      bar.position.set(x, 0, BAR_Z);
      bar.scale.y = STATIC_HEIGHTS[i];
      bar.renderOrder = 2;
      this.group.add(bar);
      this.barMeshes.push(bar);

      const refl = new THREE.Mesh(this.unitBox, this.createBarShader(i, STATIC_HEIGHTS[i], true));
      refl.position.set(x, 0, BAR_Z);
      refl.scale.y = -STATIC_HEIGHTS[i];
      refl.renderOrder = 1;
      this.group.add(refl);
      this.reflMeshes.push(refl);

      const capMat = new THREE.MeshBasicMaterial({
        color: this.accentColor.clone().multiplyScalar(1.6),
      });
      const cap = new THREE.Mesh(this.capBox, capMat);
      cap.position.set(x, STATIC_HEIGHTS[i] + 0.06, BAR_Z);
      cap.visible = false;
      cap.renderOrder = 3;
      this.group.add(cap);
      this.capMeshes.push(cap);
    }
  }

  private createBarShader(
    barIndex: number,
    initialHeight: number,
    isReflection: boolean
  ): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      transparent: isReflection,
      depthWrite: !isReflection,
      depthTest: true,
      blending: isReflection ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uHeight: { value: initialHeight },
        uBarNormIdx: { value: barIndex / N_BARS },
        uAccentColor: { value: this.accentColor },
        uRainbowMode: { value: 0.0 },
        uGlowIntensity: { value: 1.0 },
        uIsReflection: { value: isReflection ? 1.0 : 0.0 },
      },
      vertexShader: `
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec3 vViewDir;

        void main() {
          vLocalPos = position;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uHeight;
        uniform float uBarNormIdx;
        uniform vec3  uAccentColor;
        uniform float uRainbowMode;
        uniform float uGlowIntensity;
        uniform float uIsReflection;

        varying vec3 vLocalPos;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec3 vViewDir;

        vec3 hue2rgb(float h) {
          vec3 k = vec3(1.0, 2.0/3.0, 1.0/3.0);
          vec3 p = abs(fract(vec3(h) + k) * 6.0 - 3.0);
          return clamp(p - 1.0, 0.0, 1.0);
        }

        void main() {
          vec3 themeCol = mix(uAccentColor, hue2rgb(uBarNormIdx) * 1.15, uRainbowMode);

          if (uIsReflection > 0.5) {
            if (vWorldPos.y > 0.002) discard;
            float depth = abs(vWorldPos.y);
            float reflFade = exp(-depth * 3.4) * smoothstep(1.5, 0.0, depth);
            float baseGlow = exp(-depth * 8.5);
            vec3 reflCol = (themeCol * reflFade * 0.24 + mix(themeCol, vec3(1.0, 0.95, 0.85), 0.6) * baseGlow * 0.34) * uGlowIntensity;
            gl_FragColor = vec4(reflCol, 1.0);
            return;
          }

          float halfW = ${BASE_BAR_WIDTH * 0.5};
          float yNorm = clamp(vLocalPos.y, 0.0, 1.0);
          float hy = yNorm * uHeight;

          vec3 n = normalize(vWorldNormal);
          float topMask = smoothstep(0.55, 0.85, n.y);

          // Anti-aliased horizontal & vertical edge detection for crisp, thin 12-edge gold trim
          vec2 edgeD = abs(vLocalPos.xz) / halfW;
          float maxXZ = max(edgeD.x, edgeD.y);
          float rimTop = smoothstep(0.90, 0.985, maxXZ);

          float cornerCoord = (abs(vLocalPos.x) * abs(n.z) + abs(vLocalPos.z) * abs(n.x)) / halfW;
          float vertEdge = smoothstep(0.91, 0.985, cornerCoord);
          float topWallEdge = smoothstep(0.038, 0.0, max(0.0, uHeight - hy));
          float bottomWallEdge = smoothstep(0.05, 0.0, hy);
          float sideEdge = max(vertEdge, max(topWallEdge, bottomWallEdge));

          // Deep jet-black glossy smoked-obsidian glass + subtle diagonal studio sheen
          vec3 keyDir = normalize(vec3(-0.35, 0.22, 0.91));
          float keyDot = dot(n, keyDir) * 0.5 + 0.5;
          float viewDot = clamp(dot(n, normalize(vViewDir)), 0.0, 1.0);
          float dirShade = mix(0.18, 0.85, pow(keyDot * 0.72 + viewDot * 0.28, 1.35));

          vec3 halfVec = normalize(keyDir + normalize(vViewDir));
          float spec = pow(max(dot(n, halfVec), 0.0), 32.0) * 0.16;
          float diagSheen = smoothstep(0.30, 0.0, abs((vLocalPos.x / halfW) * 0.45 + (yNorm - 0.52) * 1.15)) * 0.055;

          vec3 obsidianGlass = vec3(0.008, 0.007, 0.006) * dirShade
                             + themeCol * (0.018 * exp(-hy * 0.9) + spec * 0.25 + diagSheen * 0.25);

          // Top face: pitch-black obsidian + crisp gold bevel perimeter
          vec3 capBase = mix(vec3(0.012, 0.010, 0.009), themeCol * 0.06, clamp(1.0 - uHeight * 0.25, 0.0, 1.0));
          vec3 goldRimCol = mix(themeCol * 1.25, vec3(1.0, 0.90, 0.68), 0.35) * uGlowIntensity;
          vec3 capCol = capBase + goldRimCol * rimTop * 1.05;

          // Hot luminous golden-white floor-contact base strip
          float baseBand = exp(-hy * 14.0);
          vec3 coreTint = mix(themeCol * 1.45, vec3(1.85, 1.65, 1.22), 0.72);

          vec3 wallCol = obsidianGlass
                       + goldRimCol * sideEdge * (0.68 + 0.32 * dirShade)
                       + coreTint * baseBand * mix(0.85, 1.20, keyDot) * uGlowIntensity;

          gl_FragColor = vec4(mix(wallCol, capCol, topMask), 1.0);
        }
      `,
    });
  }

  public applyConfig(next: TheatreVisualConfig): void {
    this.config = { ...next };
    this.accentColor.set(next.accentColor);
    const rainbow = next.rainbowMode ? 1.0 : 0.0;
    const widthScale = next.barWidth / 0.78;

    this.floorMat.uniforms.uAccentColor.value.copy(this.accentColor);
    this.floorMat.uniforms.uRainbowMode.value = rainbow;
    this.floorMat.uniforms.uGlowIntensity.value = next.glowIntensity;
    this.floorMat.uniforms.uShowGrid.value = next.showGrid ? 1.0 : 0.0;
    this.floorMat.uniforms.uGridOpacity.value = next.gridOpacity;

    for (let i = 0; i < N_BARS; i++) {
      const bu = (this.barMeshes[i].material as THREE.ShaderMaterial).uniforms;
      bu.uAccentColor.value.copy(this.accentColor);
      bu.uRainbowMode.value = rainbow;
      bu.uGlowIntensity.value = next.glowIntensity;
      this.barMeshes[i].scale.x = widthScale;
      this.barMeshes[i].scale.z = widthScale;

      const ru = (this.reflMeshes[i].material as THREE.ShaderMaterial).uniforms;
      ru.uAccentColor.value.copy(this.accentColor);
      ru.uRainbowMode.value = rainbow;
      ru.uGlowIntensity.value = next.glowIntensity;
      this.reflMeshes[i].scale.x = widthScale;
      this.reflMeshes[i].scale.z = widthScale;
      this.reflMeshes[i].visible = next.showReflections;

      this.capMeshes[i].scale.x = widthScale;
      this.capMeshes[i].scale.z = widthScale;
      this.capMeshes[i].visible = next.showPeakCaps;
      const capCol = next.rainbowMode ? hslColorForIndex(i) : this.accentColor;
      (this.capMeshes[i].material as THREE.MeshBasicMaterial).color
        .copy(capCol)
        .multiplyScalar(0.8 + 0.9 * next.glowIntensity);
    }
  }

  public update(dt: number, elapsedTime: number, isAudioPlaying: boolean): number {
    let transientFlash = 0;

    if (isAudioPlaying) {
      const fft = sampleTheatreAudioBands(N_BARS, this.config.bassTrim, this.config.gain);
      if (fft) {
        for (let i = 0; i < N_BARS; i++) {
          const barIdx = this.config.centeredLayout ? CENTERED_MAP[i] : i;
          const centerDist = Math.abs(barIdx - 8) / 8;
          const arch = this.config.centeredLayout
            ? 0.56 + 0.44 * Math.exp(-centerDist * centerDist * 1.45)
            : 1.0;
          this.targetHeights[barIdx] = 0.14 + fft.bands[i] * arch * 3.35;
        }
        transientFlash = Math.max(0, fft.bassEnergy - this.prevBass);
        this.prevBass = fft.bassEnergy;
      } else {
        // Lively multi-band rhythmic simulation fallback when CORS-restricted
        const kick = Math.pow(Math.max(0, Math.sin(elapsedTime * 4.35)), 5.0);
        const snare = Math.pow(Math.max(0, Math.sin(elapsedTime * 4.35 + Math.PI * 0.5)), 6.0);
        for (let i = 0; i < N_BARS; i++) {
          const centerDist = Math.abs(i - 8) / 8;
          const arch = this.config.centeredLayout
            ? 0.56 + 0.44 * Math.exp(-centerDist * centerDist * 1.45)
            : 1.0;
          const subBass = kick * (1.0 - centerDist * 0.65) * 0.72;
          const midSnare = snare * Math.exp(-Math.pow((centerDist - 0.38) * 3.2, 2)) * 0.65;
          const hiShimmer =
            (0.28 +
              0.24 * Math.sin(elapsedTime * 11.2 + i * 1.35) +
              0.18 * Math.cos(elapsedTime * 17.6 - i * 1.9)) *
            (0.45 + 0.55 * centerDist);
          const groove = Math.max(0.05, Math.min(1.0, (0.24 + subBass + midSnare + hiShimmer) * (0.55 + 0.45 * this.config.gain * 0.7)));
          this.targetHeights[i] = 0.14 + groove * arch * 3.35;
        }
        transientFlash = kick * 0.22;
      }
    } else {
      for (let i = 0; i < N_BARS; i++) {
        const breathe = 1.0 + 0.035 * Math.sin(elapsedTime * 1.6 + i * 0.35);
        this.targetHeights[i] = STATIC_HEIGHTS[i] * breathe;
      }
      this.prevBass = 0;
    }

    const atk = 1.0 - Math.exp(-48.0 * dt);
    const rel = 1.0 - Math.exp(-this.config.releaseSpeed * dt);

    for (let i = 0; i < N_BARS; i++) {
      const rate = this.targetHeights[i] > this.currentHeights[i] ? atk : rel;
      this.currentHeights[i] += (this.targetHeights[i] - this.currentHeights[i]) * rate;

      this.barMeshes[i].scale.y = this.currentHeights[i];
      (this.barMeshes[i].material as THREE.ShaderMaterial).uniforms.uHeight.value =
        this.currentHeights[i];

      this.reflMeshes[i].scale.y = -this.currentHeights[i];
      (this.reflMeshes[i].material as THREE.ShaderMaterial).uniforms.uHeight.value =
        this.currentHeights[i];

      if (this.currentHeights[i] >= this.peakHeights[i]) {
        this.peakHeights[i] = this.currentHeights[i];
        this.peakHoldTimers[i] = 0.22;
      } else if (this.peakHoldTimers[i] > 0) {
        this.peakHoldTimers[i] -= dt;
      } else {
        this.peakHeights[i] = Math.max(this.currentHeights[i], this.peakHeights[i] - dt * 1.15);
      }
      this.capMeshes[i].position.y = this.peakHeights[i] + 0.055;
    }

    this.floorMat.uniforms.uBarHeights.value = this.currentHeights;
    return transientFlash;
  }

  public dispose(): void {
    this.floorGeo.dispose();
    this.floorMat.dispose();
    this.unitBox.dispose();
    this.capBox.dispose();
    for (const m of this.barMeshes) (m.material as THREE.Material).dispose();
    for (const m of this.reflMeshes) (m.material as THREE.Material).dispose();
    for (const m of this.capMeshes) (m.material as THREE.Material).dispose();
  }
}
