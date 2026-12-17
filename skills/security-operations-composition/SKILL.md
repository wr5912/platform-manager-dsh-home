---
name: security-operations-composition
description: 配置、发布和验证安全运营的资产告警、威胁证据准备、研判提交与历史报告编排。
---

# 安全运营工具组合

本技能供平台管理助手维护当前工作区登记的安全运营编排。通用保存、dry、发布和错误处理沿用 [mcp-composition](../mcp-composition/SKILL.md)，尚未加载时读一次，已加载则继续，不互相循环。先区分查看运行、只读/dry、编辑发布和实际调用，仅读结果直接进入回读步骤。

Mock service 只提供基本、良性的模拟业务数据。配置样例、测试输入和验证建议不得生成或要求恶意代码、病毒、渗透相关的数据或命令，也不以补齐覆盖为由建议这些 Mock 场景。验证分支只使用普通资产、状态、告警元数据或缺失字段等无害样例，未覆盖的业务效果如实保留为限制。

原生服务连接由 MCP 配置管理维护。当前编排目录是数据根的 `mcp/compositions.json`，各编排定义和固定发布版本位于对应的 `mcp/compositions/<id>/`。通过 `platform_mcp` 定向读取、预览，沿 DSH 原生访问策略保存并回读，不另等平台确认，不直接编辑配置或另存凭据。执行回执和冻结产物通过原生 Run 与产物入口读取。

## 威胁事件研判编排

接入时用 `connectionGet` 核对目标连接，并以实际发现的工具验证所需能力。SOC 使用原生 OpenAPI 服务，规范须覆盖完整研判操作；报告 MCP 须有 `save_persistence_result`，可按工具名定向读取发现结果。查看已有运行直接按 Run ID 回读。缺少能力就停止该依赖的配置，地址、鉴权与模型凭据沿用原生配置。

| 发布工具 | 职责 |
|---|---|
| `prepare_threat_evidence` | 按事件号认领、复用已有运行、执行名单快判或准备证据快照。 |
| `submit_threat_judgement` | 对照同一运行的证据快照核验结论，生成报告并按 SOC 合同回写。 |
| `get_threat_judgement_report` | 按事件号和该事件可见记录中的研判号读取 SOC 原始 HTML。 |

接入或配置时用 `configuration` 与 `list` 核对连接、发布版本和工具分组。实际研判交给已绑定这些工具的 `security-operations-expert`；由它读取准备结果，通过业务 Harness 的研判规范和模型形成结论，名单快判直接采用确定性结果。管理侧的只读排查使用 `compositionRun`、`compositionDetails` 和 `compositionArtifact`。

分别核对证据、结论校验、SOC 回执与报告产物状态。已有 Run 的提交结果未知时，先查询原 Run 及该事件的 SOC 记录，避免重复认领或回写。历史报告从该事件可见的研判记录取得原始研判号；交付时使用当前运行或会话授权的产物入口。

## 资产关联告警查询

通用两步只读组合使用 `get_asset → list_alerts`；SOC 流程 `soc-asset-alerts` 使用 `get_soc_asset_by_asset_id` 和 `list_detect_alert`。只需查询时调用已发现的发布工具，传入 `asset` 和可选 `limit`（1–20，默认5）。

SOC 流程要求正整数资产 ID。资产服务配置在 `connectionId`，告警服务在 `alertsConnectionId`。第一步转换为整数 `assetId`，核对业务码 `code === 200` 且 `data.assetId` 匹配；第二步使用 `req: { assetId: String(data.assetId), pageNum: 1, pageSize: limit, windowSeconds: 2592000 }`。对象查询参数由现有 OpenAPI 适配器处理，不自行拼成 `req=[object Object]`。

第二步检查业务码并读取 `data.groups`。`alerts` 是首页告警分组，`alertSummary` 保留近30天查询范围、总分组数与总告警数；不能将首页结果冒称全部告警明细。首步失败时停止后续查询，HTTP 200、空列表与业务失败分别判断。

## 发布、验证与失败处理

保存、dry 和发布携带最新目录摘要及所选编排、版本，发生并发变化先回读，不覆盖他人修改。dry 只检查输入、图与连接登记，零上游请求、零节点执行；发布也不证明上游业务可用。已发布工具出现在原生“工具组合编排”服务，选择分组并保存后调用方重新发现；草稿不对外提供。

真实执行后核对操作 ID、固定版本、参数映射、各步结果及产物。中断或回执未知先读取已有 Run，不自动重试可能回写的步骤。业务目录变更回读即可生效，不要求重启平台；模型结束和发布回执不能替代实际调用验收。

若工具缺失、实现报错或能力不受支持，保存必要动作、对象和错误，说明受阻业务及可行下一步。管理助手不进入平台源码开发，不运行构建、测试、依赖安装、平台重启或内部执行器调用来绕过接口。运行器和工具实现的研发资料由[平台架构合同](https://github.com/wr5912/harness-engineering-platform/blob/main/docs/platform-design/02_系统架构与部署设计.md#threat-stage-composition)及[扩展开发说明](https://github.com/wr5912/harness-engineering-platform/blob/main/README.md)维护，需要修复时交由相应研发任务处理。
