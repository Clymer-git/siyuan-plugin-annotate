# Third-Party Licenses and References

Chinese version: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)

This project is released under the **GNU Affero General Public License, version 3 (AGPL-3.0)**; the full text is in `LICENSE`.
The tables below list the open-source projects read during development, together with their licenses, and the dependencies used to build the plugin.

## 1. Projects studied

The source of these projects was read during development; parts of this project's algorithms, parameters and implementation approach are based on them. Where the result constitutes an adaptation, it is licensed under AGPL-3.0, with the original authors' authorship and copyright notices retained.

| Project | Author | License | What was referenced |
| --- | --- | --- | --- |
| ImgReEditor | Achuan-2 | **AGPL-3.0** | Crop data flow (original image / offset / crop rect), dimming outside the frame at 45%, the packaging approach of overwriting the same file with the project data embedded, the font-probe idea |
| ShareX | ShareX Team | **GPL-3.0** | Head proportions of seven arrow styles, corner-radius steps (0/2/4/6/8/10/15/20/25/30), tool naming and grouping |
| Colorink | yuebai777 | **GPL-3.0** | Color-wheel layout: outer hue ring + inscribed saturation/value square + preview and three readouts |
| Snow Shot | mg-chao | **GPL-3.0-or-later** | Region logic for Auto-detect: estimate the local background, remove long lines with morphological opening, join text by glyph height, separate large blocks |
| SiYuan | siyuan-note | **AGPL-3.0** | Runtime platform, public file / block / attribute APIs, plugin and marketplace package rules, native UI colors |
| Anot8 | ksprashu | **Apache-2.0** | Coordinate model (constant viewBox, zoom via CSS transform only), pointer-anchored zoom, luminance-based color choice |
| capcap | realskyrin | **MIT** | Straight and quadratic Bézier arrow forms with head direction from the end tangent, mosaic resampled from the underlying image |

## 2. Runtime dependencies shipped with the plugin

Vite bundles these dependencies into the plugin for Space first saving.

| Dependency | License | Purpose |
| --- | --- | --- |
| pako | MIT | Deflate compression and decompression of project data |
| @jsquash/webp / wasm-feature-detect | Apache-2.0 | WebP encoder integration in browsers and mobile WebViews |
| libwebp (WebP codec WASM) | BSD-3-Clause | Lossy and lossless WebP encoding |

## 3. Build and test dependencies

These are used on the development machine only and are **not shipped with the plugin**.

| Dependency | License | Purpose |
| --- | --- | --- |
| typescript | Apache-2.0 | Type checking, compilation |
| vite / esbuild / rollup | MIT | Bundling |
| @types/node / @types/pako | MIT | Type definitions |
| jsdom | MIT | Headless DOM regression tests (borrowed from a neighbouring repository's `node_modules` during development) |

## 4. License compatibility

- The distributed `index.js` and `index.css` are bundled from this project and include the pako, @jsquash/webp, wasm-feature-detect and libwebp runtime code listed above. Their license and copyright notices must also be retained when redistributing the plugin.
- This project is released under AGPL-3.0: section 13 permits combining with GPL-3.0 works, and MIT, Apache-2.0 and BSD-3-Clause works can be incorporated into an AGPL work. The copyleft requirements of the projects above are thereby satisfied.
- Redistributing the plugin, or distributing a modified version, must comply with AGPL-3.0: ship the complete source, and if a modified version offers a service to users over a network, offer those users the source as well.
- The parameters and values referenced (an arrowhead width of twice the line width, the nine corner-radius values, the field layout of the crop data) are ideas and facts and are not protected by copyright; the expression in this project was written independently.

## 5. Open items

- **UI icon**: the "box + pencil" icon on the image's quick-entry button comes from an external icon library (exported with a `p-id` marker). The library's terms — commercial use, attribution requirements — need to be verified separately against the icon's source.
- The plugin icon `icon.png` and the preview image `preview.png` are original to this project and released with it under AGPL-3.0.