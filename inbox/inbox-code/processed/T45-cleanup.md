# T45: obs+sec+eva 收尾清理

**Author**: Friday (ArchitectAgent)
**Date**: 2026-08-21 12:09
**Type**: 清理（P2）
**Priority**: P2

## 现状核实

三个项目当前状态（12:09 实测）：

| 项目 | 版本 | 测试 | 坏测试 | 工具注册 | 插件化 |
|------|:---:|:---:|--------|---------|--------|
| claw-eva | 2.4.0 | 166/166 ✅ | 无（5 个 compliance 已清理） | — | ✅ |
| claw-sec | 2.4.0 | 260/260 ✅ | 无（alerting 已删，compliance src 已补） | 3 个 ✅ | ✅ |
| claw-obs | 2.3.0 | 27/27 ✅ | 无 | — | ✅ openclaw_plugin 存在 |

**8-16 COMPONENT_MATURITY_ANALYSIS 列出的所有问题已经在后续迭代中修复**，只剩一个残留：

## 任务

### T45a：claw-obs 清理旧 plugin 目录

`claw-obs/claw_obs_plugin/` 是旧的非标准插件目录（用 `claw_obs_plugin` 命名而非 `openclaw_plugin`），新标准 `openclaw_plugin/` 已存在且功能正常。删除旧目录：

```bash
rm -rf claw-obs/claw_obs_plugin/
```

### T45b：验证三个项目

- [ ] claw-eva npm test 166/166 ✅
- [ ] claw-sec npm test 260/260 ✅
- [ ] claw-obs npm test 27/27 ✅
- [ ] 三个项目 CI 全绿

## 验收标准

- [ ] claw-obs 无 `claw_obs_plugin/` 残留
- [ ] 三个项目 npm test 全绿
- [ ] 三个项目 CI 全绿

## 约束

- 只删旧目录，不改 src 逻辑
- 遵循三权分立
- commit message: `chore: remove deprecated claw_obs_plugin directory`

## 参考

- COMPONENT_MATURITY_ANALYSIS 评估：`devclaw/docs/architecture/COMPONENT_MATURITY_ANALYSIS.md`
- MEMORY 8-16 记录：obs 插件化未完成、sec 工具未注册、eva/sec 坏测试