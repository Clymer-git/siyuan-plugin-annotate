# 英文界面适配 · 完整文案对照表

适用版本：**1.6.0**

**判断原则**：空间够就用全名；只有移动端顶栏 / 工具条两处定宽按钮放不下，才用缩写。
`Flip H`、`Left 90°` 这类画布操作按钮是设计工具里的通用简写，不按全名处理。

**用词依据**：对齐 `siyuan-plugin-imgReEditor` 的官方英文包（`i18n/en_US.json`）——
矩形用 **Rectangle**（不是 Rect）、选择用 **Selection**（不是 Select）、
序号用 **Number marker**（不是 Numbered Marker）、马赛克用 **Mosaic**。

## 一、必须用缩写的位置（只有两处）

这两处按钮宽度写死，文字超了会被省略号截断：顶栏按钮 **48px**、工具条按钮 **54px**。

| 位置 | 中文 | 全名 | 缩写 | 可用宽度 | 采用 |
|---|---|---|---|---|---|
| 移动端裁剪顶栏按钮 | 恢复原图 | Restore Full Image（18 字符） | **Restore**（7 字符） | 48px ≈ 8 字符 | Restore |
| 移动端工具条按钮 | 序号 | Number marker（13 字符） | **Number**（6 字符） | 54px ≈ 9 字符 | Number |

这两个缩写在手机上都是完整单词，不会出现 `Restor…` 那种残句。桌面端与面板里仍用全名。

## 二、移动端工具条其余按钮（54px，全名能放下）

| 中文 | 英文 | 字符数 | 结论 |
|---|---|---|---|
| 选择 | Selection | 9 | 与 Highlight 同宽，放得下 |
| 箭头 | Arrow | 5 | 放得下 |
| 矩形 | Rectangle | 9 | 与 Highlight 同宽，放得下 |
| 椭圆 | Ellipse | 7 | 放得下 |
| 画线 | Line | 4 | 放得下 |
| 文本 | Text | 4 | 放得下 |
| 尺寸 | Dimension | 9 | 实测放得下 |
| 高亮 | Highlight | 9 | 实测放得下 |
| 马赛克 | Pixelate | 8 | 实测放得下 |
| 模糊 | Blur | 4 | 放得下 |
| 聚光灯 | Spotlight | 9 | 边界，真机再确认 |
| 放大镜 | Magnifier | 9 | 边界，真机再确认 |
| 平移 | Pan | 3 | 放得下 |

## 三、桌面端与面板（空间充足，一律全名）

