# Games

## Coast Rush · 晴湾飞驰

可离线游玩的 3D 赛车游戏。电脑版包含燕园、晴湾海岸、云岭拉力赛和沐尘100，可以驾驶五款车，在高原岔路口选择柏油南线或砂石北线。

**[下载游戏 ZIP](https://github.com/1822038143-debug/games/archive/refs/heads/main.zip)**

完整解压后，用最新版 Edge 或 Chrome 打开顶层的 **index.html**。选择赛道即可驾驶，无需安装 Node.js 或联网。游戏使用 WebGL 2，建议开启硬件加速。

![松云垭口的盘山弯道](preview/pass.jpg)

## 赛道

| 赛道 | 跑法 |
| --- | --- |
| 北京大学 · 燕园 | 环绕未名湖，经过博雅塔、图书馆和百周年纪念讲堂，可在地图中选景 |
| 晴湾海岸 | 沿海岸和山路竞速，或自由探索支路 |
| 云岭拉力赛 | 共用起点，约 420 米后穿过分线门，最后汇合冲刺 |
| 沐尘100 | 单人计时，起跑 420 米后左转走北线，右转走南线，最后汇合冲刺 |

沐尘100 的两条路线位于同一张地图。南线全程柏油，约 13.33 公里，沿途经过林间九连弯和 450 米的九曲岭隧道。北线约 13.00 公里，起步为柏油路，里程 3.0 至 9.8 公里为砂石路。降雪和树上积雪仅出现在北线雪山区域。两线各自保存最佳成绩。旧版沐尘路线的起终点和检查门与新版有差异，旧纪录单独保留。

云岭拉力赛在起点后约 420 米分岔，两条路线在风口山隧道前汇合。

| 分岔方向 | 里程 | 检查点 | 特色路段 |
| --- | --- | --- | --- |
| 左转 · 北线 | 16.28 公里 | 27 | 砂石路、赤石峡隧道、鹰背岭 |
| 右转 · 南线 | 18.54 公里 | 29 | 柏油路、云杉岭隧道、松云垭口 |

电脑版已加宽路面，检查点尽量设在直道。比赛时擦碰路边会减速，自由驾驶时仍可离开主路。山路上的坡度会影响车速，遇到连续发卡弯请留意弯前提示和黄黑箭头。

南北线分别计时，新赛道的成绩与旧版分开保存。成绩、选车和车漆保存在当前浏览器本地。

![拉力赛岔口](preview/ridge-split.jpg)

![云岭拉力赛隧道](preview/bore.jpg)

## 电脑操作

| 按键 | 功能 |
| --- | --- |
| Enter | 开始比赛或确认选车 |
| WASD 或方向键 | 加速、转向、刹车及倒车 |
| 空格 / Shift | 手刹漂移 / 氮气加速 |
| G / 1–5 | 打开车库 / 选择车型 |
| Tab / Esc | 赛道地图 / 暂停或返回 |
| C / Q / E | 切换视角 / 左顾 / 右顾 |
| R | 复位，比赛中加罚 3 秒 |
| H / M | 干湿路面外观 / 声音开关 |
| 点击季节按钮 / N | 依次切换四季 / 切换昼夜 |

车库中可拖动旋转车辆。选择第 5 辆可驾驶 A3 Rally #20。比赛中切换车型会重新发车。

![20 号拉力赛车](preview/a3-front.jpg)

## 手机版

[手机版单文件](CoastRush/CoastRush-Mobile.html) 是此前的触屏版，包含燕园和晴湾海岸，尚未同步电脑版的五车车库和云岭拉力赛。建议使用支持 WebGL 的浏览器横屏游玩。

## 源码与离线构建

- 电脑版入口为 `CoastRush/desktop/index.html`。加上 `?map=muchen`、`?map=rally` 或 `?map=coast` 可直接进入对应赛道。
- `CoastRush/desktop/` 包含赛道、物理、车辆模型和界面源码。上级目录的 JS 资源文件包含本地贴图和车辆数据，移动文件时应保留目录结构。
- 可选构建命令为 `node CoastRush/desktop/build.cjs`。在仓库根目录执行后生成可单独复制的 `CoastRush/CoastRush.html`，无需安装 npm 依赖。

## 松云垭口桌面样段

[直接试玩云岭南线 9.00 km](CoastRush/desktop/index.html?map=rally&preview=songyun)。沿路到 9.60 km，9.26 km 处观察发卡弯指向、山体和两侧植被。按 H 对比干湿路面。Enter 从比赛起点重新发车。直接打开游戏不带预览参数时仍从原起点开始。

- 本轮以整合沐尘双线的 `aca12d7` 为基线。赛道数据入口为 [maps.js](CoastRush/desktop/maps.js)，统一管理地图 ID、旧别名、路线生成函数、路宽、检查门参数和成绩键。新增地图还要添加首页入口、场景构建和回归用例。
- [songyun.js](CoastRush/desktop/songyun.js) 细分云岭南线可见的近坡和山壁。道路旁网格为 5 米，外侧山体为 10 米。地表按坡度、光照和高度混合草地、岩石与雪线。新增草木按绘制三角形落地，使用独立随机序列，保留原有驾驶碰撞。样段外沿用原场景，其他路段也可能看到同一片远山。
- [world.js](CoastRush/desktop/world.js) 按里程与横向位置添加车辙、修补痕和雨后反射强弱。只改外观。远景裁剪按云岭静态物件的类别和距离执行。
- 如需分开复核，`1868d6d` 含注册和地形修复，`54f99a0` 加入山体林带，`053014c` 加入路面细节，`6ce12a3` 修复雨后倒影。用 `git worktree add --detach ../coastrush-check 1868d6d` 在独立目录打开改造前的版本，也可替换为上面各提交号。正式回退按相反顺序对需要撤销的提交使用 `git revert`。

## 固定机位与性能对照

在仓库根目录用 PowerShell 执行，选择一个空的输出目录。基线源码独立展开，两个版本均由同一份测试脚本拍摄。需安装 Chrome 和 Playwright。可设置 `COASTRUSH_NODE_MODULES` 指定模块目录。

```powershell
git worktree add --detach ../coastrush-aca12d7 aca12d7
$env:COASTRUSH_SOURCE = (Resolve-Path ../coastrush-aca12d7/CoastRush/desktop/index.html).Path
node CoastRush/tests/benchmark.cjs work/bench/before --full
Remove-Item Env:COASTRUSH_SOURCE
node CoastRush/tests/benchmark.cjs work/bench/final --full
node CoastRush/tests/compare.cjs work/bench
```

打开 `work/bench/compare.html`，左右拖动查看同机位前后截图。该工具核对浏览器、显卡、分辨率、镜头与机位列表。只需要截图时请用单独的目录并省略 `--full`，避免覆盖已有的帧时间数据。可通过 `COASTRUSH_MAP` 限定拍摄地图。

基准采用 1440 × 900、像素比 1、A3 Rally #20、夏季白天和干燥路面。追车镜头沿同一条 600 米轨迹以 30 m/s 循环，三轮各预热 15 秒再采集 60 秒，逐项取中位数。帧时间按浏览器相邻动画帧的实际间隔计算，包含浏览器调度。绘制次数包含主镜头、阴影和反射。五次重开记录渲染器中的几何体和纹理数量。实车操控由下方物理回归另测。

### 2026 年 12 月 22 日桌面实测

![左侧为整合基线，右侧为松云垭口改造后。上排为 9.26 km，下排为 9.307 km](preview/songyun-comparison.jpg)

本机 Chrome 159.0.8154.113，Intel Iris Plus，D3D11。固定轨迹测试只测干路。完成采样后另修正了雨后镜头遮挡并重拍全部机位。已舍弃浏览器更新前的一次基线结果。

| 指标 | 基线 `aca12d7` | 样段改造后 |
| --- | ---: | ---: |
| 帧率中位数（取三轮平均帧率的中位数） | 48.0 FPS | 58.4 FPS |
| 帧间隔 P50 | 19.4 ms | 16.7 ms |
| 帧间隔 P95 | 26.8 ms | 21.0 ms |
| 每帧绘制次数中位数 | 652 | 416 |
| 连续五次重开，几何体 / 纹理数量 | 3060 / 35 | 2534 / 36 |

P95 降低 21.6%，仍未达到建议的 60 FPS 和 P95 ≤ 20 ms。单机结果会随负载变化。三轮原始 P95 分别为 25.4、26.8、32.7 ms 和 22.5、20.8、21.0 ms。

源码与单文件各跑完 30 场，包含五款车和六条路线。每版检查了 74,001 个路面点，未检出地表穿过道路或缺失。另用 `node CoastRush/tests/preview.cjs work/bench` 打开生成的对比页，检查 13 对图片、试玩入口、连续驾驶 600 米、弯中干湿切换和重新发车。实时测试由脚本按动画帧控制油门、转向和制动。

## 桌面回归测试

在项目根目录运行 `node --test CoastRush/tests/physics.test.cjs CoastRush/tests/maps.test.cjs`，检查地图别名、过门方向、坡度、碰撞和车辆性能。

安装 Playwright 并准备好 Chrome 后，运行 `node CoastRush/tests/desktop.cjs`。脚本会从首页进入四张地图，检查操作、路面网格和五款车的完赛情况。全程驾驶由脚本逐步输入转向、油门和刹车，按游戏的物理步长加速仿真。截图默认保存在系统临时目录下的 `coastrush-tests`。可用环境变量 `COASTRUSH_BUNDLE` 指定离线构建文件，用 `COASTRUSH_OUTPUT` 指定截图目录。

设置 `COASTRUSH_TERRAIN_ONLY=1` 可只查路面与地面。脚本在约 3 米长的每个路段中点，采样中心和两侧路缘内 20 厘米处，另含拉力起终点缓冲区。它比较实际渲染网格的高度，无法排除采样点之间或树石、隧道壳体等独立物件的穿插。

## 来源

车辆性能为游戏模拟参数。燕园参考[北大校园地图](https://www.sis.pku.edu.cn/docs/20191217084601713648.pdf)进行虚拟改编。沐尘100 为本项目重新设计的缩短路线，云岭路线为原创，20 号车造型参考[原车报道](https://news.bandao.cn/a/1772757448140535.html)。游戏与相关品牌、学校和电影制作方无隶属关系。

第三方素材署名及许可见 [CREDITS](CoastRush/CREDITS.txt) 和 [Three.js 许可](CoastRush/vendor/LICENSE)。

