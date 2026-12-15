# Changelog

Chinese version: [CHANGELOG.md](CHANGELOG.md)

## 1.6.1 · 2026-12-15

- Fixed: an arrow tool's curved control point had a doubled outline that made the shape look thicker.

## 1.6.0 · 2026-12-09

- New: image saving adds Standard PNG and Lightweight WebP modes with embedded projects and re-editing; matching formats are overwritten, format changes are saved as new files and relinked.
- New: image saving adds a persistent automatic old-image cleanup option that removes unreferenced files after relinking, with retry on failure and recovery after restart.
- Fixed: failed writes, repeated clicks or filename conflicts during image saving could damage the original image.
- Fixed: saving an image in mixed content could remove text in the same block, captions, block attributes or other images.
- Fixed: damaged editable image data could be overwritten with a blank project.
- Fixed: adding a second finger or lifting a finger during two-finger drawing could lose the draft or cause position or size jumps.

## 1.5.0 · 2026-12-06

- New: the annotation editor supports an English interface.
- Fixed: line-tool vertex handles were larger than the handles on other shapes.

## 1.4.6 · 2026-11-29

- Fixed: [image opened blank after saving and double-clicking it](https://github.com/Clymer-git/siyuan-plugin-annotate/issues/5).

## 1.4.5 · 2026-11-29

- New: canvas background presets for the extend-canvas tool.
- Improved: extend-canvas settings moved to the right-hand panel.
- Improved: background color buttons and spacing in the extend-canvas tool.
- Improved: refreshed the crop tool's interface and button styling.

## 1.4.4 · 2026-11-26

- Fixed: [color presets in the top bar could not be switched by clicking](https://github.com/Clymer-git/siyuan-plugin-annotate/issues/4).
- Fixed: clicking the top bar while editing text moved focus away from the input.
- Fixed: switching colors while editing text did not apply immediately.
- New: separate color presets for text stroke and background.

## 1.4.3 · 2026-11-24

- Improved: [removed the move button from annotation objects](https://github.com/Clymer-git/siyuan-plugin-annotate/issues/3).
- Improved: repositioned the text editing button.
- Fixed: preview segment left behind when leaving the line tool.
- Fixed: text box was too narrow for multiple characters and clipped the input.

## 1.4.2 · 2026-11-24

- Improved: reworked the visual hierarchy of the floating top bar and completed its tool labels.
- Improved: removed duplicated tool labels from the floating top bar.
- Improved: added type and scale labels to the floating top bar's toggles.
- Improved: unified the styling of the dimension unit dropdown.
- Improved: spacing between sliders and values in the floating top bar.
- Improved: the line tool's finish-state text became a hover tooltip.
- Fixed: number-style button labels were cut off on mobile.
- Improved: new pan tool icon on desktop.

## 1.4.1 · 2026-11-23

- Fixed: undo could make the base image disappear on an image that had not been saved yet.

## 1.4.0 · 2026-11-23

- New: the dimension tool measures lengths.
- New: the dimension tool measures angles.
- New: unit switching with automatic recalculation.
- New: custom values for dimensions.
- New: end ticks can be toggled and dragged longer or shorter at both ends.
- New: Shift snapping for dimension angles.
- New: stroke and background fill for text.
- New: dimension settings in the floating top bar on mobile.
- New: stroke and background switching for text on mobile.
- New: tools remember their parameters and styles locally.
- Improved: corner rounding where the image's quick-entry buttons meet the native button group.
- Fixed: number marker text was too small.
- Fixed: number marker drag preview did not match the final size.
- Fixed: text was invisible while editing.
- Fixed: text editing mode was lost after a restart.
- Fixed: IME input stretched the text box.
- Fixed: mobile keyboard pushed the bottom toolbars up.
- Fixed: mobile bubbles were offset from their buttons.

## 1.3.0 · 2026-11-20

- New: editor entry point in the image's top-right corner.
- New: tapered arrow type, plus diamond and circle heads.
- Improved: arrow toolbar split into type and style groups — pick the type first, then the style; combinations that do not apply are grayed out.
- Improved: thicker lines no longer scale the arrowhead proportionally; the head grows more slowly.
- Improved: the mobile arrow bubble separates type and style with a horizontal rule.
- Improved: the mobile save button is now called "Save", matching desktop.
- Improved: removed the arrow / dot / square choice for number markers; the leader end now follows the arrow tool's head style.
- Improved: the number marker's round tip became a round-line toggle at the end, consistent with arrows.
- Fixed: on curved end-bar arrows, the left bar was not perpendicular to the start direction.
- Fixed: a tapered arrow became uniform in width when dragged into an arc.
- Fixed: the mobile number-style bubble's pointer was misaligned and the bubble was distorted.

## 1.2.0 · 2026-11-19

- New: smart selection for annotation tools.
- New: the text tool supports system fonts and uploaded font files.
- New: number markers gain hollow circle, pointer bubble and plain number looks.
- New: adjustable spotlight dimming on mobile.
- Improved: text and number settings moved to the floating top bar on mobile.
- Improved: mosaic, blur and spotlight sliders fill the whole row on mobile.
- Improved: smoother text input and pinch zoom on mobile.

## 1.1.0 · 2026-11-17

- New: Auto-detect for the mosaic and blur tools.
- New: highlight tool with brush and box modes.
- New: highlight boxes can be selected and resized.
- New: mode switch for the highlight tool on mobile.
- New: block size control for mosaic on mobile.
- New: blur strength control on mobile.
- New: mis-tap guard for Auto-detect on mobile.
- Improved: the marker tool was renamed to Highlight.
- Improved: removed the opacity control from the desktop mosaic tool.

## 1.0.0 · 2026-11-15

- First stable release: eleven annotation tools, rotate / flip / crop, extend canvas, multi-select and align, full-screen editing on mobile; saving overwrites the original image with the editable data embedded.