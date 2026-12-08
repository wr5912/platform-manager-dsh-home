---
name: research-eval
description: 为业务 Harness 设计有区分力的比较，通过真实评测与冻结 Run 核对效果、回归、资源和限制。
---

# Harness 研究评估

评估回答当前假设。设计比较前按[研究评估合同](references/experiment-contract.md)固定条件与判定口径。需要业务用例或证据口径时读取 `research/read-reference {topic:"evaluation-and-evidence"}`。保持管理身份，不加载目标业务指令为自己的身份。

## 固定输入和真实执行

1. `business/detail {source}` 核对当前 `business:<id>` 或固定 tag/commit；`cases/list`、`cases/read` 的 experiment_id 使用同一业务选择器。业务 Case 在业务仓 `agents/<id>/evaluation.md` 单处维护；历史输入用 `cases/from-run` 读取，不能将失败输出改成预期。
2. 按假设选择有区分力的正常、边界及回归项，不默认固定数量。先核对实际附件、候选条件、外部写入授权与恢复、时钟、工具和产物要求。动态事实按同次真实工具结果核对，不固定某次示例值。多轮选择、上传、到期或声音等固定执行器不能覆盖的交互，使用实际原生交互验证并保留证据，缺口保持未知。
3. `eval/preview {source:"business:<id>",cases:["实际ID"],mode:"fast",executor:"api",review:"none"}` 核对展开的 Case、来源、运行方式和环境；固定版本在 source 中携带 tag/commit，当前工作树不必填 source_ref。沿预览的 run_id 和相同参数调用 `eval/start`，依据真实回执继续；批量比较可用 `eval/batch-start`。
4. 断线、刷新或启动回执丢失后，用预览取得的原 `run_id` 调用 `eval/status {run_id}`。若已创建，返回同一 Run 的编号和评测记录入口。查询失败或准备中时保留原编号供回查。已明确未创建或预留失效时，才可按任务范围重新预览启动。取消使用同一 `run_id` 调用 `eval/cancel`，查到终态后再报告取消结果。
5. 修改共享口径时按 `evaluation-review` 与 `agent-maintenance` 的用例入口办理；比较中保持资产、Case、模型和外部条件一致。dirty 只说明当前工作树状态，不阻止运行；实际输入和资产以 Run 冻结记录为准。

## 读证据与判断

先用 `runs/show {run_id}` 看冻结范围和判定计数，只有首批索引不足时才把 `next_case_cursor` 作为 `case_cursor` 续页。已知用例直接用 `runs/show {run_id,case_id}` 核对冻结口径与原证据。整轮复盘时按需读 `runs/report`；需要轨迹时用 `runs/trace` 分段读，其他文件按确切路径取。先看未选、未执行、失败和不可判定范围，再看通过项。completed 不是所有 Case passed；自动评审与归因只是证据之一，检查直接支持、反例、替代解释和下一次可证伪检查。

有真实基线时用 `runs/compare {left,right}` 检查共同 Case、冻结来源、模型、模式与外部条件。条件不同只支持描述性观察，不将差值归因为 Harness；缺少费用、资源或轨迹保持未知。条数减少不能换算耗时收益，核心集重选后不能直接比较总体通过率。

将实际 Run、观察、反例和限制返回原任务。用户授权保存结论时，把目标业务与来源及这些证据交给 [harness-evolution 的保存入口](../harness-evolution/SKILL.md#保存观察与结论)，沿其回读与恢复约定继续。页面、技术装载、实际工具调用和业务效果分别说明。Mock 明确其模拟边界；review:none 只关闭额外复核，目标业务任务仍可能调用模型。
