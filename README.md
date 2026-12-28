# 荒野狩猎终端 · MH Wilds Idle

一款以 **《怪物猎人：荒野》解包数据与流派体系** 为基准、专为 **小米 14（6.36" / 20:9 / 400×890 竖屏）** 打造的纯单机挂机 RPG Android App（内置多源 OTA 自动更新）。

## 核心特性
- **100% 手机本地独立运行**：无需后端服务器，存档持久化于本地，离开超 30 秒自动补算最高 12 小时离线收益。
- **双模式挂机与动态生态**：天堑沙原 / 绯红森林 / 涌油谷 / 冰雾断崖 4 大原野 × 丰饶期/荒芜期/极端天气轮转；支持区域派遣采集（可设全迎战/避霸主/纯采集）、指定讨伐循环与自动处理随机事件。
- **14 类武器、28 套流派**：希望系列与 14 个怪物系列共 210 把武器，各武器种类有独立战斗机制与实时状态栏。新增装备和数值为本挂机游戏的平衡设计。
- **75 件防具、20 枚护石**：头、胸、腕、腰、腿独立穿脱，14 个怪物系列提供两件、四件奖励。工坊可按系列、部位和持有情况筛选，试穿时对比属性。
- **猎人战术**：狩猎页可按武器类型保存打法。分别设置头、腿、尾、躯干、可破坏部位的攻击权重，选择翻滚、格挡防反和贪刀倾向。可调整八条条件规则的开关及先后次序，例如失衡后集火弱点、蓄力时优先保命。
- **实时换装**：工坊、狩猎、试穿和新版 SOS 名片共用分层 2D 人物，武器种类决定姿势，武器系列和各部位装备独立决定外观。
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

## 开发与验证
模块职责、规则配置、存档兼容和测试入口见 [工程架构](./docs/ARCHITECTURE.md)。修改规则时先运行 `npm test`，提交前再运行 `npm run lint` 和 `npm run build`。Web 构建不需要 Android 工具链。

## 编译签名独立 APK 与 OTA 发布
- **本机快速出包**：`.\build-apk.ps1 -Changelog "v1.0.x: 更新日志"`（同步产出 `dist-apk/MHWildsIdle-vX.Y.Z.apk`、`app/MHWildsIdle-latest.apk` 与 `app/version.json`）
- **云端免装环境出包**：推送至 GitHub 自动触发 `.github/workflows/build-apk.yml` 生成可下载 APK。
- **最新预编译安装包**：可直接下载仓库内 `app/MHWildsIdle-latest.apk` 安装到小米 14。
