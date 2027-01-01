# PaperNet 交接 · 2027-01-01 · v1.0.0-beta.1

**[自由实验](release/PaperNet-Free.html)** · [中文录屏](docs/PaperNet-Free-Preview.zh.mp4) · [本机首页](release/index.html) · [验收记录](docs/TEST-REPORT.md)

[公开试玩](https://ki123-gif.github.io/PaperNet/) · [在线自由实验](https://ki123-gif.github.io/PaperNet/PaperNet-Free.html) · [直接做一道预测题](https://ki123-gif.github.io/PaperNet/PaperNet-Free.html#PN1-QA-12-11450) · [发布清单](https://ki123-gif.github.io/PaperNet/version.json) · [Pages 提交 7cc41b4](https://github.com/ki123-gif/PaperNet/commit/7cc41b4993b75a341473e4d4a3d9a76c2994e067)

v1.0.0-beta.1 的公开包含 10 个应用与教学资源文件，另附 version.json。GitHub 仓库保留源码、测试、截图和中文版自由实验短片。

## 一分钟验证“同组却不通”

1. 在双交换机示例中点“记录对比”。A 和 C 都接入 VLAN 10，A 的广播通过互联链路送达 C。
2. 保持两台设备的接线与 VLAN 不变，取消互联放行的 10。再发一次，广播停在 SW1。广播矩阵的 A → C 显示“链路未放行”。
3. 保留限制，选中 C 并改接 SW1。C 又能收到广播。这次是本机转发，无需通过互联链路。
4. 在“分享实验”里载入 `PN1-QA-12-11450`。让同学先猜，再解释为什么 B 能收到而 C 收不到。实验码只包含当前拓扑、端口配置、互联状态、发送方和题型，不记录学生信息。

[中文界面](docs/free-lab.zh.png) · [广播矩阵](docs/free-matrix.png) · [手机界面](docs/free-phone.png)

在 `app` 下运行 `npm run review:serve -- --port=4198` 后访问 `http://127.0.0.1:4198/PaperNet-Free.html`。离线包为 `work/PaperNet-Review-1.0.0-beta.1.zip`。解压后打开 PaperNet 目录中的 index.html。150 秒主视频沿用 v0.8.0，自由实验短片单独保存。

这套模型设有两台交换机、一条无环互联链路、三组 VLAN 和 2 至 5 台电脑。回放按教学顺序拆解广播，不模拟实际时间、路由、端口协商或真实发包。自由实验与 AR 纸卡是两个独立入口。下一轮应使用实体打印纸卡测识别表现，并让初次接触 VLAN 的学生独立预测和解释结果。

## 历史交接 · 2027-01-01 · v0.9.0-beta.1

**[本机 AR 实验](release/PaperNet-AR.html)** · [新版首页](release/index.html) · [测试记录](docs/TEST-REPORT.md) · [真机记录表](docs/FIELD-TEST.md)

[公开试玩](https://ki123-gif.github.io/PaperNet/) · [在线 AR 纸卡](https://ki123-gif.github.io/PaperNet/PaperNet-AR.html) · [中文演示](docs/PaperNet-AR-Preview.zh.mp4) · [发布清单](https://ki123-gif.github.io/PaperNet/version.json) · [Pages 提交](https://github.com/ki123-gif/PaperNet/commit/d10f055675e05bb5c45d78fdda97b968cf64f1d2)。公开站点使用 v0.9.0-beta.1 验收包，150 秒主视频仍为 v0.8.0。

## 体验 AR 纸卡

在 `app` 下运行 `npm run review:serve -- --port=4197`。打开 `http://127.0.0.1:4197/PaperNet-AR.html`。不使用相机时也可打开本地 HTML。离线包为 `work/PaperNet-Review-0.9.0-beta.1.zip`，解压后保留同一目录的所有文件。首页的 150 秒演示仍是 v0.8.0，清单单独标注了录像版本。

1. 选 A，切换“看标记”观察四边，点“旋转”和“缩小”。切回“显示叠加”。模型朝向和大小改变，接收方仍然是 C。
2. 选 C，遮挡再移开。系统在不完整时停止判断，恢复后需要连续三次稳定采样。
3. 把 A 拖到右侧。点“发送广播”，观察交换机向 B 转发并跳过 C。
4. 使用实物时，在本机或 HTTPS 上点击“开启相机”，对准[打印纸卡](release/PaperNet-Cards.pdf)。按[记录表](docs/FIELD-TEST.md)另行记录真实环境数据。切回模拟纸卡、离开页面或隐藏标签页时关闭视频。

## 技术与证据

识别器先从黑白图案读出编号和正向，再把四角按纸卡本地坐标排序。投影矩阵使电脑底座随平面移动。高度使用估计焦距，无物理长度标定。规则引擎仍按中心所在区域判定 VLAN。旋转、缩放和 3D 绘制都不能直接改写广播结果。缺少 WebGL 时保留标签和纸卡操作。

本轮已测软件、模拟画面和合成视频。现场仍需测不同机型、斜拍、反光、遮挡恢复与十分钟运行。尚未测量真实教学效果。

---

## 历史交接 · 2027-01-01 · v0.8.0

**本机试玩**　[3D 实验桌](release/index.html) · [150 秒演示](release/PaperNet-Showcase.mp4) · [A4 纸卡](release/PaperNet-Cards.pdf) · [测试记录](docs/TEST-REPORT.md)

[公开试玩](https://ki123-gif.github.io/PaperNet/) · [站点版本](https://ki123-gif.github.io/PaperNet/version.json) · [v0.8.0 发布提交](https://github.com/ki123-gif/PaperNet/commit/f2ed244beab67287ffe1504862c21c900559792e)。公开站点由独立的 gh-pages 分支提供，保留 8 个文件、版本清单和 .nojekyll。离线使用可下载仓库并打开 `release/index.html`，或解压本机的 `work/PaperNet-Review-0.8.0.zip` 后打开 `PaperNet/index.html`。

## 现场演示

1. 点“发送广播”，暂停后选“检查 B”。让观众解释 B 为什么收不到。再选“检查 C”，对照端口说明和亮起的网线。可用右上角全屏按钮放大实验桌，按 Esc 返回。
2. 点 B，观察接收方变成 B 和 C。重置，再点 A。切到“纸卡”和“识别”，布局保持不变。遮住 C，判断暂停。恢复后识别器需要三次稳定采样。
3. 进入“挑战校园网络”，预演并应用两步，验证配置后回看两种顺序。比较先挪服务器时学生 D 短暂收到广播与先挪 D 时访客 E 多收到一步的差别。

**可以复述的原理**　纸卡的位置代表交换机端口所属的 VLAN。A 从哪个 VLAN 发出广播，交换机就只向该 VLAN 的其他端口转发。初始 A 和 C 同组，只挪 B 会让三台电脑同组。改挪 A，A 和 B 同组，C 才会被隔离。接收广播和读取服务器文件是两个不同问题。

## 技术记录与边界

- `Home.tsx` 管理三种视图和播放步骤。`NetworkDesk.tsx` 根据规则引擎的事件绘制路径与设备。静止后停止重复渲染。减少动效或没有 WebGL 时仍可用模型静态图操作。
- `rig.ts` 定义设备几何体与材质。修改后可在 `app` 运行 `npm run bake:desk`，更新 `src/hardware` 下的 16 张本机渲染图。学生实验和复盘复用这些图，摄像头循环无需逐帧生成模型。
- 高清演示录自运行中的应用，英文字幕，模拟镜头段显式标注。片头沿用执行书的 College/University 组别，提交前由参赛者核对。尚未向赛事提交任何资料。
- 下一阶段优先用打印的 A4 卡和真实设备做[现场验收](docs/FIELD-TEST.md)，记录反光、遮挡恢复与识别延迟。当前 3D 桌面不具备实拍空间锚定。学生学习成效仍待自愿试用验证。

---

## 历史交接 · 2026-12-31 · v0.7.0

**[公开试玩](https://ki123-gif.github.io/PaperNet/)** · [校园挑战](https://ki123-gif.github.io/PaperNet/PaperNet-Lab.html#campus) · [150 秒演示](https://ki123-gif.github.io/PaperNet/PaperNet-Showcase.mp4) · [展示封面](docs/PaperNet-Cover.png) · [验收结果](docs/TEST-REPORT.md)

## 现场演示建议

1. 在首页点 B。B 收到了，C 却仍然能收到。重置后点 A，观察接收方如何从 C 变成 B。切到“查看识别”，遮住 C 再恢复。若没有打印机，可用另一块屏幕打开[全屏纸卡](https://ki123-gif.github.io/PaperNet/#cards)。
2. 打开校园案例一，在实际移动前预演。先调整服务器 B 会让学生 D 短暂收到广播。先调整 D 则让访客 E 多接收一步。完成两步后验收，在复盘中对比两条路线。请解释为什么最少步数无法判断两条路线的中间影响。
3. 讲清原型范围。模型只讨论单台二层交换机下的广播接收方。能够收到广播不能证明可以读取服务器数据。

## 仍需真实记录

- 用[纸卡验收](https://ki123-gif.github.io/PaperNet/PaperNet-Field.html)测一次实际打印卡。按[现场记录表](docs/FIELD-TEST.md)完成动作、十分钟长测和五轮相机开关。在[现场报告](https://ki123-gif.github.io/PaperNet/PaperNet-Field.html#evidence)分别标注输入来源，打印或保存 PDF。屏幕展示、合成视频与实拍纸卡分开记录。
- 邀请 5–10 名自愿参与的初学者，直接打开[自测](https://ki123-gif.github.io/PaperNet/PaperNet-Lab.html#self-check)，避免提前展示答案。轮换两种题序，经同意每人一份 CSV。用[课堂报告](https://ki123-gif.github.io/PaperNet/PaperNet-Report.html)看前后均正确、仅前测正确、仅后测正确、均错误的人数。记录口头解释，保留失败案例。
- 暂按执行书的 College/University 组制作视频。本人核对实际组别、在读资格、账号、分工、原型和 AI 披露。未代报名、提交 Devpost 或核实工作坊出席。

## 发布范围

GitHub Pages 从独立的 [gh-pages 提交](https://github.com/ki123-gif/PaperNet/commit/b1a0681eb1f9640a4ae8f518015ec61a0bd2c70a) 发布。线上 8 个内容文件与[版本清单](https://ki123-gif.github.io/PaperNet/version.json)已用匿名请求逐字节核对。更新 main 后需单独检查站点版本。离线包 `work/PaperNet-Review-0.7.0.zip`、参赛草稿 `release/SUBMISSION-DRAFT.md`、答辩练习 `work/PaperNet-Interview-0.7.md` 和原始试用数据均不随站点公开。

---

## 历史交接 · 2026-12-26 · v0.6.0 冲奖开发

**本地入口**　[双语首页](release/index.html) · [学生实验](release/PaperNet-Lab.html) · [150 秒演示](release/PaperNet-Showcase.mp4) · [英文字幕](release/PaperNet-Showcase.en.srt) · [直接自测](release/PaperNet-Self-Check.html) · [课堂报告](release/PaperNet-Report.html) · [纸卡验收](release/PaperNet-Field.html)

**开发范围**　沿用开发执行书 M0–M7 基线。M8–M15 是本轮冲奖路线的编号。原始记录保留在下方。

| 阶段 | 状态与证据 |
| --- | --- |
| M8 参赛核对 | 本地草稿补充组别、账号、工作坊、原创与 AI 披露检查。按执行书使用 College/University。实际组别、报名、Discord 和出席记录待本人确认，未代填。 |
| M9 实物 | 软件验收已复测。实体纸卡、教室光照、相机指示灯、发热和手机触屏待现场。 |
| M10 教学验证 | 浏览器和命令行共用 CSV 核验与配对统计。报告可打印。只有模拟答卷，尚无学生试用结果。 |
| M11 校园网络 | 三个案例，支持切换广播源、提示、撤销与回放。全部 243 种分配已对照独立答案。 |
| M12 试玩 | 双语入口与白名单本机预览可用。未部署公网。 |
| M13 演示 | 0.6.0 英文字幕版，片头声明组别。自动操作录制，无旁白，模拟视频显式标注，真实素材待实测。 |
| M14 材料 | README、验收记录、AI 记录、私有草稿与本机压缩包已更新。v0.6.0 的源代码、离线页面、视频和字幕纳入仓库，原始试用数据、参赛草稿和评审压缩包留在本机。 |
| M15 验收 | 已检查本机解压与子目录试玩。尚未部署公开试玩网站、提交 Devpost 或取得回执。 |

**下一次现场操作**　A4 原尺寸[打印纸卡](release/PaperNet-Cards.pdf)，按[记录表](docs/FIELD-TEST.md)完成五次开关、30 秒静置、十次跨区、三次遮挡和十分钟长测。招募 5–10 名自愿参与的初学者，使用直接自测入口，两种题序交替。经同意后在私有目录保留每人一份 CSV，观察者单独统计两次独立解释人数。

**技术复核**　五个端口各有三种选择，共 3⁵ = 243 种配置。教师与服务器、两台学生机、访客形成三个互相隔离的组。三个 VLAN 编号可以对调，共 3! = 6 种合法终态。把每个状态与这六种终态逐个比较，取不同端口数的最小值，可独立检查校园关卡的最短步数。安全迁移另有限制，中间不能相遇，不能沿用这个距离公式。

[测试报告](docs/TEST-REPORT.md) · [AI 使用记录](docs/AI-USAGE.md)。本地私有文件为 `release/SUBMISSION-DRAFT.md` 与 `work/PaperNet-Review-0.6.0.zip`。生成站点时只使用评审包内的 PaperNet 子目录。学生本人核对、已用时间及剩余预算未知。

---

## 历史交接 · 2026-12-25 · M6 稳定性验证与 M7 本地评审包

**当前阶段**　已按要求上传[纸卡动作验收工具 6f55a62](https://github.com/ki123-gif/PaperNet/commit/6f55a62bdba36e8fd0ae96fe95a00d6c1fae5407)，远端 main 已核对。匿名下载的验收文件与该次发布的原件一致。本次更新包含十分钟长测、五次相机开关检查和评审包生成脚本。生成的压缩包与原始测试记录保留在本地。学生版保持 v0.5.0。未公开新网站或提交比赛。

**运行入口**　直接打开[新版纸卡验收](release/PaperNet-Field.html)。若本地文件不能调用摄像头，在 `app` 下执行 `npm run dev` 并访问本机网址下的 `field.html`。在开启相机前选择“纸卡动作”“10 分钟长测”或“相机开关 5 次”。[现场记录表](docs/FIELD-TEST.md) 含三项测试及课堂试用方法。

**交付**　`app/src/field.ts`、`FieldLab.tsx`、`CameraCycles.tsx` 和样式新增每分钟记录、异常中止和视频轨道检查。报告在本机手动导出。更新本地英文参赛草稿，保留原 0.4.0 演示版本说明。`app/tools/prepare-review.mjs` 按清单生成静态文件和校验值。在 `app` 运行 `npm run review:local` 可重建。已验证的本地压缩包位于 `work/PaperNet-Review-0.5.0.zip`。其中不含开发草稿、代码、答卷或验收数据。

**验证**　24 项单测、Chromium 和 Firefox 各 6 项验收页测试通过。另在 Chromium 跑了 600.01 秒合成视频，6,901 次有效检测均检齐三卡，移动计数为 0。独立安装后重建与解压复核通过。详见[测试报告](docs/TEST-REPORT.md)和[AI 使用记录](docs/AI-USAGE.md)。学生复核、本人用时和剩余预算未知。

**复核示例**　播放器变空时，原来的视频轨道可能还在运行。本工具在点击关闭前保留轨道引用，关闭后同时检查轨道已结束和播放器已断开。五次都满足才能显示完成。摄像头指示灯和设备发热需要现场观察。

**下一步**　在真实设备上打印并摆好三张卡，先做五次开关，观察每次释放情况。随后做纸卡动作和十分钟长测。真实手机、教室光线与学生试用尚待验证，合成结果不能替代这些记录。

---

## 历史交接 · 2026-12-25 · M6 现场试用准备

**当前阶段**　v0.5.0 学生版已推送至 [GitHub main](https://github.com/ki123-gif/PaperNet/commit/5ccb2dfd175715c245978d73b704fb62c2fe8ce5)，已比对远端提交。纸卡验收工具和空白记录表单独提供，未包含真实测试数据。学生版离线文件未改变。未部署网站或提交比赛。

**入口**　打开[纸卡验收页](release/PaperNet-Field.html)，右上角打印纸卡。也可在 `app` 中执行 `npm run dev`，在本机网址后加 `field.html`。用于学生试用的[自测入口](release/PaperNet-Self-Check.html)与[普通实验](release/PaperNet-Lab.html)仍各自独立。

**完成与验证**　`app/src/field.ts`、`FieldLab.tsx` 与样式文件复用原有识别和判题代码，独立引导静置、跨区和遮挡，支持导出本地 JSON。更新构建配置并增加协议单测和合成视频测试。21/21 单测通过，独立验收页 Chromium 和 Firefox 各 3/3 通过。独立构建验证学生版未变。见[测试报告](docs/TEST-REPORT.md)和[AI 使用记录](docs/AI-USAGE.md)。学生复核、本人用时与剩余预算均未知。

**复核示例**　静置时 0 步有两种可能。纸卡确实没有移动，或者相机没有看清纸卡。请同时看静置时的检测次数与三卡齐全次数。报告会标出缺卡情况，不能只凭步数判断识别稳定。

**下一步**　按 [现场记录表](docs/FIELD-TEST.md) 打印 A4 纸卡，实测后将导出文件与真实环境记录一起单独保管。真实手机试用、十分钟运行、反复开关相机、志愿同学的前后测都尚待验证。

---

## 历史交接 · 2026-12-25 · v0.5.0

**当前阶段**　M6 的学习自测与本地统计已可运行。前后测、练习和导出通过软件回归。学生试用、真实触屏与实体纸卡仍待验证。本版包含可离线运行的自测入口和统计工具。尚未部署网站或提交比赛。

**运行入口**　双击 [学习自测](release/PaperNet-Self-Check.html)，同一文件夹需要保留 [离线实验](release/PaperNet-Lab.html)。从源码运行时进入 `app`，首次执行 `npm ci`，再执行 `npm run dev`，在新标签页打开本机网址并在末尾加 `#self-check`。普通实验里也有“自测”按钮。当前 [演示视频](release/PaperNet-Walkthrough.mp4) 仍展示 v0.4.0。

**本轮改动**

- `app/src/study.ts`、`SelfCheck.tsx`、`study.css` 和 `main.tsx` 增加中英双语自测。两种题序，14 道练习，练习即时反馈，前后测到最后才揭晓。进入自测会停止相机，返回后保留原实验进度。
- `app/tools/study-report.mjs` 可核验导出的配对记录，统计两项全对的记录数、用时中位数、提示使用和困惑点。配置与命令见 [现场记录表](docs/FIELD-TEST.md)。应用只保存语言偏好，作答在内存中，需自行选择导出。
- `app/tests`、`app/e2e` 增加判题、计时、导出、汇总、退出和相机释放检查。单元测试 16/16，Chromium 和 Firefox 各 19/19。清洁构建与离线版哈希一致。见 [测试报告](docs/TEST-REPORT.md) 和 [AI 使用记录](docs/AI-USAGE.md)。学生本人复核、实际工时和剩余预算未知。

**开发者复核示例**　先自己用 I → II 走一轮。第一题选 C 收到，再选把 B 调到 VLAN 10。最后会显示这题只对了 1 项。接收方按初始分组判断。移动后虽然 A 和 B 能互通，但 C 也在同组，违反隔离条件。统计只把两个判断都对的记录计为整题正确。请在其他参与者前测前隐藏本页。

**下一步**　把两个 HTML 一起复制到准备试用的设备，在真实触屏上用反向题序走完一次并核对导出内容。通过后按现场记录表组织自愿试用。实体纸卡测试可独立进行，合成输入与实拍结果分开记录。

---

## 历史交接 · 2026-12-24 · v0.4.0

**当前阶段**　M4 的软件检查和 M5 的步骤对比已完成本轮验证。M6 已完成清洁构建与桌面浏览器回归。v0.4.0 包含源码、离线版、150 秒虚拟演示和英文字幕。实体纸卡、实际触屏和课堂试用仍待验证。

**运行入口**　双击 [离线实验](release/PaperNet-Lab.html)，或在 `app` 目录执行 `npm run dev` 打开终端给出的本机网址。首次从源码安装先执行 `npm ci`。可查看 [150 秒英文字幕演示](release/PaperNet-Walkthrough.mp4) 和 [独立字幕](release/PaperNet-Walkthrough.en.srt)。

**复核示例**　第一题预测只有 C 收到。开始调整后把 B 移到左边，验证三台同组失败。撤销，再把 A 移到右边，验证后点“回看步骤”。从步骤 0 播到 1，A 的广播接收者从 C 变成 B。A–B 互通、A–C 隔离，B–C 一直隔离。撤销过的移动不参与步数和回放。

**改动与证据**

- `app/src/engine.ts`、`main.tsx`、`review.tsx`、`board.tsx` 和样式文件支持三关逐步回看，按相邻配置直接比较端口关系，回放不能改题或重新计分。
- `app/src/vision.ts`、`tracking.ts`、`camera.tsx`、`meter.tsx` 增加重复编号、暗光、大小提示，0.65 秒丢卡轮廓与现场读数。轮廓只用于显示。
- `app/tests`、`app/e2e` 和 Playwright 配置增加回放与识别回归，另有 `npm run test:soak` 可单独执行约 10 分钟的合成视频检查。单测 10 项，Chromium、Firefox 各 15 项通过。长测使用本轮相机功能构建，最终版另做了双浏览器回归和独立重建。见 [测试报告](docs/TEST-REPORT.md)。
- `release` 内保留原短片，新增 v0.4.0 的无声虚拟实操录屏与英文字幕。AI 协助范围和学生复核项目见 [记录](docs/AI-USAGE.md)。个人工时、剩余预算和学生本人复核情况未知。

**下一步**　用 A4 按 100% 打印 [三张纸卡](release/PaperNet-Cards.pdf)。按 [现场记录表](docs/FIELD-TEST.md) 对齐后进入调整，展开“相机读数”，先记下 30 秒静置的实际结果，再做 10 次跨区与 3 次遮挡。真实设备结果和合成数据分开记录。网站部署和参赛提交前仍需本人确认。

---

## 历史交接 · 2026-12-24 · v0.3.0

**当前阶段**　实体模式的软件回归已完成。纸卡、真实摄像头和课堂体验仍待实测。首关及进阶关卡的规则未变。

**运行入口**　双击 [离线实验](release/PaperNet-Lab.html) 可直接体验虚拟关卡。相机测试建议在 app 目录运行 `npm run dev` 并打开终端显示的本机网址。右上角可切换中英文。实验桌右下角的四角图标能展开整个实验，再点一次或按 Esc 退出。

**本轮更新**

- `app/src/fullscreen.ts`、`main.tsx`、`style.css` 支持浏览器全屏和页内放大，保留题目、当前答案和相机控制，调整窄屏和横屏布局。
- `app/src/camera.tsx` 根据新视频帧更新识别。暂停超过 450 毫秒时锁定验证，恢复后先对齐最后确认的分组。获得轨道后 6 秒仍未开始播放会释放相机。断开后在虚拟桌面保留进度。区分权限、无设备、设备占用、播放超时和断开提示。
- `app/e2e/lab.spec.ts` 现在直接使用项目字典生成模拟视频。Chromium 和 Firefox 各 12 项通过，另有 6 项单元测试及合成明暗对照通过。清洁安装的打包文件与原目录构建一致。详见 [测试报告](docs/TEST-REPORT.md)。

**下一步**　打印 [A4 纸卡](release/PaperNet-Cards.pdf)，按 [现场记录表](docs/FIELD-TEST.md) 单独记录真实设备表现，尤其是静置、过线、遮挡、变换方向和 10 分钟持续运行。iOS Safari、实体触屏与学生试用尚未验证。旧版演示视频仍展示 v0.2.0 的虚拟首关。见 [AI 使用记录](docs/AI-USAGE.md)，学生复核和实际工时未知。

---

## 历史交接 · 2026-12-23 · v0.2.0

**当前状态**　虚拟首关已验收。M2、M3 及五端口、三 VLAN 扩展已通过自动化测试。M4 的物理纸卡效果待真机。视觉与浏览器回归已在 Chromium 进行，教学试用和对外发布尚未完成。

## 从哪里开始

- 双击 `release/PaperNet-Lab.html`。右上角可切换中文。开发时进入 `app`，执行 `npm ci` 和 `npm run dev`。英文说明和实际运行截图见 [README](README.md)。
- 复现第一题。预测仅 C 收到广播。观察 B 被过滤、C 收到。进入调整，把 B 移到左边并验证，三台同组会失败。撤销后把 A 移到右边，应该显示最优解。重置也可重新走完整流程。
- [25.56 秒虚拟操作录屏](release/PaperNet-Demo.mp4)由自动化浏览器完成。画面里使用撤销。独立的浏览器测试覆盖了重置。
- [打印纸卡](release/PaperNet-Cards.pdf)与程序使用同一份编码。真实打印、真实摄像头和同学反馈均未验收。

## 本轮改动

| 位置 | 改动与原因 |
| --- | --- |
| baseline/PaperNet-M0 | 保留原始交接包全部文件，便于复核。根目录另保留原执行书。 |
| app/src/engine.ts | 状态机、全关系判题、转发事件、固定种子的题库和最短路径搜索。用数组支持三个 VLAN，三卡的 0/1 编号仍与 M0 对应。 |
| app/src/board.tsx、main.tsx、style.css | 双语实验桌、可访问输入、连续动画、解释、提示、撤销、重开与窄屏布局。 |
| app/src/camera.tsx、vision.ts、tracking.ts | 用局部均值替代默认的全局阈值，保留全局算法作对照。加入相机授权、对齐、丢卡锁定、越线确认、动态画幅与打印。 |
| app/src/models.ts | Three.js 生成一次设备图像，后续复用。无 WebGL 时使用 CSS 设备。 |
| app/tests、app/e2e | 独立期望值、照明合成、真实浏览器操作、仿真视频流和离线降级测试。 |
| app/tools、release、docs | 依赖声明、离线成品、可打印材料、录屏、复核记录和参赛草稿。 |

**可以复述的技术点**　同一个 VLAN 里的广播可以到达组内其他端口。要求 AB 互通且 C 隔离时，必须同时验证 AB 连通、AC 隔离、BC 隔离。只看 AB 会把三台同组判成正确。三卡题都只需一步，五端口题需要两步。安全迁移题禁止 A、B 在任一中间状态同组，必须先腾出一个端口，所以要借助第三个 VLAN。

## 下一步

1. 按 [现场记录表](docs/FIELD-TEST.md) 做第一轮实拍。先测 30 秒静置，再做 10 次跨区与 3 次遮挡。实测前只把相机列为实验功能。
2. 可并行在本人设备上复核移动端、不同浏览器和禁用相机的体验。尚未通过 iOS Safari、Firefox、实体触屏或持续 10 分钟运行的验收。当前不提供单独全屏控件、真实设备控制、跨网段路由或成绩上传。
3. 学生复核代码与 [AI 使用记录](docs/AI-USAGE.md)，安排自愿试用，核对最新比赛规则。未获授权不对外发布或提交。本地演示只有约 26 秒，正式讲解视频待录制。

[测试报告](docs/TEST-REPORT.md)包含指令、结果和证据路径。AI 已参与原型及本轮实现，学生本人复核进度未知。实际个人工时与剩余预算未知。
