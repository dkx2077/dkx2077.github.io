# Kaixin Deng · 邓楷馨

[个人主页](https://www.dengkaixin.com/) · [论文](https://www.dengkaixin.com/#publications) · [联系](https://www.dengkaixin.com/#contact)

![海滨公路上骑车的鹈鹕](assets/og.jpg)

## 本地运行

需要 Node.js 20 及以上版本和 Python 3。静态站点，无需安装依赖或构建。

```sh
npm test
npm run serve
```

打开 [localhost:8000](http://localhost:8000)。[中文日景](http://localhost:8000/?lang=zh&hour=12) · [英文夜景](http://localhost:8000/?lang=en&hour=22) · [星月夜](http://localhost:8000/?hour=23&starry) · [跨年](http://localhost:8000/?season=newyear&hour=23)

## 场景

- 横向拖动或用左右方向键浏览。点骑手打开卡片，再点一次触发动作。点空白处喂鱼。
- 用 `Tab` 移动焦点，`Enter` 或空格选中，`Esc` 关闭。快捷键 `G` 添加骑手，`E` 切换评测，`B` 响铃。
- 评测按鹈鹕、自行车、骑行三项标注。检测框偶尔跟错目标，卡片保留原始判定。随机生成在本地完成，最多保留十位新增骑手。
- 默认跟随本地时间和北半球季节。点太阳图标调整时间、风和季节。夜间点月亮进入星月夜，点天空添星。
- 系统开启减少动态效果时，先点播放。切到后台或离开首屏时，动画自动停下。
- 没有 JavaScript 时显示静态预览和英文正文。打印时只保留姓名和正文。

### 试试这些场景

| 本地预览 | 动作 |
| --- | --- |
| [春天的货运车](http://localhost:8000/?lang=zh&season=spring&hour=12&rider=papers) | 挥旗，看看谁接住了论文 |
| [夏天的路口](http://localhost:8000/?lang=zh&season=summer&hour=12&rider=crossing) | 让它们过街，留意最后一只 |
| [秋天的第一课](http://localhost:8000/?lang=zh&season=autumn&hour=15&rider=finetune) | 给小骑手加油三次 |
| [冬夜的动感单车](http://localhost:8000/?lang=zh&season=winter&hour=22&rider=overfit&eval) | 点冲刺，看路灯和检测框 |

### 七个隐藏画面

在场景里找入口，或用下表的本地链接直接预览。点「回到公路」或按 `Esc` 退出。打开卡片时，先按一次 `Esc` 收起卡片。风力正负表示方向，下面按绝对值计算。

| 本地预览 | 入口 | 可以试试 |
| --- | --- | --- |
| [浮世绘](http://localhost:8000/?lang=zh&art=ukiyo&wind=2) | 风力至少 1.7 时点海上骑手 | 逆转风向看落樱，投喂看锦鲤跃出海面 |
| [蓝晒工程图](http://localhost:8000/?lang=zh&art=blueprint&eval&wind=1) | 打开评测，按住自行车约半秒。键盘聚焦骑手后按 `Shift+Enter` | 看膝关节和轮缘轨迹，喂鱼看抛物线和速度箭头 |
| [铅笔草稿](http://localhost:8000/?lang=zh&art=sketch&eval) | 让「文献综述」挥旗，点飞起的论文。也可关闭评测，聚焦货运车后按 `Shift+Enter` | 开评测看红铅笔批注，调风看卷起的纸角 |
| [像素世界](http://localhost:8000/?lang=zh&art=pixel&hour=22) | 连点「2024 年基线」三次，卡片上的动作也计数 | 夜里看像素灯，开声音响铃，喂鱼看爱心 |
| [City Pop](http://localhost:8000/?lang=zh&season=summer&hour=18.5&art=citypop) | 夏季 18:15–18:45 点天空里的太阳 | 看墨镜和转动的轮圈反光，调风吹动棕榈叶 |
| [黑白默片](http://localhost:8000/?lang=zh&art=silent&wind=2) | 点戴高礼帽的 1885 年高轮车骑手 | 刮风时看礼帽飞走，留意鹈鹕何时回望镜头 |
| [水墨留白](http://localhost:8000/?lang=zh&art=ink&hour=6&wind=0) | 05:30–07:30 风力不超过 0.25 时点远山 | 看车轮留下的飞白，投喂让墨点化为鱼 |

## 维护

| 内容 | 位置 |
| --- | --- |
| 个人信息、论文、奖项和链接 | `index.html`，经历和奖项的中文译文写在 `data-zh` |
| 界面文字 | `assets/js/i18n.js`，英文与 HTML 的默认内容保持一致 |
| 布局、配色和打印 | `assets/css/main.css` |
| 按钮、卡片和语言切换 | `assets/js/main.js` |
| 骑手、车辆和路口 | `assets/js/scene/` 下的 `specimens.js`、`parts.js`、`vehicles.js` 和 `crossing.js` |
| 骑手互动与评测标注 | `assets/js/scene/encounters.js`、`assets/js/scene/tracking.js` |
| 四季、流星与海面倒影 | `assets/js/scene/seasons.js`、`assets/js/scene/starlight.js` |
| 相机、动画和天空 | `assets/js/scene/world.js`、`assets/js/scene/scenery.js` |
| 七种画风、共享绘制与几何 | `assets/js/art/` |
| 按需加载的星月夜 | `assets/js/starry/starry.js` |
| 预览与测试 | [骑手总览](http://localhost:8000/tools/sheet.html?boxes=1)、`tests/` |

新增骑手时，给 `SPECIMENS` 添加唯一的 `id`、双语文案、检查结果和绘制函数。路面骑手各占一行，向右行驶用 `y < 872`，向左用 `y > 872`。地面物体的缩放和视差由 `depth(y)` 统一计算。风速变化时按每帧位移累加距离，避免画面跳动。

所有画风与 SVG 场景共用相机、骑手姿势与动画时钟。每个画面首次打开时才加载，入口和切换逻辑在 `main.js`。暂停后只在交互或布局变化时重绘，离屏或切到后台时停止。调整首屏几何或昼夜分界时，同步检查样式表、HTML 中的首帧配色和场景测试。

## 发布

GitHub Actions 在拉取请求和推送到 `master` 时运行测试。发布目录仅含 `index.html`、`assets/` 和 `CNAME`。Umami 只在正式域名加载，并尊重 Do Not Track。论文、个人资料和邮件链接分别使用 `publication_click`、`profile_click` 和 `contact_click`。

## 致谢与许可

灵感来自 [Simon Willison 的鹈鹕测试](https://simonwillison.net/2024/Oct/25/pelicans-on-a-bicycle/) 和梵高的《星月夜》。代码使用 [MIT 许可证](LICENSE)，Archivo 字体使用 [SIL Open Font License 1.1](THIRD_PARTY_NOTICES.md)。
