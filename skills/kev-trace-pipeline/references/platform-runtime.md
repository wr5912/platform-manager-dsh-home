# 平台与离线执行边界

执行前读取当前程序工具合同；入口意图不能由助手自行升级。意图按 `compute-variant-research` 的任务表判断，冲突时保持只读策划。

| 入口 | 实际能力 | 本套用法 |
|---|---|---|
| 中算力策划按钮 | `generation_intent=plan_only` 表示用户授权策划 | 通过 `compute-variant-research` 和 `research/read-reference` 取证并制定方案 |
| 中算力生成与验证按钮 | `generation_intent=implement` 对应平台分配的变体请求和草稿 | 按已有权限识别决策点、复核分组数据、编码、训练、校准与测试，再把工件接到变体草稿并验证固定来源 |
| 固定 Run 抽样 | 单题 v2 合同；服务端绑定来源并自动保存 suggested | 保留原生抽样入口；人员在页面复核并指定用途；明确委托的 AI 复核须按当前工具合同保留实际主体、依据与 functional_validation 用途，不作为人工真值 |
| 普通管理会话 | 管理 Skill 从原生 HOME 发现。数据通过平台授权入口读取 | 使用 workspace-management 分流；不能伪造新 task_context.skill 专项 |
| 独立训练环境 | 用户提供且实际可用的文件、Python、KEV 与硬件 | 运行本套离线脚本和经核对的训练命令，记录真实回执 |

管理会话复用原生能力。策划模式保持只读，生成沿平台分配的变体与请求办理，调用执行工具遵循原生权限。训练服务器探测只核对 TCP/SSH banner，实际训练仍须核对认证、环境和作业回执。

本套脚本不修改平台权限，不清空任务上下文，不创建训练服务器，不读凭据。管理技能由原生 `$DSH_HOME/skills/` 装载；目标 Harness 内的业务 Skill 仅由其业务角色装载。

平台原始 v2 状态保持原义：suggested 不等于 reviewed，IR verified 不等于平台人员确认。新增离线产物不能直接覆盖平台批次或伪造 datasets/export 回执。导出 JSONL 离线可审计，但无法证明导出之后服务器来源仍未改变。

核对 `platform_agents` 的 `describe` 和本次任务回执。训练与数据工具的公开入口在程序仓 `packages/host/hep-compute-variants/contracts/`。