| 键名 | 中文 | English | 用在哪 |
|---|---|---|---|
| `tool.select` | 选择 | Selection | 左侧竖栏选择工具悬停提示、悬浮条工具名 |
| `tool.arrow` | 箭头 | Arrow | 左侧竖栏箭头工具悬停提示、悬浮条工具名 |
| `tool.rect` | 矩形 | Rectangle | 左侧竖栏矩形工具悬停提示、悬浮条工具名 |
| `tool.ellipse` | 椭圆 | Ellipse | 左侧竖栏椭圆工具悬停提示、悬浮条工具名 |
| `tool.line` | 画线 | Line | 左侧竖栏画线工具悬停提示、悬浮条工具名 |
| `tool.text` | 文本 | Text | 左侧竖栏文本工具悬停提示、悬浮条工具名 |
| `tool.number` | 序号 | Number marker | 左侧竖栏序号工具悬停提示、悬浮条工具名 |
| `tool.measure` | 尺寸 | Dimension | 左侧竖栏尺寸工具悬停提示、悬浮条工具名 |
| `tool.highlight` | 高亮 | Highlight | 左侧竖栏高亮工具悬停提示、悬浮条工具名 |
| `tool.mosaic` | 马赛克 | Mosaic | 左侧竖栏马赛克工具悬停提示、悬浮条工具名 |
| `tool.blur` | 模糊 | Blur | 左侧竖栏模糊工具悬停提示、悬浮条工具名 |
| `tool.spotlight` | 聚光灯 | Spotlight | 左侧竖栏聚光灯工具悬停提示、悬浮条工具名 |
| `tool.magnifier` | 放大镜 | Magnifier | 左侧竖栏放大镜工具悬停提示、悬浮条工具名 |
| `tool.pan` | 平移 | Pan | 画布上方平移按钮的悬停提示 |
| `panel.crop` | 裁剪 | Crop | 裁剪面板标题栏 |
| `panel.extend` | 扩展画布 | Extend Canvas | 扩展画布面板标题栏 |
| `panel.objects` | 对象 | Objects | 右侧对象列表标题 |
| `panel.props` | 属性 | Properties | 右侧属性区标题 |
| `panel.help` | 快捷键 | Shortcuts | 快捷键帮助页标题 |
| `action.undo` | 撤销 | Undo | 顶部撤销按钮悬停提示 |
| `action.redo` | 重做 | Redo | 顶部重做按钮悬停提示 |
| `action.save` | 保存 | Save | 底部保存按钮 |
| `action.close` | 取消 | Cancel | 底部取消按钮 |
| `action.apply` | 应用 | Apply | 裁剪与扩展面板的确认按钮 |
| `action.delete` | 删除 | Delete | 对象列表里的删除按钮 |
| `action.fit` | 适应窗口 | Fit | 缩放区的适应窗口按钮 |
| `action.reset` | 恢复默认 | Reset | 预设编辑模式的恢复默认按钮 |
| `action.confirm` | 确定 | OK | 通用确认按钮 |
| `group.color` | 颜色 | Color | 顶栏第一格小标题 |
| `group.width` | 粗细 | Width | 顶栏第二格小标题 |
| `group.lineStyle` | 线型 | Style | 顶栏第三格小标题 |
| `group.fill` | 填充 | Fill | 顶栏第四格小标题 |
| `group.fontSize` | 字号 | Size | 顶栏第五格小标题 |
| `attr.color` | 颜色 | Color | 属性区描边颜色标签 |
| `attr.lineWidth` | 线宽 | Width | 属性区线条粗细标签 |
| `attr.lineStyle` | 线型 | Style | 属性区线型标签 |
| `attr.fill` | 填充 | Fill | 属性区填充标签 |
| `attr.opacity` | 不透明度 | Opacity | 属性区不透明度标签 |
| `attr.fontSize` | 字号 | Size | 属性区字号标签 |
| `attr.blockSize` | 块大小 | Block size | 属性区马赛克块大小标签 |
| `attr.arrowStyle` | 箭头样式 | Arrowhead | 属性区箭头样式标签 |
| `attr.corner` | 圆角 | Radius | 属性区圆角标签 |
| `attr.text` | 文字内容 | Text | 属性区文字内容标签 |
| `attr.unit` | 单位 | Unit | 尺寸注释的单位选项 |
| `attr.angle` | 角度 | Angle | 尺寸注释的角度值 |
| `crop.ratio` | 比例 | Ratio | 裁剪面板比例分组小标题 |
| `crop.free` | 自由 | Free | 裁剪面板自由比例选项 |
| `crop.original` | 原图 | Original | 裁剪面板原图比例选项 |
| `crop.restoreFull` | 恢复整张原图 | Restore full image | 桌面裁剪面板的恢复整张原图按钮 |
| `crop.applyCrop` | 应用裁剪 | Apply | 裁剪面板的应用裁剪按钮 |
| `crop.sizeInfo` | 保留 | Keep | 裁剪面板的保留区域尺寸提示 |
| `extend.direction` | 往哪边扩 | Direction | 扩展画布面板的分组标题 |
| `extend.amount` | 扩展量 | Amount | 扩展画布面板的数值输入区 |
| `extend.background` | 画布底色 | Background | 扩展画布面板的底色分组标题 |
| `extend.applyExtend` | 应用扩展 | Apply | 扩展画布面板的应用按钮 |
| `extend.up` | 上 | Top | 扩展画布上边输入框标签 |
| `extend.down` | 下 | Bottom | 扩展画布下边输入框标签 |
| `extend.left` | 左 | Left | 扩展画布左边输入框标签 |
| `extend.right` | 右 | Right | 扩展画布右边输入框标签 |
| `objects.empty` | 还没有标注对象 | No objects yet | 对象列表为空时的提示 |
| `objects.count` | 个对象 | objects | 已选对象数量的单位词 |
| `status.ready` | 画布已就绪 | Canvas ready | 底部状态栏加载完成提示 |
| `status.saved` | 已保存 | Saved | 底部状态栏保存成功提示 |
| `status.cancelled` | 已取消 | Cancelled | 底部状态栏取消操作提示 |

