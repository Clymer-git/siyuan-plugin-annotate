# Annotate for SiYuan

Chinese version: [README.md](README.md)

Annotate and crop images right inside SiYuan. **Saving keeps the same image file** — same name, same path, same line in your note. Open it again later and every stroke is still editable.

![Interface preview](preview.png)

## What's new

**1.5.0** · 2026-12-06

- New: the annotation editor supports an English interface.
- Fixed: line-tool vertex handles were larger than the handles on other shapes.

📖 [Full changelog (CHANGELOG_en.md)](https://github.com/Clymer-git/siyuan-plugin-annotate/blob/main/CHANGELOG_en.md)

## Why it is different

**It stays in the note.** Draw on the image in place, hit Save, and the image in the document is the finished artwork. No screenshots, no export folder, no dragging files around.

**Nothing is baked in.** Annotations stay vector objects, not pixels: retype the text, change the font, bend a line, recolor, switch the numbering style and let the numbers renumber themselves. Delete everything and the original photo is untouched.

**No clutter.** The plugin writes back to the same PNG, so a hundred edits still leave one file. Image width, caption and the text around it are unaffected.

## Annotation tools

**Twelve tools**: Arrow · Rectangle · Ellipse · Line · Text · Number marker · Dimension · Highlight · Mosaic · Blur · Spotlight · Magnifier.

Worth a closer look:

- **Arrow** has two independent layers — type (single head, double head, tapered, end bars) and head (basic, swallowtail, open, diamond, circle). Combinations that do not apply are grayed out instead of silently ignored. Curved arrows keep their shape, and width, dash pattern and color stay editable;
- **Number marker** comes in four looks — solid dot, hollow dot, pointer bubble, plain number — and the pointer bubble can drag a leader line to its target. Five numbering formats (Arabic, Roman, lowercase, uppercase, Chinese); delete one in the middle and the rest renumber;
- **Spotlight** dims everything outside the frame, with adjustable depth. The mask can be black dimming or a white frosted highlight, which matters on dark images;
- **Magnifier** separates the lens from the anchor: drag the anchor to change what is being inspected, and the lens updates live;
- **Highlight** draws either a marker stroke or a translucent box you can select, move and resize;
- **Mosaic / Blur** resamples the pixels underneath instead of pasting a color block. With **Auto-detect** on, the image is split into dashed regions — click one and only that region gets covered;
- **Text** can use any system font or a font file you upload; on save the glyphs are drawn into the PNG, so the image looks the same everywhere and needs no font installed to view. Text shows its final color while you type, wraps at the right edge, and the caret flips between black and white to stay visible on any fill.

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

**Desktop**: pick tools from the left rail; five property groups across the top (color / width / dash / fill / font size) apply instantly without opening a panel; a parameter bar floats on the canvas; the object list on the right handles Layers, duplicate and delete.

**Adjust without switching tools**: the selected shape has a **move grip** in the middle — drag it to reposition. Drag a **corner** to scale proportionally (shapes never get squashed), drag an **edge midpoint** to change the aspect ratio. Text has a small **pencil** at its top-right corner that jumps straight back into editing.

**Mobile**: opens full screen with two round buttons and two floating bars at the bottom; text and number settings gather in the bar at the top of the screen so you can see the canvas while adjusting. Pinch to zoom, two fingers to pan. A few details that make it feel right:

- **Hold one finger and slide another** acts as Shift: lines snap to horizontal / vertical / 45°, rectangles and ellipses lock to squares and circles;
- **One finger draws, two fingers zoom** — the gestures never fight each other;
- **The bars get out of the way when you type**: the keyboard pushes the property bar, the tool bar and the round buttons aside, the canvas shrinks to the top of the keyboard, and everything comes back when you dismiss it.

## Saving and re-editing

Save overwrites the image in your note. Filename, path, image width, caption and surrounding text all stay as they were. Double-click to view it large, open it on mobile, export to PDF — you see the finished artwork.

Need to change something? Right-click, choose the same menu entry, and the arrows, text and crop box from last time are all still there. A cropped image can be widened again to bring back what was outside the frame.

Images are processed locally and never uploaded to any server. The annotation data travels inside that PNG in your note; the plugin does not keep a separate copy.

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
2. Click **Save** at the top-right corner.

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

SiYuan **3.0.12** or later. Desktop (Windows / macOS / Linux) and mobile (Android / iOS, including mobile browsers) are supported; the interface follows SiYuan's light / dark theme.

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

Questions and bug reports: [GitHub Issues](https://github.com/Clymer-git/siyuan-plugin-annotate/issues). Released under AGPL-3.0 — fork it and change it, but derivative works must stay open under the same license.