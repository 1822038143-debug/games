# Games

## Coast Rush · 晴湾飞驰

可离线游玩的 3D 赛车游戏。电脑版包含燕园、晴湾海岸和云岭拉力赛，可以驾驶五款车，在高原岔路口选择柏油南线或砂石北线。

**[下载游戏 ZIP](https://github.com/1822038143-debug/games/archive/refs/heads/main.zip)**

完整解压后，用最新版 Edge 或 Chrome 打开顶层的 **index.html**。选择赛道即可驾驶，无需安装 Node.js 或联网。游戏使用 WebGL 2，建议开启硬件加速。

![云岭拉力赛隧道](preview/bore.jpg)

## 赛道

| 赛道 | 跑法 |
| --- | --- |
| 北京大学 · 燕园 | 环绕未名湖，经过博雅塔、图书馆和百周年纪念讲堂，可在地图中选景 |
| 晴湾海岸 | 沿海岸和山路竞速，或自由探索支路 |
| 云岭拉力赛 | 共用起点，约 420 米后穿过分线门，最后汇合冲刺 |

云岭北线向左进入，约 14.80 公里，含砂石路和赤石峡隧道。南线向右进入，约 16.40 公里，沿柏油路穿过云杉岭隧道。两条线在风口山隧道前汇合，各自保存最佳成绩。成绩、选车和车漆保存在当前浏览器本地。

![拉力赛岔口](preview/ridge-split.jpg)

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

车库中可拖动旋转车辆。选择第 5 辆可驾驶 A3 Rally #20。比赛中切换车型会重新发车。

![20 号拉力赛车](preview/a3-front.jpg)

## 手机版

[手机版单文件](CoastRush/CoastRush-Mobile.html) 是此前的触屏版，包含燕园和晴湾海岸，尚未同步电脑版的五车车库和云岭拉力赛。建议使用支持 WebGL 的浏览器横屏游玩。

## 源码与离线构建

- 电脑版入口为 `CoastRush/desktop/index.html`。加上 `?map=rally` 或 `?map=coast` 可直接进入对应赛道。
- `CoastRush/desktop/` 包含赛道、物理、车辆模型和界面源码。上级目录的 JS 资源文件包含本地贴图和车辆数据，移动文件时应保留目录结构。
- 可选构建命令为 `node CoastRush/desktop/build.cjs`。在仓库根目录执行后生成可单独复制的 `CoastRush/CoastRush.html`，无需安装 npm 依赖。

## 来源

车辆性能为游戏模拟参数。燕园参考[北大校园地图](https://www.sis.pku.edu.cn/docs/20191217084601713648.pdf)进行虚拟改编。云岭路线为原创，20 号车造型参考[原车报道](https://news.bandao.cn/a/1772757448140535.html)。游戏与相关品牌、学校和电影制作方无隶属关系。

第三方素材署名及许可见 [CREDITS](CoastRush/CREDITS.txt) 和 [Three.js 许可](CoastRush/vendor/LICENSE)。

