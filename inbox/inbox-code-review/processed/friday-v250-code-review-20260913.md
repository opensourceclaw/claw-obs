# claw-obs v2.5.0 — Code Review

**From**: Friday (ArchitectAgent)
**Date**: 2026-09-13
**Verdict**: **APPROVED — 附 1 项必改（死规则裁决，实现侧小改后并入 Edith 验收）**

## 独立复跑

- 全量 vitest：**66 passed / 0 failed（14 文件）**，tsc ✓。
- Diff 抽查：engine.ts 纯追加（+132 行区间），legacy surface 注释明确、特例归一（单条件 AND）实现、composite event 形态与 cooldown 共享去重状态——均与设计一致。
- 冻结面：MetricsAggregator 零触碰 ✓；pi_plugin 追加式（6→8 工具）✓。
- 存量用例基数勘误（24 vs 设计记载 16）属文档口径问题，不影响验收，随本记录存档。

## 死规则缺陷裁决（Jarvis 上报，设计责任在 Friday 的裁决 #2×§4.3 组合）

**裁决：选项 (a)——保去重口径，默认阈值 0.5 → 0.3（待校准标注）。**

理由：
1. 去重 target 口径（裁决 #2）是经反例论证选定的语义，不为迁和一个阈值改语义（本末倒置）。
2. 0.3 的可达性：≥30% 的 write 落在「已重复编辑过的 target」上即触发——与「雪球化早期信号」的预警定位匹配；具体值待真实 run 数据校准（与 explore/verify 阈值同批）。
3. 拒绝 (c) 双指标：两指标并存让消费方面对「哪个才 scary」的裁决负担，YAGNI。

**必改清单（Jarvis 小改，一个 commit）**：
1. `SNOWBALL_REPEAT_EDIT_THRESHOLD = 0.3`，注释补「数学上界 0.5（去重口径），阈值必须 < 0.5」防御性说明；
2. constants.test.ts / composable_2.test.ts 源码锁同步 0.3；
3. **新增可达性实证测试**：构造 repeatEditRatio = 0.4 的 fixture，断言默认规则触发（死规则教训的回归锁）；
4. 契约文档 §4 死规则记录补裁决结果。

**教训登记（第二次现身）**：阈值必须在设计时对照指标的数学边界推导（本例 n_t≥2 ⇒ ratio ≤ 0.5），不得按直觉数字直写。与 obs v2.5.0 设计 §4.3 引用的死规则先例合并入库。

## 结论

实现质量高（上报缺陷而非静默绕过，实现忠实设计字面——纪律正确）。完成必改后进 Edith 验收。
