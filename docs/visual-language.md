# 主题与动作 / Theme and motion

每套主题用一个原创物件、一枚元素徽章、一组控件边缘和一个指针轮廓建立辨识度。背景插画仅随站点交付。服装结构决定轮廓，身份与气质决定动作节奏。优先保证可读性、键盘访问和点击区域稳定。

Each theme pairs an object, an original insignia, a surface treatment and a cursor silhouette. The site alone includes the panoramic paintings. Outfits inform outlines. The objects and movements reflect each theme's personality. Text, focus and hit areas remain stable.

| ID | 设计线索 | 界面与反馈 | Visual reference |
| --- | --- | --- | --- |
| clover | 火、冒险背包、皮革与幸运叶 | 缝线、铆钉、短促轻弹 | Scarlet pack, brass, stitched canvas |
| lyre | 风、吟游诗人、乐器与羽毛 | 鎏金弧线、羽翼舒展 | Lyre, feather, emerald silk |
| amber | 岩、典仪、琥珀与石刻 | 切角、方折、短而稳的按压 | Amber seal and architectural corners |
| cloudbell | 冰、山间信使、红绳与铜铃 | 云弧、六角雪晶、轻摆 | Cloud curls, chime and snow crystal |
| sakura | 冰、学院装、百褶与缎带 | 双线、花瓣冰晶、轻快折角 | Sailor stripes, folded ribbon, ice petals |
| verdant | 草、智慧、书页与新生枝芽 | 叶脉、花苞、柔和上扬 | Botanical codex, leaf veins and bud |
| thunder | 雷、剑术、玉簪与紫晶 | 菱形、剑锋、快速收束 | Amethyst blade, hairpin and violet tassels |
| tide | 水、剧院、礼帽与珍珠 | 水滴、冠饰、波浪与回旋 | Opera crown, gemstone and pearls |
| glowpost | 春日、格纹制服、信件与萤光 | 邮票齿孔、萤翼、信封折角 | Postage stamp, plaid ribbon, wing clasp |

组件库使用浏览器的顶层画布绘制光标。速度决定彗尾长度，停止后回落到主题指针。参考了 [FluidCursor 的交互说明](https://github.com/lyfiiu/FluidCursor/releases/tag/v2.0.0)。网页控制范围限于挂载区域，跨域内容、系统窗口和浏览器自身菜单由宿主控制。强制颜色或触摸输入下保留系统行为。页面退出、失焦和视口外场景会停止非必要更新。

The cursor uses a browser top-layer canvas. Motion and trails respond to pointer speed. The page cannot control browser chrome, native OS surfaces or cross-origin frames. Forced colors and touch retain platform behavior. The illustrated banner uses independent planes, optional ambient particles and a pause action.
