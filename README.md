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
- 默认跟随本地时间和北半球季节。点太阳图标调整时间、风和季节。19:00 至次日 05:30 点月亮进入星月夜，点天空添星，再点月亮返回。调到白天会自动退出。
- 系统开启「减少动态效果」时默认暂停，仍可平移、切换画风和查看卡片。暂停时投喂直接计数。要看到鱼飞过去或挥旗放出论文，先点播放。切到后台或离开首屏时，动画自动停下。
- 没有 JavaScript 时显示静态预览和英文正文。打印时只保留姓名和正文。

### 试试这些场景

| 本地预览 | 动作 |
| --- | --- |
| [春天的货运车](http://localhost:8000/?lang=zh&season=spring&hour=12&rider=papers) | 挥旗，看看谁接住了论文 |
| [夏天的路口](http://localhost:8000/?lang=zh&season=summer&hour=12&rider=crossing) | 让它们过街，留意最后一只 |
| [秋天的第一课](http://localhost:8000/?lang=zh&season=autumn&hour=15&rider=finetune) | 给小骑手加油三次 |
| [冬夜的动感单车](http://localhost:8000/?lang=zh&season=winter&hour=22&rider=overfit&eval) | 点冲刺，看路灯和检测框 |

### 七个隐藏画面

在场景里找入口，或用下表的本地链接直接预览。风力正负表示方向，下表按绝对值计算，时间和风力的边界值都有效。手动调节后立即按新数值判断。

点「回到公路」或按 `Esc` 退出。每次 `Esc` 依次关闭当前设置面板、骑手卡片或画面，加载中也可取消。先回到公路再找下一个入口。

| 本地预览 | 入口 | 可以试试 |
| --- | --- | --- |
| [浮世绘](http://localhost:8000/?lang=zh&art=ukiyo&wind=2) | 风力调到「狂风」（≥ 1.7），点海上骑手（`ood`） | 逆转风向看落樱，投喂看锦鲤跃出海面 |
| [蓝晒工程图](http://localhost:8000/?lang=zh&art=blueprint&eval&wind=1) | 打开评测，在自行车框内按住 540 毫秒，保持不动。键盘聚焦带自行车框的骑手后按 `Shift+Enter` | 看膝关节和轮缘轨迹，喂鱼看抛物线和速度箭头 |
| [铅笔草稿](http://localhost:8000/?lang=zh&art=sketch&eval) | 让「文献综述」（`papers`）挥旗，点飞起的论文。键盘先关闭评测，聚焦货运车后按 `Shift+Enter` | 开评测看红铅笔批注，调风看卷起的纸角 |
| [像素世界](http://localhost:8000/?lang=zh&art=pixel&hour=22) | 连点「2024 年基线」（`baseline`）三次。可原地快速三击，或跟着骑手点，每次间隔小于 2.8 秒，卡片上的动作也计数 | 夜里看像素灯，开声音响铃，喂鱼看爱心 |
| [City Pop](http://localhost:8000/?lang=zh&season=summer&hour=18.5&art=citypop) | 夏季 18:15–18:45 点天空里的太阳 | 看墨镜和转动的轮圈反光，调风吹动棕榈叶 |
| [黑白默片](http://localhost:8000/?lang=zh&art=silent&wind=2) | 点戴高礼帽的 1885 年高轮车骑手（`legacy`） | 刮风时看礼帽飞走，留意鹈鹕何时回望镜头 |
| [水墨留白](http://localhost:8000/?lang=zh&art=ink&hour=6&wind=0) | 05:30–07:30 风力不超过 0.25 时点远山 | 看车轮留下的飞白，投喂让墨点化为鱼 |

找不到骑手时，可用 `?rider=baseline` 这样的本地参数直接定位。定位本身不算点击。拖动画面、改选别的骑手或关掉卡片会清空连点次数。

### 核对画风位置

打开[画风对照页](http://localhost:8000/tools/compare.html)，选择画风和屏幕尺寸，左右拖动分界线，或聚焦画面后用方向键移动。左侧是原景，右侧是同一时刻的彩蛋。可用 `Home` 和 `End` 查看两张完整画面。对照页和骑手总览仅供本地检查，不随主页发布。

在任意预览地址添加 `&paused` 可以从首帧暂停，方便对比不同设备的姓名、地平线和车轮位置。

## 维护

| 内容 | 位置 |
| --- | --- |
| 个人信息、论文、奖项和链接 | `index.html`，经历和奖项的中文译文写在 `data-zh` |
| 界面文字 | `assets/js/i18n.js`，英文与 HTML 的默认内容保持一致 |
| 布局、配色和打印 | `assets/css/main.css` |
| 按钮、卡片和语言切换 | `assets/js/main.js` |
| 画风触发时间、风力、长按区域与连点 | `assets/js/scene/triggers.js` |
| 骑手、车辆和路口 | `assets/js/scene/` 下的 `specimens.js`、`parts.js`、`vehicles.js` 和 `crossing.js` |
| 骑手互动与评测标注 | `assets/js/scene/encounters.js`、`assets/js/scene/tracking.js` |
| 四季、流星与海面倒影 | `assets/js/scene/seasons.js`、`assets/js/scene/starlight.js` |
| 相机、动画和天空 | `assets/js/scene/world.js`、`assets/js/scene/scenery.js` |
| 七种画风、共享绘制与几何 | `assets/js/art/` |
| 按需加载的星月夜 | `assets/js/starry/starry.js` |
| 预览与测试 | [骑手总览](http://localhost:8000/tools/sheet.html?boxes=1)、`tests/` |

新增骑手时，给 `SPECIMENS` 添加唯一的 `id`、双语文案、检查结果和绘制函数。路面骑手各占一行，向右行驶用 `y < 872`，向左用 `y > 872`。地面物体的缩放和视差由 `depth(y)` 统一计算。风速变化时按每帧位移累加距离，避免画面跳动。

所有画风与 SVG 场景共用相机、海平线、沿岸景物、骑手姿势与动画时钟。姓名由 `art/geometry.js` 读取原页面每个字母的位置和基线，换行、缩放和字体加载后跟随页面重新测量。每个画面首次打开时才加载，入口和切换逻辑在 `main.js`。暂停后只在交互或布局变化时重绘，离屏或切到后台时停止。调整首屏几何或昼夜分界时，同步检查样式表、HTML 中的首帧配色和场景测试。

## 发布

GitHub Actions 在拉取请求和推送到 `master` 时运行测试。发布目录仅含 `index.html`、`assets/` 和 `CNAME`。Umami 只在正式域名加载，并尊重 Do Not Track。论文、个人资料和邮件链接分别使用 `publication_click`、`profile_click` 和 `contact_click`。

## 致谢与许可

灵感来自 [Simon Willison 的鹈鹕测试](https://simonwillison.net/2024/Oct/25/pelicans-on-a-bicycle/) 和梵高的《星月夜》。代码使用 [MIT 许可证](LICENSE)，Archivo 字体使用 [SIL Open Font License 1.1](THIRD_PARTY_NOTICES.md)。
