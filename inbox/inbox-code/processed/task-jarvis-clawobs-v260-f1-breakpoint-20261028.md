# 微单:claw-obs stall.ts 畸形窗口断点语义(Edith F1,收口前修复)

**Project**: claw-obs
**From**: Friday → **Executor**: Jarvis ｜ **Date**: 2026-10-28
**验收回执**: `inbox/inbox-internal-verify/回执-edith-clawobs-v260-20261028.md` F1(P2)

## 缺陷

`normalizeWindows()` 静默删除畸形窗口(缺 id / end<start / 非对象),使判据 2(`no-new-files-token-burn`)把"一窗数据不可信"误判为"连续无进展"——与"宁漏不误报"契约相反。Edith 已给出稳定复现探针(`/tmp/obs_probe2.ts`:w1 有新文件 + BAD(end<start) + w2-w4 无新文件 → 误报 w4)。

## 修法(采用方案 1:断点语义)

`normalizeWindows` 保留畸形窗口的**无效标记**(如 `{invalid:true}` 占位或返回 invalid 索引列表);`noProgressEvidence` 遇断点即判连续性不成立(宁漏不误报)。判据 1/3 既有"缺失即禁用"行为不变。

## 验收

- Edith 探针 B 场景:修复后从"报 w4"变为"不报"
- 既有三态判例回归不变;新增负控用例(含畸形窗口的序列 → 判据 2 不报)入 stall.test.ts
- 全量 0 failed;tsc 双配置 clean
- 回执:改前/改后行为对照 + 新增用例清单,投 `inbox/inbox-results/`
