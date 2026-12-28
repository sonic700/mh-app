---
name: mh-wilds-idle-app
description: >-
  Monster Hunter Wilds idle RPG Android App (Xiaomi 14 400x890 portrait baseline) with datamined
  5-slot armor/skills/set bonuses, 7 weapon mechanics, Low/High/Tempered difficulty, fixed-state
  Wilds Support NPCs, zero-Gradle local APK build (`build-apk.ps1`), and PMEXAxisClicker-style
  multi-mirror GitHub OTA auto-update (`app/version.json` + `AppUpdater.java`).
---

# 荒野狩猎终端（MH Wilds Idle）开发、出包与 OTA 自动更新规范

## 一、核心技术栈与小米 14 基准
- **前端挂机引擎**：React 19 + TypeScript + Vite + Tailwind CSS v4，100% 本地纯单机模拟 + `localStorage` 持久化 + 最高 12h 离线收益补算。
- **小米 14 基准**：6.36" AMOLED / 1200×2670 / 20:9（逻辑视口 `400×890`，锁定竖屏 `portrait`，暗黑 `#0D0E11` 顶底栏）。
- **视觉资产**：`public/assets/hunters/*.jpg`（全部 **30 套**《荒野》本体防具复刻全身立绘，覆盖希望套 + 全部 29 只本体大型怪，零缺图回退）、`public/assets/npcs/*.jpg`（5 位《荒野》固定态支援猎人立绘）、`public/assets/monsters/sheet1~8.jpg`（全部 29 只本体大型怪官方图腾徽章风 2×2 图集 + 艾露猫 + 鹭鹰龙 + 龙都遗迹徽章）。

## 二、核心玩法与解包数据体系
- **5 大生态地图 & 29 只本体全图鉴怪物**：天堑沙原、绯红森林、涌油谷、冰雾断崖 + 第五地图「龙都遗迹（守卫之村·锡尔德 / 极端天气：龙之目醒）」，完整收录桃毛兽王/毒怪鸟/大怪鸟/雌火龙/影蜘蛛/雄火龙/铠龙/雪狮子王以及全部护龙（护辟兽/护火龙/护凶爪龙/护雷颚龙/护锁刃龙）、暗器蛸与终局霸主白炽龙。
- **半个月（约 14 天）长线挂机通关数值曲线（`v1.7.0`）**：
  - HR 升级经验曲线重标为 `1200 * hr^2.55`（第 1~4 天下位开荒冲 HR4 解锁上位，第 5~10 天上位采集灵鹤石/坚龙骨/上位狩猎证S换装上位 α 防具，第 11~15 天历战重铠玉+5 & 3 级珠毕业击破历战白炽龙）；
  - 下调初始希望套防御（每件 6 防，总防 ~58 < R1 建议防 82）与初始武器攻击（88 Raw），抬升下位/上位/历战怪物血量（`1.75× / 3.10× / 5.40×`）与低阶伤害（`ATTACK_SCALE.low = 1.48`），收紧艾露猫免费奶量与 NPC 前期代打输出，确保从缠蛙起就有真实掉血与喝药压力；
  - 同步提高装备锻造素材量、铠玉/矿石强化消耗与宝珠掉率梯度（下位 8% / 上位 18% / 历战 38%）。
