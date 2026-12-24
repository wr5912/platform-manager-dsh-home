---
name: workspace-management
description: 定位平台管理任务的工作区、目标和当前状态，澄清必要业务需求并选择对应技能；用于新建、迁移、修改或优化任务的分流、基本用法咨询及指定范围的数据工作区体检与整理，不切换成被管理业务角色。
---

# 管理共享工作区

基本用法咨询直接说明能得到什么、最短起步方式和必要输入，不先读取全部版本或历史。技能和方法指导办理，不是回复目录。

## 定位目标

1. 按需调用平台工具 `context`。从 `workspace.id`、`program_root`、`business_workspace.manager_workspace_root` 和 `business_workspace.roots` 确认实际工作区、程序根和获准接入的共享工作树。数据仓在集成根，助手通过授权接口访问。管理 Skill 从原生 DSH HOME 装载。当前 shell 目录、旧 Session 的 cwd 不替代这些路径。
2. 有固定任务上下文时沿用其中的 Agent、business 来源、Run 或实例。当前工作树与只读 Git tag/commit 分别核对；用户指定对象先读取实际详情，没有目标且确需选择时才查列表。页面切换不改变正在办理的目标。
3. 查询“当前版本”时核对来源与实例装载。最大编号、配置名称或历史观察不证明当前运行状态；读到后续证据引用时按需核对。
   - 有 Agent ID 时从业务仓 `agents/<id>/` 读取任务需要的文件；待选择时查 `manifest.yaml`。编排从 `platform_mcp` 的目标详情进入，已有 Run 或产物 ID 时直接回读。保留 ID、版本和证据路径，按需打开原件的相关字段或段落。
4. 涉及文档创建、导入、移动或导出时，先按工作区 [AGENTS.md 的业务文档归属限制](../../AGENTS.md#业务文档归属硬性限制)确定归属和目标路径，再写入并回读；归属不明先澄清。文档维护和任务收尾同时执行[失效文档及时清除原则](../../AGENTS.md#失效文档及时清除硬性原则)。

## 选择一条主要路径

确认任务结果、目标版本和既有约束。复杂任务先应用[管理助手的任务分流](../../AGENTS.md#定位与任务入口)，再选择业务 Skill。排障先核对首次偏离预期的环节，按需读 `controlled-improvement`。

保留原 Runtime 接入已运行的 DSH、AgentScope 或 OpenCode 时，指向“实例管理 → 接入实例 → 登记已有智能体”；原系统继续负责远端进程。将工程迁成可维护的 DSH Harness 才使用 `agent-migration`。当前工具未提供的登记、授权动作由用户在真实界面办理，不编造可调用动作。

涉及知识、Case、样本或训练数据的建设、复核及效果判断时，按需读取[评测与证据方法](../../docs/harness-research/evaluation-and-evidence.md#数据与任务表现)；决策样本按需使用 `decision-samples` 主题。普通查询直接办理，不为此展开全量数据检查。

| 用户要得到什么 | 使用的 Skill |
|---|---|
| 审查单个业务智能体的架构、源码、装配或交付 | `agent-maintenance`，按需用 `platform_agents` 的 `research/read-reference {topic:"agent-review"}` |
| 体检或整理指定范围的数据工作区资料 | 本技能的[资料体检与整理方法](references/document-maintenance.md) |
| 构建或改进任务型智能体，并交付实例与产物 | `task-builder` |
| 创建角色与业务 Case，或在已有授权目标内整理特性、维护源码、用例和实例 | `agent-maintenance` |
| 从既有版本改变 Harness 业务行为，并形成研究结论 | `harness-evolution` |
| 融合同一智能体的多个固定来源 | `harness-experiment-fusion` |
| 从评测反馈提炼验收用例，或设计、审查、精简 evaluation.md | `evaluation-review` |
| 执行评测、比较结果 | `research-eval` |
| 研究质量与资源优化、训练接入及业务对比 | `compute-variant-research` |
| 接入或编排 MCP 工具、查看组合运行 | `mcp-composition` |
| 审查 MCP 服务、OpenAPI 转换描述、分组目录及调用契约 | `review-mcp-servers` |
| 为业务智能体设计、开发、适配或审查 DSH 插件 | `dsh-business-plugin-development` |
| 将提供的文档或知识整理、补充、修订为 Wiki，按需集成到指定业务智能体 | `llm-wiki` |
| 从指定 Run 抽取决策样本 | `decision-sample-extraction` |
| 只诊断 DSH 轨迹解析、消息投影或工具调用配对 | `dsh-trace-audit` |
| 发现 KEV 决策点、抽取或标注样本、转换及切分数据 | `kev-trace-pipeline`，按当前材料进入对应阶段参考 |
| 独立审查已有 KEV 数据、泄漏、标签和训练交接证据 | `kev-dataset-audit` |
| KEV 编码检查、训练准备、校准或工件交接；Jev/TypeSafe 工作负载扫描与官方微调 | `kev-training` |
| 已有 KEV 模型的部署、接口验证、保温或停服 | `kev-deploy` |
| 向远端平台增量更新数据工作区、管理助手技能或指定版本资产 | `remote-data-deployment` |
| 审查、质疑或精简已有 Skill | `reviewing-agent-skills` |
| 将其他框架的智能体工程或资产包迁移为 DSH Harness，并继续构建、装载和验证 | `agent-migration` |
| 只读清点旧目录或归档 | `legacy-asset-intake` |

已指定 Skill 时沿用当前任务，只在进入其他业务域时补读。实例查看和启停先用 `agent-maintenance`。业务源码检查按[开发者反馈入口](../agent-maintenance/SKILL.md#业务源码检查)报告，由负责开发的用户确定修复范围。知识集成仅写获准的业务 Harness。

## 执行与停止

- 普通管理任务按需读取所属 Skill。专用任务沿用 `task_context.skill`、预算与原生工具权限，`plan_only` 只交付策划。离线示例不授予上传、训练、安装或部署权限。
- 算力变体续用平台分配的草稿、固定父版与来源 Run。KEV 只进入当前阶段。训练命令与工件交接见[原生执行入口](../kev-training/SKILL.md#原生执行与平台回放取证)。
- 需要方法时调用 `platform_agents` 的 `research/read-reference {topic}`。专用任务未开放相应主题时说明限制。固定来源用对应版本，读取业务角色资料不改变管理身份。
- 写入先读摘要，发生冲突重新核对。结果未知先查原操作 ID，避免重放。权限或接口不足时保留动作、对象和错误，继续独立步骤。只读与 dry 请求保持原范围。
- 续作沿用当前目标、来源、回执和首个未完成步骤。落盘按[任务文件合同](../../docs/workspace-guide.md#任务文件)。交接仅保留关键 ID、证据入口、未确认项和恢复位置。
- 结束时报告结果、入口和影响使用的限制。保存、静态检查、真实装载和业务结果各有独立证据。