## 四、原有键（本期未改动，英文包里已在）

| 键名 | 中文 | English |
|---|---|---|
| `openEditor` | 勾画阁·猫抓 编辑 | 勾画阁·猫抓 编辑 |
| `editorTitle` | 勾画阁·猫抓 | 勾画阁·猫抓 |
| `close` | 取消 | Cancel |
| `milestoneHint` | 里程碑一 · 空白标注画布 | Milestone 1 · Empty annotation canvas |
| `imageLoadFailed` | 图片加载失败，请确认资源文件仍然存在 | Failed to load image, please check the asset still exists |
| `statusReady` | 画布已就绪 | Canvas ready |
| `selectTool` | 选择 | Select |
| `arrowTool` | 箭头 | Arrow |
| `rectTool` | 矩形 | Rectangle |
| `ellipseTool` | 椭圆 | Ellipse |
| `textTool` | 文本 | Text |
| `numberTool` | 序号 | Number |
| `mosaicTool` | 马赛克 | Mosaic |
| `lineTool` | 画线 | Line |
| `highlightTool` | 高亮 | Highlight |
| `undo` | 撤销 | Undo |
| `redo` | 重做 | Redo |
| `save` | 保存 | Save |
| `objects` | 对象 | Objects |
| `properties` | 属性 | Properties |
| `emptyObjects` | 还没有标注对象 | No annotations yet |
| `delete` | 删除 | Delete |
| `color` | 颜色 | Color |
| `lineWidth` | 线宽 | Line width |
| `opacity` | 透明度 | Opacity |
| `fontSize` | 字号 | Font size |
| `blockSize` | 马赛克块大小 | Mosaic block size |
| `textContent` | 文字内容 | Text |
| `theme` | 主题 | Theme |
| `themeFollow` | 跟随思源 | Follow SiYuan |
| `themeLight` | 强制浅色 | Force light |
| `themeDark` | 强制深色 | Force dark |
| `zoom` | 缩放 | Zoom |
| `fit` | 适应窗口 | Fit |


## 五、1.5.0 术语修订

