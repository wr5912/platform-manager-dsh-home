---
name: compute-variant-research
description: 在相同业务任务下研究 Harness 的质量与资源变化，复用真实 Run、当前业务资产和已有 KEV 数据、训练与部署方法验证优化。
---

# Harness 资源优化研究

沿用明确的业务智能体、来源、Run 和用户授权。`plan_only` 只读取证和策划。已授权的生成任务从当前首个未完成阶段继续，保存并复用原请求编号。需要判断方法时读取 `research/read-reference {topic:"compute-variants"}`。

## 1. 定位事实与比较范围

用 `business/detail`、`cases/read` 和代表 Run 的 `runs/show`、`runs/report` 核对实际业务输出、模型、工具与结果，必要时读 `runs/trace` 或具体证据。生成以同一智能体的固定父版及代表 Run 为输入，两者的实际来源须一致。单纯询问已有变体时，通过 `compute-variants/list` 和 `compute-variants/resolve` 读取真实编号、路径和来源。

先判断重复查询、长上下文、子任务、模型或外部等待的实际成本；调用次数多不证明浪费。没有 Run 可给补采计划，不能伪造优化诊断。资源总量应包含可见子 Session、重试和外部调用，未采集值保持未知；Token 不等于硬件算力或费用。

记录本次假设、必须保持的能力、真实 Case、两侧来源、独立运行次数和允许的质量/资源变化。默认保留业务模型与推理档位，只有用户明确选择才改变；管理助手模型不代替业务模型。

## 2. 修改与装载

变体独立存放在 business-agents 的 `agents/<agent_id>/variants/<variant_id>/`。每份变体的 `harness.yaml` 在自身资产根，与原生 `dsh-home/` 并列。父版保持只读，主线和其他变体分别维护。草稿来源是 `business:<agent_id>/variants/<variant_id>`，冻结来源追加 `@<40位Git提交>`，以平台返回的完整值为准。

1. 用户从智能体详情发起生成后，用 `compute-variants/status` 传原 `request_id`，核对 `parent_source_id`、`working_source_id` 和仓库相对 `source_path`。普通对话中尚未分配生成请求时，先定位和策划，再从智能体详情的「请 AI 策划算力变体」发起生成。结果未知先按原请求查状态。
2. 只用回执中的 `working_source_id` 作资产选择器。按 `harness-evolution` 使用 `edit/read`、`edit/preview`、`edit/apply`，传变体内相对路径及原文件摘要。移动用 `edits[].move_to`，删除用 `content:null`。将变体需要的运行输入补齐到自身资产根。运行状态、模型权重、训练材料和日志沿现有存储，监督答案不进入业务可读上下文。
3. 按实际需要调用 `assets/dependencies/prepare`、`assets/build-preview` 和 `assets/build`，使用同一份草稿来源。通过 `compute-variants/resolve` 传 `source_id` 回读当前 `asset_sha256`，然后用 `compute-variants/finalize` 传原 `request_id` 和 `expected_candidate_sha256`。平台核验固定父版、原生资产、依赖和目标范围后提交并自动登记。回读登记中的固定来源、目录、父版及状态，后续操作使用该固定来源。构建失败、冲突或回执未知时保留草稿，先查状态再继续。

确定步骤与参数绑定优先交代码，模型只承担必要语义判断。保留纠错、关键复核和异常。插件开发按 `dsh-business-plugin-development` 使用公开 SDK 和实际工具合同。按本次授权安排实例、评测及交付，核对实际制品、Preset、插件和 MCP，再通过 `platform_instances` 验证目标实例与新 Session 的实际装载。

低算力代码工作流绑定目标 Preset，新增工具沿现有角色策略登记。工作流提供本地标题时，在目标 Profile 停用 `session-title-llm`，保留原生 `session-title` 服务。用新会话核对工作流装载和实际工具回执。需要跨轮复用时，读取同一会话中同一工作流上次执行的成功回执。

纯代码 Web 变体的 `model_bindings.main` 使用 `harness-code-only/workflow-v1`，`reasoningEffort` 为 `off`。在角色工具矩阵的 `runtime_capabilities.local_model_routes` 登记同一 provider 和 model。独立交付使用单一主路由，无额外角色投影。

## 3. 按需处理 KEV 数据、训练与服务

只在任务需要且已授权时进入：
1. `decision-sample-extraction` 和 `kev-trace-pipeline` 基于真实 Run 识别决策前材料，抽取、标注、复核与转换；历史动作不是正确标签，不伪造人工复核。用户委托 AI 复核保留真实 Session、模型与 functional_validation 用途。
2. `kev-dataset-audit` 核对来源与标签，关联样本不跨 train/development/calibration/test；平台数据通过 `datasets/*` 当前工具读取和导出，离线数据保留实际来源。
3. `kev-training` 固定实际 checkpoint、输入构造器、代码与数据，核对执行环境与授权后 prepare、编码检查和执行真实命令卡。保留作业身份、日志、退出状态、模型工件与可恢复依赖；成功回执匹配则复用，不重复训练。
4. 开发集用于迭代，校准集用于拟合。固定模型、阈值、构造器和判据后执行独立测试。按 `kev-deploy` 核对服务与工具合同，再把实际模型路由接到已分配的变体草稿。
5. 训练脚本请求中沿用的 parent_experiment_id 填写实际父版来源身份，parent_ref 填已核对的父版 Git 提交。训练材料、模型工件和恢复依赖保留实际文件与摘要。变体登记沿第 2 节，训练工件各自保留实际回执。

数据、编码、训练、服务与业务效果分别取证；缺少实际执行能力只暂停依赖该能力的阶段，不把计划或离线准确率当作业务等效。

## 4. 执行比较与结论

通过 `eval/preview`、`eval/start` 或 `eval/batch-start` 执行两侧独立 Run，分别使用固定来源。双方保持任务、Case 和外部条件一致，记录算力策略约定的模型差异。使用新请求 ID 开始新一轮，恢复同一请求时先按原 ID 查询状态。

concurrency 与 parallel_cases 只用于明确独立的任务；共享资源写入、到期和未知副作用保持必要顺序。Run 内屏障不隔离其他 Run，不能以并行加速为由漏掉计划 Case。

用 `runs/compare {left,right}` 核对真实来源可比性、质量、资源与限制。关键任务退步、双方失败、重复不足、环境变化或成本未知不能宣布等效；保留失败和反例，不修改预期让结果通过。结论限定本次任务与证据，不自动发布、切换其他实例或推送 Git。

核对零模型执行时，从业务会话的原生轨迹确认实际调用和 Token。独立评审与诊断的模型用量仍计入评测总量，按角色记录。
