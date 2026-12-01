# Speed Camera Alert Placement

## Goal

Keep the speed-camera warning useful without covering or cluttering the car area.

## Current state

`src\App.tsx` shows a separate proximity pill beneath the speed and drive-mode controls over the car. It contains the camera road name, distance, and speed limit. The navigation map already shows the camera distance beside the speed-limit badge, but not the road name.

## Selected approach

Remove the separate HUD pill and add the road name to the existing camera chip on the navigation map. Keep the label compact and truncate it when space is constrained. The map’s existing speed-limit badge continues to show over-speed emphasis.

This moves the detail into the navigation context and clears the car area. The trade-off is that the road name is no longer visible over the car when the navigation map is not shown.

## Alternatives considered

- **Move the alert to the bottom dock:** Keeps it separate from the car, but adds another persistent status item among the dock controls and separates it from the map’s camera context.
- **Remove the HUD pill and leave the map chip unchanged:** Clears the car area with the smallest change, but leaves the camera’s road unidentified.

## Scope and non-goals

Change only the alert presentation: remove the HUD pill and extend the existing map chip with the road name. Preserve camera detection, distance, speed-limit, over-speed indication, GPS, and audio-alert behavior. Do not change alert thresholds, camera data sources, navigation behavior, or add another alert surface.
