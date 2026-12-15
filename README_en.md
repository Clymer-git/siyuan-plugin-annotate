# Annotate for SiYuan

Chinese version: [README.md](README.md)

Annotate and crop images right inside SiYuan. **Choose Standard (PNG) or Lightweight (WebP)**, producing images with editable annotation data embedded. Open an image again later and its text, shapes, coordinates and crop settings are still editable.

![Interface preview](preview.png)

## What's new

**1.6.1** · 2026-12-15

- Fixed: an arrow tool's curved control point had a doubled outline that made the shape look thicker.

**1.6.0** · 2026-12-09

- New: image saving adds Standard PNG and Lightweight WebP modes with embedded projects and re-editing; matching formats are overwritten, format changes are saved as new files and relinked.
- New: image saving adds a persistent automatic old-image cleanup option that removes unreferenced files after relinking, with retry on failure and recovery after restart.
- Fixed: failed writes, repeated clicks or filename conflicts during image saving could damage the original image.
- Fixed: saving an image in mixed content could remove text in the same block, captions, block attributes or other images.
- Fixed: damaged editable image data could be overwritten with a blank project.
- Fixed: adding a second finger or lifting a finger during two-finger drawing could lose the draft or cause position or size jumps.

📖 [Full changelog (CHANGELOG_en.md)](https://github.com/Clymer-git/siyuan-plugin-annotate/blob/main/CHANGELOG_en.md)

## Why it is different

**It stays in the note.** Draw on the image in place, hit Save, and the image in the document is the finished artwork. No screenshots, no export folder, no dragging files around.

**Everything stays editable.** Annotations remain vector objects: retype text, change fonts, bend lines, recolor shapes, switch numbering styles and let markers renumber themselves. Every save renders from the base image stored in the project instead of repeatedly overlaying the previous finished image or recompressing it.

**No clutter.** Matching formats are overwritten without scanning the notebook. A separate file is created only when changing between PNG and WebP. With automatic cleanup enabled, an old image confirmed to be unreferenced is cleaned up in the background; image width, captions and surrounding text are preserved.

## Annotation tools

**Twelve tools**: Arrow · Rectangle · Ellipse · Line · Text · Number marker · Dimension · Highlight · Mosaic · Blur · Spotlight · Magnifier.

Worth a closer look:

- **Arrow** has two layers — type (single head, double head, tapered, end bars) and endpoint style (basic, swallowtail, open, diamond, circle). The tapered type widens from a thin tail to a thick head. Combinations that do not apply are grayed out instead of silently ignored. Curved arrows keep their shape, and width, dash pattern and color stay editable;
- **Number marker** comes in four looks — solid dot, hollow dot, Pin bubble, plain number — and the Pin bubble can drag a leader line to its target. Five numbering formats (Arabic, Roman, lowercase, uppercase, Chinese); delete one in the middle and the rest renumber;
- **Spotlight** dims everything outside the frame, with adjustable depth. The mask can be black dimming or a white frosted highlight, which matters on dark images;
- **Magnifier** separates the lens from the anchor: drag the anchor to change what is being inspected, and the lens updates live;
- **Highlight** draws either a marker stroke or a translucent box you can select, move and resize;
- **Mosaic / Blur** resamples the pixels underneath instead of pasting a color block. With **Auto-detect** on, the image is split into dashed regions — click one and only that region gets covered;
- **Text** can use any system font or a font file you upload; on save the glyphs are drawn into the finished image, so it looks the same everywhere and needs no font installed to view. Text shows its final color while you type, wraps at the right edge, and the caret flips between black and white to stay visible on any fill.

**Smart selection**: with a tool active, clicking an existing object of that kind selects it for adjustment instead of stacking a second one; start outside it to draw a new one.

**Image operations**: rotate, flip horizontally / vertically, crop (9 fixed ratios plus Free and Original), extend the canvas (pad with white, black, a custom color, an eyedropper pick, or keep it transparent).

**Multi-select and align**: select several objects at once, eight align and distribute actions, and drag the whole group together.

## Dimension

For product shots and diagrams that need real measurements. Draw a segment and the length appears next to it; draw an angle and you get the included angle.

- Values follow the length you drew on the image and are recalculated the moment you change units: mm / cm / m / km / µm / px / pt / in / ft;
- To write your own value, **double-click the number** — text such as `120×80` is accepted and will not be overwritten by the automatic value;
- End ticks can be switched off or dragged longer and shorter on their own; six arrowhead styles are available;
- On mobile, the five controls (length, angle, end ticks, arrowhead, unit) sit in a bubble above the canvas.

## Desktop and mobile

**Desktop**: pick tools from the left rail; five property groups across the top (Color / Width / Style / Fill / Size) apply instantly without opening a panel; a parameter bar floats on the canvas; the object list on the right lets you reorder layers, duplicate and delete.

**Adjust without switching tools**: drag the selected shape itself to reposition it. Drag a **corner** to scale proportionally, or an **edge midpoint** to change the aspect ratio. Text also has a small **pencil** that jumps straight back into editing.

**Mobile**: opens full screen with two round buttons and two floating bars at the bottom; text and number settings gather in the bar at the top of the screen so you can see the canvas while adjusting. Pinch to zoom, two fingers to pan. A few details that make it feel right:

- **Two-finger constraint drawing acts as Shift**: the second finger can join even after the first has started moving. Lines snap to horizontal / vertical / 45°, rectangles and ellipses lock to squares and circles, and lifting either finger first does not discard the shape;
- **One finger draws, two fingers zoom** — the gestures never fight each other;
- **The bars get out of the way when you type**: the keyboard pushes the property bar, the tool bar and the round buttons aside, the canvas shrinks to the top of the keyboard, and everything comes back when you dismiss it.

## Saving and re-editing

Choose a save mode near the top-right of the editor; on mobile, the selector is next to **Save**:

| Mode | Result | Best for |
| --- | --- | --- |
| **Standard (PNG, default)** | Produces PNG and preserves the original base-image bytes | Keeping the original base image and continuing lossless editing |
| **Lightweight (WebP)** | Produces WebP with compressed embedded project data, usually taking much less space | Photo-heavy notebooks and smaller storage usage |

Lightweight mode converts the base image only when the project is first packaged: lossy high-quality WebP for photographs, lossless WebP for transparent images, or for screenshots with few colors, and unchanged source bytes for the embedded GIF base while the finished image remains a static WebP. Later saves reuse that embedded base instead of compressing the previous finished image again.

**This initial base-image conversion is irreversible.** Switching back to Standard mode restores PNG output, but it does not restore the original JPG or PNG bytes after the base has become WebP.

To keep editing, right-click and choose the same menu entry. Arrows, text and crop settings are restored, and a crop can be widened again to recover content outside the frame. PNG projects saved by older versions also open normally and are written in the currently selected mode on the next save.

### Paths and old-image cleanup

- **Matching formats are overwritten**: Standard mode overwrites PNG, and Lightweight mode overwrites WebP. The document link does not change and no unused old image is created. Every reference to that file displays the modified image.
- **Format changes are saved and relinked**: Other formats create `-annot.png` or `-annot.webp`, update only the image being edited, and never trigger a full notebook reference scan.
- **Clean up old images automatically**: This option is enabled by default. After relinking, an old image confirmed to be unreferenced is cleaned up in the background. Referenced images and failed cleanups are preserved. When disabled, no automatic cleanup runs and existing pending work is retained until re-enabled.
- Image width, captions, inline attributes, surrounding text and other images in the block are preserved. Writes are verified byte for byte, with rollback along the existing save path on failure.

**Example**: images A and B both reference `photo.png`. Editing B in Standard mode overwrites the PNG, so A and B both show the new image. Editing B in Lightweight mode creates `photo-annot.webp`; only B moves to WebP, while A keeps using the original PNG. The old PNG is cleaned up in the background only when it has no remaining references and automatic cleanup is enabled.

The finished image and editable project data live together in one PNG or WebP file. Processing stays on your device with no upload to any server. Double-click viewing, mobile viewing and PDF export all show the finished artwork.

## Two ways to open

**Hover**

1. Move the pointer over an image in the document — a row of buttons appears at its top-right corner;
2. Click the **edit** icon, the leftmost one in that row.

**Right-click**

1. Right-click the image;
2. Choose **Annotate** from the menu.

**Mobile**: tap the image, then tap the same edit icon at the top-right corner.

Once the editor is open:

1. Pick a tool and draw on the canvas;
2. Choose **Standard (PNG)** or **Lightweight (WebP)**, and decide whether to turn on **Clean up old images automatically**;
3. Click **Save** at the top-right corner.

| Key | Action |
| --- | --- |
| `V` `A` `R` `E` `K` `T` `N` | Selection / Arrow / Rectangle / Ellipse / Line / Text / Number marker |
| `M` `B` `L` `U` `P` `G` | Mosaic / Blur / Highlight / Dimension / Spotlight / Magnifier |
| Hold `Shift` while drawing | Snaps lines to 45° steps; locks rectangles, ellipses, spotlight and magnifier to 1:1 |
| `Ctrl / ⌘ + Z` / `Ctrl / ⌘ + Shift + Z` | Undo / Redo |
| `Ctrl / ⌘ + S` | Save and close |
| `Delete` | Delete the selected object |
| Wheel / `Space` + drag | Zoom / pan the canvas |

## Requirements

SiYuan **3.8.5** or later. Desktop (Windows / macOS / Linux) and mobile (Android / iOS, including mobile browsers) are supported; the interface follows SiYuan's light / dark theme.

## Credits

The plugin was built after reading the source of these open-source projects; their ideas and algorithms are gratefully acknowledged:

| Project | GitHub | What was referenced |
| --- | --- | --- |
| **ImgReEditor** (Achuan-2) | https://github.com/Achuan-2/siyuan-plugin-imgReEditor | The whole crop data flow (full original, offset, crop rect) and its enter / exit / apply states; dimming outside the frame at 45%; the approach of overwriting the same file with the project data embedded instead of writing a sidecar; reading the real font stack with a probe and rendering text in that font when exporting |
| **capcap** (realskyrin) | https://github.com/realskyrin/capcap | Arrow behavior and geometry (straight and quadratic Bézier forms, head direction taken from the end tangent); the basis for resampling the underlying pixels for mosaic instead of overlaying a color |
| **ShareX** (ShareX Team) | https://github.com/ShareX/ShareX | Proportions of the seven arrow styles (head width and length, wing angle of about 35°, curved shafts, elbow tolerance); corner-radius steps and their order; the naming and grouping of annotation tools |
| **Anot8** (ksprashu) | https://github.com/ksprashu/anot8 | The coordinate model: constant viewBox, zoom and pan via CSS transform only, all coordinates in original image pixels; pointer-anchored zoom; color and contrast math, including automatic black / white text |
| **Colorink** (yuebai777) | https://github.com/yuebai777/colorink | Color wheel structure and layout: an outer hue ring, an inscribed saturation / value square, handle positions, and the preview block with hex / RGB readouts plus hue, saturation and value values |
| **Snow Shot** (mg-chao) | https://github.com/mg-chao/snow-shot | The region logic behind Auto-detect: estimate each region's own background, keep only content that contrasts with adjacent pixels, use morphological opening to drop long card borders and dividers, join text on a line by glyph height, and separate large blocks such as icons from text |
| **SiYuan** | https://github.com/siyuan-note/siyuan | The runtime platform and the public file / block / attribute APIs; plugin loader and marketplace package rules; UI colors and interactions kept close to SiYuan's own |

Third-party references, build dependencies and license compatibility are documented in [`THIRD-PARTY-NOTICES_en.md`](THIRD-PARTY-NOTICES_en.md).

Questions and bug reports: [GitHub Issues](https://github.com/Clymer-git/siyuan-plugin-annotate/issues). Released under AGPL-3.0 — fork it and change it, but derivative works must be released under AGPL-3.0 with source.