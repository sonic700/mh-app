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
- **视觉资产**：`public/assets/hunters/*.jpg`（6 套猎人全身立绘）、`public/assets/npcs/*.jpg`（5 位《荒野》固定态支援猎人立绘）、`public/assets/monsters/sheet1~4.jpg`（14 只怪物官方图腾徽章风 2×2 图集 + 艾露猫 + 鹭鹰龙）。

## 二、核心玩法与解包数据体系
- **7 类武器专属机制 & 流派**：大剑（相杀斩+真蓄）、太刀（红刃练气+居合见切）、单手剑（精准防反+斩打双修）、双剑（鬼人化+蓝鬼人回避，耗耐精神抖擞减半）、大锤（浑身蓄力+KO 气绝）、重弩（龙热机关龙弹+自动护盾，100% 吃满精神抖擞）、操虫棍（红白橙三灯+2.4×飞天螺旋斩+跃空闪避）。
- **物理/属性肉质 & 通关难度**：斩击可断尾、打击累积 KO、弹药远程减伤 18%；下位（HR1）/ 上位（HR4，半血愤怒触发挑战者）/ 历战（HR7，高攻+蓄力致命大招+3猫任务失败）。
- **5 部位防具（头/胸/腕/腰/腿）+ 护石 + 系列技能**：黑蚀龙之力（狂龙克服+无我满会心流）、狱焰蛸之叛逆（怨恨红血+逆袭碰瓷流）、锁刃龙之饥饿（加速再生吸血+锁刃刺击固伤流）、煌雷龙之力（属性会心流）、辟兽之力。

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
  3. 运行 `.\build-apk.ps1 -Changelog "vX.Y.Z: 本次更新说明"`：自动编译 Vite 前端 → 打包签名 `dist-apk/MHWildsIdle-vX.Y.Z.apk` → 同步生成 `app/MHWildsIdle-latest.apk` 与 `app/version.json`；
  4. 将 `app/MHWildsIdle-latest.apk` 与 `app/version.json` 推送至配置的 GitHub 仓库（默认 `sonic700/mh-app`，也可在 App 内「行囊 → 更新/存档」自由改源或填私有库 Token），手机端打开即可自动弹窗一键更新！