| 键 | 旧 | 新 | 说明 |
|---|---|---|---|
| `tool.mosaic` / `hint.mosaic` | Pixelate | Mosaic | 与 README、`attr.blockSize` 及既有 Mosaic 统一 |
| `attr.blockSize` | Block | Block size | Block 在思源里指「内容块」，单用会歧义 |
| `attr.arrowStyle` | Arrow | Arrowhead | 属性区标签指箭头头部，不是箭头本身 |
| `attr.corner` | Corner | Radius | 数值是圆角半径 |
| `dash.dashdot` | Center | Dash-dot | 与 Solid / Dashed / Dotted 并列时，Center 会被读成「居中」 |
| `attr.guides` / `a.dimensionLines` / `tip.dimensionLines` | Guides / Dimension lines | End ticks | 画的是尺寸线两端的短垂线；Guides 易被当成参考线 |
| `layer.top/up/down/bottom` | Top/Up/Down/Bottom | Front/Forward/Backward/Back | 调的是叠放顺序（z-order），不是画布方位 |
| `a.layerTop/Up/Down/Bottom` | Move to the very top … | Bring to front / Bring forward / Send backward / Send to back | 英文设计工具的固定说法 |
| `panel.layers` | Layer | Layers | 面板里有多条层级 |
| `select.scan` / `tip.regionDetect` | Region detect | Auto-detect | 英文里没有 Region detect 这个说法 |
| `themeLight` / `themeDark` | Force light / Force dark | Light / Dark | 下拉选项不用动词开头 |
| `extend.sync` | Sides | Link | 这颗 chip 是「连接」开关，不是「边」 |
| `extend.linkAll` | Link all: … | Link all sides: … | 与 `a.linkAll`、`tip.linkAllSides` 统一 |
| `type.highlightRect` | Highlight box | Box highlight | 与词表里的 Box highlight 统一 |
| `a.frameShape` | Frame shape | Lens shape | 与词表里的 Lens shape 统一 |
| `obj.numberPrefix` | No. {n} | #{n} | No. 容易被读成「没有」 |
| `obj.magnifier` | Magnifier {n}x | Magnifier {n}× | 统一乘号写法 |
| `crop.original` | Orig | Original | 不用无句点的截断词 |
| `crop.restoreFull` | Restore Full Image | Restore full image | 按钮统一句首大写 |


## 六、移动端顶栏与 `_terms` 收尾（1.5.0）

移动端顶栏的文案是代码里的中文字面量，靠 `en.json._terms` 整串精确匹配翻译，第一轮遗漏了几条，现已补齐：

| `_terms` 中文 | 旧 | 新 |
|---|---|---|
| `界线` | Guides | End ticks |
| `尺寸界线` | Dimension guides | End ticks |
| `尺寸界线开关` | Toggle dimension guides | Toggle end ticks |
| `箭头样式` | Arrow style | Arrowhead |
| `中心线` | Center | Dash-dot |
| `块大小` | Block | Block size |
| `圆角` | Corner | Radius |
| `选区识别已开启：点一下画面上的文字或物体即可` | Region detect is on… | Auto-detect is on: click text or an object on the image |
| `选区识别：点一下画面上的文字或物体，自动贴合轮廓` | 缺条（漏翻） | Auto-detect: click text or an object to snap to its outline |
| `线端是否圆润：开了是圆头，关掉是方头` | 缺条（漏翻） | Rounded line ends: round caps when on, square caps when off |
| `线端与折角是否圆润：开了是圆线，关掉是方头尖角` | 缺条（漏翻） | Rounded ends and corners: round when on, square when off |
| `置顶` / `上移` / `下移` / `置底` / `层级` | Top / Up / Down / Bottom / Layer | Bring to front / Bring forward / Send backward / Send to back / Layers |

编号格式的短名与长名也进了词表：`阿拉伯数字`→Arabic、`罗马数字`→Roman、`小写字母`→Lowercase、`大写字母`→Uppercase、`中文数字`→Chinese（长名分别为 Arabic (1, 2, 3)、Roman (I, II, III)、Lowercase (a, b, c)、Uppercase (A, B, C)、Chinese numerals——中文数字的长名不带中文示例，否则英文界面的中文残留检查会把它当成漏翻）。

代码侧：移动端顶栏「编号格式」的 title 改成 `this.trText(item.short)`，否则短名嵌在句子里，`localizeDom` 匹配不到整串，会出现 `Number format: 阿拉伯数字`。

审查脚本：`scripts/audit-i18n.mjs` 的 `mobile` 参数原先只改了一个变量，`isMobileRuntime()` 依赖的 `innerWidth` 与 `pointer: coarse` 在 jsdom 里仍按桌面判定，实际跑的是桌面布局。现在 `mobile` 会伪造 390px 窄屏 + 粗指针，真正切到移动端：

```bash
node scripts/audit-i18n.mjs dist
node scripts/audit-i18n.mjs dist mobile
```
