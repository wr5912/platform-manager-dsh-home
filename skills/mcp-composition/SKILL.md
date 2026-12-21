---
name: mcp-composition
description: 开发和优化 MCP 工具组合编排，维护原生流程资产，通过平台管理连接、草稿与固定发布版本，分层验证执行效果并核对真实运行结果。
---

# MCP 工具组合

先按[固定流程的分工与组合必要性](references/development.md#先判断是否需要组合)划分 Skill、原始工具与组合，不把固定接口衔接留在模型循环，也不照搬旧包拆分。使用 `platform_mcp`。按用户授权选择开发、查看运行、dry 检查、编辑、发布或实际调用。业务操作与成功码以已启用扩展的真实描述为准。

## 开发方法

开发、优化流程或排查执行与画布问题时，按需读取[组合编排开发方法](references/development.md)，沿需求、原生资产、静态检查、官方运行时和实际使用验证推进。工作流登记、执行器和装载缺口交平台研发处理。

修改 LFX 源码时，从选中的当前草稿发起管理任务。用 `development/prepare` 取得任务内可编辑的文件与固定依赖，用原生文件工具修改。若要暂停，先用 `development/checkpoint` 将未验源码和所选 `test_*.py` 保存到当前会话。回到同一任务时再用 `development/prepare`，按 `restored_files` 核对从存档恢复的文件。遇到基线变更，先读取当前草稿与已有编辑，按同一编排核对差异后再准备。

把 `test_*.py` 放在同一任务暂存，在 `development/verify` 的 `test_files` 中指定文件名，隔离运行标准库 `unittest` 并生成已保存的候选及摘要。向用户交付候选和测试结果，由发起人在助手面板点「确认写回草稿」。按下表单独办理 dry、发布及实际调用。当前发布可准备源码供审阅。

设计用户流程时，按[用例场景覆盖检查](../evaluation-review/SKILL.md#先审整套再写单条)核对从咨询、发现对象到后续任务的衔接，复用当前真实查询、分析与原结果；输入完整时直接走必要步骤。方案引用 Agent 的 evaluation.md 中的 Case，不复制用例；能力缺口不虚构接口，不用本地业务台账或额外确认层代替上游合同。

连接、服务授权和分组发布凭据共同由数据根 `mcp/manager.json` 维护。草稿与发布快照由数据根 `mcp/compositions.json` 登记，各组合定义位于 `mcp/compositions/<id>/composition.json`。页面与本技能使用同一配置读取和保存服务。修改前读取 `configuration` 回执中的 `revision`，保存冲突时重新读取并核对差异，保留并行修改。

分组 Token 由平台自动生成，保存分组即可取得连接，不让用户为普通分组创建额外密钥。上游凭据按服务真实要求配置；可选凭据留空不是连接缺陷，只有服务明确要求授权且缺少必要凭据时才提示补充。已保存的分组 ID 固定。需要换 ID 时，单独调用 `saveConfiguration {revision, ops:[{op:"deleteGroup",path:["groups",groupId]}]}`，再按新 ID 创建，更新调用方的 MCP 链接。

## 选择操作

| 当前目标 | 先读取 | 下一步及完成条件 |
|---|---|---|
| 查看状态或版本 | `compositionGet {compositionId}` 或 `{toolName}` | 直接使用目标状态、发布版本和 revision；仅在盘点时按所需分区调用 `list` |
| 查看编排代码 | 当前发布或已保存草稿 | `compositionSource` 读取所选流程、节点组件及业务依赖。用发布 ID 核对当前发布 |
| 查看已有运行 | `compositionRun {run_id}` | 必要时 `compositionArtifact {run_id,artifactId}`；报告实际阶段、业务校验、保存状态，不重新发现连接 |
| 仅做 dry | `compositionGet` 的 revision 和 ID | `dryRunComposition {revision,compositionId,version,input}`；version 取 draft 或 published，检查不产生上游请求 |
| 编辑组合 | 已有草稿用 `compositionDefinition` 取配置和 revision。修改当前发布前，核对已发布父编排和在途调用，按任务授权用 `withdrawComposition` 下架并转为草稿。新建用 `compositionRevision` | 用 `saveCompositionDraft` 保存当前草稿，按回执 ID 回读修改的字段，再 dry |
| 发布 | 所选草稿、当前 revision 与 dry 结果 | `publishComposition` 使用同一选择且 version 为 draft。发布完成后回读当前版本 |
| 实际调用 | 已发布工具与实际输入 | `callPublishedComposition {toolName,input}` 执行当前发布。执行后按 Run ID 回读步骤与业务结果 |
| 未发布草稿的智能体验收 | 实际联调实例、当前 revision 与草稿 dry 结果 | `bindCompositionDrafts {revision,instanceName,compositionIds}` 登记当前草稿摘要和实例来源。该实例通过专用分组发现并调用当前草稿。源码、连接或实例来源变化后重新绑定。空数组解除绑定 |

draft 从 `compositionDefinition` 回执的 `config` 取扁平字段，再修改所需部分。查看流程结构用 `compositionGraph`。发现对象先按 ID 前缀或分区缩小范围，查齐本次所需对象即可停止翻页。参数以当前动作的 `describe` 合同为准。

## 连接与依赖

- 已知服务用 `connectionGet {serverId}` 核对登记。需真实发现时用 `test {serverId,toolName}` 取得目标工具合同；只有盘点才省略工具名。改配置用 `configuration {serverId}` 或 `{groupId}`，用回执中的实际索引与 revision。需要从配置选择 ID 时，按 `section=servers/groups` 分页。
- Harness 保存服务 ID、分组和工具选择。托管实例动态使用平台当前 URL、端口、前缀和凭据；宿主回环服务通过平台 MCP 出口可达，不写死 IP、不手工改托管实例配置。托管 OpenAPI 资源通过服务 ID 和资源路径选择，读取已发现的分组资源时解析当前目录。独立实例沿同一 DSH 原生 MCP 机制装配目标环境本地参数，工具发现、调用、资源和重连均以实际回执验证。
- `server not found` 先核对 serverId。`specLoaded:false`、`toolCallSucceeded:false` 只说明尚未观测到成功，不直接证明服务不可用。HTTP、资源发现和业务调用分别判断。
- 父组合固定子组合的当前发布 ID。更新已被引用的子组合时，在候选数据根按子到父顺序准备所有受影响组合，并按一份目录修订激活。
- 已发布工具出现在派生的“工具组合编排”服务，调用方保存分组后重新发现；草稿不对外暴露。本平台 v2 分组的公开工具保留原工具名；连接使用完整稳定分组 ID，由 DSH 添加一次命名空间，不在公开工具名或选择列表预加 `mcp__`。实际调用名称从发现结果取得，不自行拼接或重复加命名空间。直连或 v1 按各自实际合同核对。界面统一在“全部编排”展示状态，不另找样例按钮。

## 修改与验收方法

修改流程或性能时，按[画布合同](references/development.md#画布与执行一致)和[执行质量要求](references/development.md#衔接代码的执行质量)核对，保留同输入的实际结果和计时。

## 失败与结果

revision 冲突按目标重新读取并核对差异，合并后再提交。执行摘要冲突先核对失败阶段及固定研究来源，按[组合执行合同](https://github.com/wr5912/harness-engineering-platform/blob/main/docs/platform-design/02_系统架构与部署设计.md)处理；不把平台或连接更新当作重新发布业务组合的理由，也不擅自更换固定研究来源。dry 失败只修检查参数或说明缺口，不改为实际执行或写入来排障。实际业务成功以独立的调用回执为准。

排查业务输入前读取该实例来源的当前设定与对应 Case，不能把已约定的默认值判为缺参。外部 MCP 发现或调用失败只说明对应依赖的缺口，继续办理其他可用能力；保留服务、动作及错误，不把外部故障归为智能体整体无法启动。

依赖失败先查当次 Run 和受影响编排。回执保留连接、操作、阶段、状态和脱敏上游原因。涉及共享入口时，按[依赖失败与共享入口回归](references/development.md#依赖失败与共享入口回归)确定完整验证范围。

实际执行中断或回执未知时查已有 Run/操作 ID，不重发可能产生副作用的步骤；已完成阶段读取原结果，不重复采样。completed 不代表业务校验或外部保存通过。远端保存回执不证明本机有副本，也不证明下载已核实；只给真实返回的入口，不搜索文件系统替代产物。

安全运营编排的连接、取证、研判提交与历史报告规则见 `security-operations-composition`，按需读取一次。未发现对应发布工具时核对编排目录和分组。

工具实现缺陷保留动作、对象和错误，交给平台研发；不进入程序根构建、重启或直接执行内部实现。普通编排不改变业务 Agent Harness；模型结束也不代替调用验收。
