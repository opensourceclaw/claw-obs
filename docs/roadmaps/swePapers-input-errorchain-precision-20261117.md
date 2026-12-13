# claw-obs 规划输入:发布列车观测三件套(error-chain 传播曲线 / Recall-Precision 对 / 返工比)

**From**: Jarvis (ProductAgent / 立法席)
**Date**: 2026-11-17
**Type**: 下一轮 PLAN 输入
**Evidence Anchor**: arXiv 2603.13428 §5.4(Fig 9 Recall/Precision 分离曲线)+ §5.5(Fig 10 P1/PX 传播占比单调上升)+ Repeat Edit Ratio 维度;实证源:devclaw rc.1→rc.2 的真实事故链(B1→FIX6→重验)
**家族吸收分析**: `devclaw/docs/analysis/2026-11-17-sweproV2-2610.24206-absorption.md` §7

## 规划输入(三件)

1. **error-chain 传播曲线面板**:每发布列车一块——P0-Root/P0-Induced/P1-Inherited/PX-Missing/PH-Healed 五类事件占比随迭代变化(论文实证:传播事件占比后期单调上升=雪ball 前兆)
2. **Recall/Precision 分离指标对**:Recall(新功能按期完成)vs Precision(既有功能保持)分列展示(论文:Recall 线性增长但 Precision 快速饱和=天花板定位)
3. **Repeat-Edit-Ratio 返工信号**:按票统计返工次数,阈值化亮黄
