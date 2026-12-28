# 工程架构与维护指南

## 从哪里开始修改

| 需求 | 入口 | 约束 |
| --- | --- | --- |
| 调整采集、追踪、休整、天气、事件、烟火或离线时间 | `src/config/gameplay.ts` | 常量后缀标明毫秒或秒；UI 展示时才转换单位 |
| 调整药品补给、调合、烟火兑换价格 | `src/config/economy.ts` | 手动操作、自动补给和行囊使用相同规则 |
| 新增装备、素材、怪物或地图 | `src/data/` | 以稳定 ID 关联，不用展示名作为存档键；装备统一从 `equipment.ts` 读取 |
| 变更锻造、换装、派遣 | `src/engine/actions.ts` | 在动作入口校验资源和条件，不依赖按钮是否禁用 |
| 调整属性或战斗结算 | `src/engine/stats.ts`、`src/engine/simulation.ts` | 区分属性计算和时序推进；改变触发顺序前补固定输入用例 |
| 调整页面和运行周期 | `src/components/`、`src/App.tsx` | UI 负责展示、定时与事件绑定；不要在页面重写结算公式 |
| 增加持久化字段 | `src/types/game.ts`、`src/engine/save/` | 同步维护初始值、迁移规则和往返测试 |

## 状态流转

`App.tsx` 持有 `GameState`。用户操作由 `actions.ts` 处理，在线推进调用 `stepGameState`。长时间挂起、恢复可见和冷启动均通过 `computeOfflineProgress` 估算收益；不要把估算模型当作在线逐次攻击的回放。除非有明确的平衡性需求，保留手动与自动使用恢复药的不同回复比例。

`src/config` 不引用引擎或 UI。模拟代码通过参数接收状态、时间差和随机函数，不直接访问浏览器存储。原生更新逻辑与战斗无关，入口在 `src/engine/updater.ts`。

## 存档兼容

1. `storage.ts` 保留现有公共接口，处理浏览器存储、存档码编解码及冷启动离线结算。当前写入 v2，缺少 v2 时读取 v1。
2. `save/initialState.ts` 为每次恢复生成独立默认值；`save/migrations.ts` 合并无版本旧码、v1 和 v2 的已知字段；`save/validation.ts` 检查装备槽位、ID 引用和嵌套数据。
3. 恢复时不续接旧战斗。冷启动重置救难冷却并按上次时间补算，手动导入保留冷却并刷新时间戳，不补发奖励。导入失败返回 `null`，不直接写浏览器存储。
4. 新增字段要显式加入迁移流程。重命名或移除装备 ID 时先建立旧 ID 映射，再校验拥有列表、穿戴槽位与强化等级。不要仅修改版本号；跨版本还需维护旧键读取和清除顺序。

## 回归验证

| 命令 | 用途 |
| --- | --- |
| `npm test -- src/tests/dataIntegrity.test.ts` | 生成装备的唯一性、素材配方、地图和掉落引用 |
| `npm test -- src/tests/combatRegression.test.ts` | 固定输入下的首猎时序、力尽、补给和奖励 |
| `npm test -- src/tests/offline.test.ts` | 离线起算边界、封顶、采集与历战奖励 |
| `npm test -- src/tests/storage.test.ts` | 旧存档、导入导出、装备和同行进度 |
| `npm test` | 包括 `src/engine` 在内的全部测试 |
| `npm run lint`、`npm run build` | 静态检查、TypeScript 检查与 Web 生产构建 |

`src/tests/helpers.ts` 提供固定时钟起点、随机值和步进函数。测试里的已知数值是独立的行为基准，不从生产配置反推期望值。刻意调平衡时，先说明预期变化，再更新对应断言。