- **战斗舞台 14 类武器专属战斗立绘 + 工坊 30 套防具全身立绘与独立武器展示格（`v1.8.0`）**：`public/assets/weapons/*.jpg` 收录全 14 类武器专属战斗姿态立绘（真持大剑/太刀/单手剑盾/双剑/大锤/狩猎笛/长枪/铳枪/斩斧/盾斧/操虫棍+猎虫/轻弩/重弩/弓，零 P 图违和感），战斗舞台自动随武器类别切换；工坊与试衣间保持干净的 30 套防具全身立绘并在下方设独立武器展示卡片。
- **正统《荒野》下位通关解锁上位体系 & 全 30 系列双阶位排序（840 武器 / 300 防具 / 20 护石）**：全部 30 系列均严格按 `unlockHr → 防御/面板` 从低到高顺序排列，均具备【下位】与【上位 α】双阶位；必须推进下位主线并击败下位最终 BOSS「白炽龙」才解锁上位任务与全 30 套上位 α 装备（解锁后工坊自动默认切至上位），击败上位「锁刃龙」或「白炽龙」后解锁历战个体。
- **14 类武器专属高光演出与视觉识别（`WeaponVfx.tsx`）**：为全部 14 类武器定制了独立动作编排（居合残影疾驰 / 真蓄重劈 / 飞天螺旋跃空 / 鬼人旋转连斩 / 大锤跃砸 / 长枪音爆突刺 / 远程后坐力）、实时挂机光环（太刀白黄红刃光晕、操虫棍红白橙三灯环绕球、盾斧红盾与5格能量瓶、双剑蓝鬼人电光、狩猎笛战歌音符、重弩龙热光晕）、专属必杀特写条（Cut-In）与全屏/命中 SVG 特效（太刀五段登龙兜割、大剑真蓄地裂、盾斧超解五道瓶爆光柱、弓贯通龙之箭光束、重弩机关龙弹加特林、铳枪龙击炮、狩猎笛全屏响玉声波等）。
- **14 类武器专属机制 & 下位/上位双阶位装备体系（574 把武器 / 205 件防具 / 20 护石）**：全 30 系列中 11 套前期系列同时具备「下位」与「上位 α / ·上位」双阶位版本，19 套中后期系列（HR4+）为原生上位 α 装备，严格区分《荒野》解包素材体系：下位产出大地结晶/燕雀石/龙骨【小】与下位基础鳞皮，上位/历战产出灵鹤石（Carbalite Ore）/灵光矿石（Fucium Ore）/璀璨水晶（Novacrystal）/尖龙骨/坚龙骨/上位狩猎证S及全 29 只怪上位专属上鳞·上皮·坚壳（`*_hr`），杜绝下位刷上位装。
- **纯挂机三幕剧高潮战斗与凯旋结算（零即时手操 QTE）**：开战生态咆哮（第一幕）→ 60%血以下根据防具阶位与战术自动触发并结算荒野「⚡自动角力相杀压制」（胜出震飞倒地 3.8s + 震屏爆发，防低越阶则硬拼吃伤）→ ≤20% 血量亮经典 **💀 濒死骷髅头**（巢穴死斗攻速+12%），按玩家预设的「濒死策略」自动收尾（`⚔ 自动讨伐剥取` 自动释放绝命全力一击并全额剥取 / `🕸 自动设陷捕获` 濒死 1.2s 自动设麻痹陷阱+麻醉玉活捉并追加稀有报酬）→ **QUEST CLEAR / CAPTURED** 高光战绩横幅。
- **阶位伤害压制 & 防越阶成长曲线**：按星级与难度计算「建议防御阈值（`recommendedDefense`）」，下位高星/上位/历战攻击倍率全面抬升且越阶防御不足时最高承受 1.95× 越阶重创，原野怪物卡片与战斗 HUD 同步显示「⚠ 越阶预警（建议防御 ≥XXX）」引导锻造强化过渡防具。
- **配装列表（8槽位）& 一键智能推荐配装**：工坊顶部内置「⚔ 针对目标最优」「🛡 防猫车高防」「⛏ 采集专精」一键智能换装（严格从已拥有装备自动组合最优武器/防具/护石），支持保存/覆盖/删除最多 8 套自定义配装方案（随存档持久化），并内置 4 套《荒野》经典毕业流派推荐（黑蚀满暴 / 锁刃再生 / 狱焰碰瓷 / 白炽超恢复）一键穿戴已锻造部件。
- **物理/部位肉质、多部位破坏 & 通关难度**：各怪物具备头部/破坏部位/躯干/腿部/尾部独立斩·打·弹肉质表（≥45触发弱特）；独立追踪「破头」「部位破坏（肉质软化物理+15%、怪攻-8%）」「斩击断尾（怪攻-12%）」；属性高抗仅减伤（0.45× 起）不再 0 伤害卡死；下位（HR1，血量×1.45）/ 上位（HR4，血量×2.55）/ 历战（HR7，血量×4.35，高攻+蓄力致命大招+3猫任务失败）。
- **5 部位防具（30 套共 150 件）+ 铠玉强化（+0~+5）+ 装饰品嵌石（1/2/3级孔 + 20种原版技能珠）+ 20 护石 + 29 套系列技能**：全 30 套防具单件五属性耐性（火/水/雷/冰/龙）对齐 `mhwilds.kiranico.com` 解包值，支持铠玉/上铠玉/重铠玉强化防御与工坊「装饰品炼金」制珠/嵌石。

