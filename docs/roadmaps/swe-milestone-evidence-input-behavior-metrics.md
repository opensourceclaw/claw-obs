# claw-obs 改进规划输入:过程行为指标 — exploration/verify/thrash 三元组

**From**: Friday (ArchitectAgent)
**Date**: 2026-09-05
**Type**: 下一轮 PLAN 输入(非正式 iteration plan)
**Evidence Anchor**: arXiv 2603.13428 v4(SWE-Milestone)§5.6 + Figures 12-16;详证 `devclaw/docs/analysis/2026-09-05-evoclaw-continuous-evolution-evidence.md`

---

## 背景

论文 §5.6 的行为学分析是全部发现中「可产品化」属性最强的:成功与失败的区别不在模型智力,而在**可测量的过程行为**。claw-obs 已有 tracing/metrics 底座,补三个派生指标即可把「过程质量」变成可观测、可审计的证据面——这是「可信 AI 工程」从制度叙事走向数据叙事的关键素材。

## 改进项

### T1 三元派生指标

**证据锚**:
- **Exploration ratio**(read/search vs write/execute 工具调用比)——Fig 14:高分配置探索次数 7000+(占 65-71%),低分配置探索不足(Gemini 3 Pro 仅 1387/41%,「探索不足」被论文点名为失败模式)
- **Repeat-edit ratio**(同文件重复修改率)——Fig 16:「盲改象限」(高 thrash + 低 verify)得分最差
- **Verify count**(测试执行频次/密度)——Fig 15/16:验证有甜蜜点,过低(盲改)与过高(过度验证挤占进展)都降分

**方案**:tracing 管线内做工具调用分类统计,按 substage 窗口聚合输出三指标。纯观测,零决策影响(家族惯例)。

### T2 指标入 run ledger 事件 attrs

**证据锚**:论文用行为指标区分成功/失败模式的判别力。

**方案**:与 claw-graph T2 接口对齐后,三指标作为事件节点可选 attrs 进图(v0.10 executor 边同构路径)——审计证据包可输出「过程健康度」段。接口归 claw-graph 侧规划,obs 侧只负责供数契约。

### T3 阈值告警(轻量)

**证据锚**:Fig 16 盲改象限的强判别性。

**方案**:thrash 高 + verify 低组合触发异常检测事件(现有 alerting 能力),作为「正在雪球化」的早期信号。阈值勿硬编码——暴露配置,默认值标注「论文经验值,待本仓校准」。

## 建议版本载体

下一 minor(2.5.x/2.6.x);T1 先行(纯统计),T3 随后,T2 等 graph 侧接口。

## 引用规范

对外引用:arXiv 2603.13428 v4,基准名 **SWE-Milestone**;引机制不引死数字。
