# 荒野狩猎终端 · MH Wilds Idle

一款以 **《怪物猎人：荒野》解包数据与流派体系** 为基准、专为 **小米 14（6.36" / 20:9 / 400×890 竖屏）** 打造的纯单机挂机 RPG Android App（内置多源 OTA 自动更新）。

## 核心特性
- **100% 手机本地独立运行**：无需后端服务器，存档持久化于本地，离开超 30 秒自动补算最高 12 小时离线收益。
- **双模式挂机与动态生态**：天堑沙原 / 绯红森林 / 涌油谷 / 冰雾断崖 4 大原野 × 丰饶期/荒芜期/极端天气轮转；支持区域派遣采集（可设全迎战/避霸主/纯采集）、指定讨伐循环与自动处理随机事件。
- **7 大武器专属机制 × 14 套主流攻略流派**：大剑（相杀斩+真蓄）、太刀（红刃+居合）、单手剑（精准防反+斩打双修）、双剑（鬼人+蓝鬼人回避）、大锤（浑身蓄力+KO）、重弩（龙热机关龙弹+护盾）、操虫棍（红白橙三灯+飞天螺旋斩+跃空闪避）。
- **5 部位解包防具 + 护石 + 系列技能**：黑蚀无我满会心流、逆袭怨恨碰瓷流、锁刃刺击加速再生流、属性会心流等真实联动。
- **真实肉质与通关难度**：斩/打/弹物理肉质、属性吸收、断尾/破位/KO 气绝，以及下位 / 上位（发怒）/ 历战（致命蓄力大招 + 3 猫失败）。
- **荒野固定态同行 NPC + 救难信号烟火**：奥莉维亚 / 阿莱萨 / 罗素 / 凯 / 米娜固定荒野装束参战；支持发射救难信号烟火召唤传说猛男或云端好友猛男帮砍 28 秒。
- **内置宝大师同款 OTA 自动更新**：多源容灾拉取 `app/version.json` 与 `app/MHWildsIdle-latest.apk`，SHA-256 校验后原地覆盖安装不丢存档。

## 完整数值与公式备份文档
详见 [docs/DESIGN_AND_DATA_REFERENCE.md](./docs/DESIGN_AND_DATA_REFERENCE.md) 及项目 Skill [.agents/skills/mh-wilds-idle-app/SKILL.md](./.agents/skills/mh-wilds-idle-app/SKILL.md)。

## 快速开始
```bash
npm install
npm test
npm run dev
```

## 编译签名独立 APK 与 OTA 发布
- **本机快速出包**：`.\build-apk.ps1 -Changelog "v1.0.x: 更新日志"`（同步产出 `dist-apk/MHWildsIdle-vX.Y.Z.apk`、`app/MHWildsIdle-latest.apk` 与 `app/version.json`）
- **云端免装环境出包**：推送至 GitHub 自动触发 `.github/workflows/build-apk.yml` 生成可下载 APK。
- **最新预编译安装包**：可直接下载仓库内 `app/MHWildsIdle-latest.apk` 安装到小米 14。
