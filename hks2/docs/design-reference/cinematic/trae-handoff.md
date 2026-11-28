# 《第一问》纸上赛跑

用同一部手机和同一张照片讲一次模型推理。两只折纸信使背着不同数量的信封，体型较大的青色信使先到。保留用户的猜测，把实验留下的疑问翻成下一页手记。

## 动效与状态

| 时刻 | 画面与行为 |
| --- | --- |
| 选 A 或 B | 约 240 ms 画出选择圈。对应纸偶做一次短起跳。保留「我还拿不准」选项。 |
| 翻开结果 | 镜头轻推。预备 130 ms 后两只纸偶同时出发。使用相同的赛程与线性位移。 |
| B 抵达 | 起跑后 400 ms 到达。`25 ms` 数字短亮，A 继续跑。 |
| A 抵达 | 起跑后 1280 ms 到达。显示 `80 ms`、原先猜测和比较结论。界面说明动画按用时比例放慢。 |
| 写下第一问 | 山谷压暗。纸页翻开，文字随输入更新。确认后在纸页外沿留下细线。 |

以上时间为演示节奏。检测到系统减少动效偏好，或用户主动开启减少动效时，直接展示对应状态。手机上把插画和赛道放在表单之前，两个时长用文字保留。内置案例的数值仅供演示。

## 插画提示词

使用 Codex 内置生图工具。山谷为独立背景。信使图用两个背景定位分别显示角色，保留透明通道。

**纸雕峡谷**

```text
Generate one gorgeous cinematic WIDE 3:2 landscape illustration, no text or UI, as the stage backdrop of a handmade interactive Chinese pop-up science picture book. Macro cinema photography of an actual three-dimensional tabletop world made out of hand-painted gouache paper, translucent tracing paper, rough cardstock, matte cutout shapes, dust of pigment: a folded open paper landscape of apricot, ochre and ochre-red desert plateau, sea-glass turquoise paper river folds flowing between deep dark teal accordion cliffs, and thin suspended translucent ivory geometrical paper strips. A small physical smartphone in a simple dark turquoise casing tilted on its edge mid-distance slightly right of center, subtly evokes computer vision, its matte glass frames the silhouette of a tiny red paper bird (bird is a flat symbol within the glass, not a major character). Two narrow blank paths converge visually across terrain but no visible racers, no numbers, no lanes with labels. Expansive deep midnight indigo paper sky above, a half-cut ochre sun and warm edge light from top right, spectacular mysterious twilight of imagination, cinematographic side lighting and believable shadows, strong foreground diagonals, exquisite tangible paper fibers, fine hand-torn edges, copper ember accents, all rich colors held in a tasteful palette. The composition is a single world, a single camera, strong dimensional depth like an independent animated analog stop-motion film frame. Mid-distance shapes are richly detailed, the bottom quarter quiet mostly dark teal to leave space for overlay. Objects feel designed by an accomplished children's-book illustrator and photographed. High craft and an adventurous warm soul, slightly imperfect artful asymmetry. Wide shot, no depth-of-field blur over focal papercraft, avoid 3D glossy CGI, stock photography, generic flat gradients, branding, typography, humans, charts, interface, framing or caption.
```

**两只折纸信使**

```text
Transparent PNG with genuine alpha, landscape 3:2, two SEPARATE companion characters placed in their own equal-width half with a very broad fully transparent vertical gutter between the left and right characters, and generous transparent margin around them. They are handcrafted stop-motion paper puppets for a cinematic science picture book about model inference, not robots made of metal. LEFT puppet: small compact brick-red folded origami messenger creature shaped like a young rushing animal, with a little visible dark cream oval eye, angular folded legs, oxide-red and orange accordion tail and an ivory folded-paper dispatch on its back. RIGHT puppet: visibly larger and wider turquoise and deep teal origami messenger creature with long broad folded appendages and a butter-yellow light-touched eye; it carries two visibly overlapping folded-paper dispatches on its back. Both face to the right, profiles, leaned forward mid-run, dynamic silhouette, tactile painted gouache cardstock, tiny paper fiber details, slightly torn paper edges, distinct poses and memorable charming faces, warm amber key light from upper right, sharp edges well separated from background alpha. Full bodies each, independently usable as a sprite, normalized vertical baseline with white space above and below. Two characters only, no scene behind them, no floor, no ground shadow beyond feet, no frame, no text, no letters, no numbers, no extra props, no gradients outside the figures. Deliberate crafted art direction, playful but never plastic or glossy.
```