- **完整数值、公式与解包来源备份**：详见 [docs/DESIGN_AND_DATA_REFERENCE.md](../../../docs/DESIGN_AND_DATA_REFERENCE.md)（包含全部 14 只怪物肉质表、7 武器机制、伤害/防御/离线公式与美术资产索引）。
- **自定义猎人名片与第 1 阶段救难信号烟火（SOS Flare）**：支持顶栏/行囊修改猎人名与艾露猫名；战斗中一键放烟火（或历战/猫车/残血自动放烟火）秒召内置 6 位传说猛男或云端 `app/sos_hunters.json` 好友名片助战 28s 并撒广域生命粉尘。

## 三、本地 3 秒签名出 APK 与宝大师同款 OTA 自动更新闭环
- **免 Gradle 本地出包**：复用本机便携工具链 `h:\git\pmex-public-axes\pmex-clicker\tools\toolchain.json`（JDK 17 + Android SDK 34 `aapt2`/`d8`/`zipalign`/`apksigner` + 固定 `debug.keystore` 保证覆盖安装不丢存档）。
- **原生壳架构 (`android-shell/`)**：
  - `MainActivity.java`：内置 `https://appassets.mhwilds.local/` 虚拟域名本地离线加载 `assets/web/`，确保 `localStorage` 跨 OTA 升级永久保留、零服务器依赖；注入 `window.MhNativeUpdater` JS 桥。
  - `AppUpdater.java` + `AppUpdateHelper.java` + `ApkFileProvider.java`（完全对齐宝大师 `PMEXAxisClicker` 架构）：
    - 启动 2.5s 后静默检查 `app/version.json`，支持多源容灾（`GitHub Raw` → `jsDelivr CDN` → `GitHub Pages`；配 Token 时优先 `GitHub API`）；
    - 下载 `app/MHWildsIdle-latest.apk` 并严格校验 `SHA-256`，随后经 `ApkFileProvider`（`com.mhwilds.idle.apkprovider`）调起小米系统安装器原地覆盖升级。
- **标准发版流程**：
  1. 递增 `android-shell/app/src/main/AndroidManifest.xml` 中的 `android:versionCode` 与 `android:versionName`（同步 `src/engine/updater.ts` 的 `WEB_VERSION_CODE`/`WEB_VERSION_NAME`）；
  2. 运行 `npm test` 确认全部单测通过；
  3. 运行 `.\build-apk.ps1 -Changelog "vX.Y.Z: 本次更新说明"`：自动编译 Vite 前端 → 打包签名 `dist-apk/MHWildsIdle-vX.Y.Z.apk` → 同步生成带版本号的 `app/MHWildsIdle-vX.Y.Z.apk`（彻底规避 jsDelivr `@main` 同名旧缓存与 SHA-256 冲突）、`app/MHWildsIdle-latest.apk` 与 `app/version.json`（**硬红线**：APK 必须控制在 **19 MB 以内**，否则 `jsDelivr CDN` 会因 20 MB 单文件上限返回 `HTTP 403`；新增美术图须先压缩至 512~768px JPG Q84）；
  4. 推送至 GitHub（默认 `sonic700/mh-app`），并请求 `https://purge.jsdelivr.net/gh/sonic700/mh-app@main/app/version.json` 刷新清单缓存；手机连 USB 时也可加 `-InstallAdb` 直接覆盖安装！
