# Speed and Drive Mode Placement

## Goal

Move the speedometer and Eco/Comfort/Sport controls out of the car area while keeping them easy to read and operate.

## Current state

The Driving HUD overlays the car with the live speed and mph label, a three-option drive-mode selector, gear buttons, and vehicle indicators. The expanded top status toolbar already has a vehicle/status group on the left, tab switcher in the center, and connectivity, temperature, time, and actions on the right.

## Recommended approach

Place a compact speed readout and the existing drive-mode selector in the right-hand zone of the top status toolbar, before the connectivity/time and action buttons. Keep the readout and mode options together so the current speed and selected mode remain easy to scan. This clears the car graphic, and the controls stay available regardless of the active content tab.

The trade-off is added density in a toolbar that already carries status and navigation controls.

The user also requested removing the visible P/R/N/D selector because their car is manual. Keep the existing internal gear-dependent behavior intact; do not add manual gear controls.

## Alternatives considered

- **Navigation panel:** Put the group in the map header or overlay. It keeps the car unobstructed and relates the controls to driving, but adds map clutter and hides them whenever another tab is active.
- **Bottom dock:** Put the group in the persistent footer. It remains visible, but competes with the existing climate, vehicle, navigation, media, and assistant controls, particularly on mobile.

## Responsive constraints

The toolbar already shortens tab labels in compact layouts and hides some status details at smaller widths. Preserve the tabs and action buttons, keep the speed/mode controls tappable, and prevent horizontal overflow. If the right side cannot fit the group, use a compact second row within the toolbar, aligned right; do not put it back over the car or obscure map controls.

## Scope and non-goals

Relocate only the speed readout and drive-mode controls. Preserve their current values, mode selection behavior, and over-speed styling. Remove the visible P/R/N/D selector while retaining unrelated gear-dependent vehicle behavior. Leave other HUD indicators and the bottom dock unchanged; do not add manual gear controls or otherwise change behavior.
