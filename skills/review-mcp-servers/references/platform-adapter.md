# 平台取证与 OpenAPI 来源

审查当前工作区的实际对象。已知连接用 `platform_mcp` 的 `connectionGet {serverId}`，需要配置时用 `configuration {serverId}`。盘点连接用 `list {section:"connections"}` 按需分页。保留目标 ID 与 revision；凭据状态以公开回执为准，不另存可编辑的连接或工具目录。

## 按来源取证

| 来源 | 读取路径与归因 |
|---|---|
| 原生 MCP 连接 | `test {serverId}` 取工具定义，按需 `resources {serverId}`、`resourceTemplates {serverId}`。描述和 schema 来自实际上游发现结果；原生 MCP 服务也可能在内部转换 OpenAPI，不能仅凭传输方式排除这种来源。 |
| 连接直接配置 `specUrl` | 对照配置指向的 OpenAPI 原文、平台转换目录及目标 DSH 的实际发现结果。使用已可用的原生只读能力读取公开规范；受保护且公开接口未提供原文时，说明缺少该版本规范，不能读取凭据或改配置绕过。 |
| 上游服务管理的 OpenAPI 来源 | 只有目标确实提供来源管理接口时，使用 `sources/list {serverId}`；以真实 `sourceId` 读取 `sources/components {serverId,sourceId}`，必要时读取 `sources/logs`。不要把这些接口当成所有 MCP 服务都有的标准协议；组件结果也不必等于原始规范。 |
| 平台分组 | 用 `configuration {groupId}` 读取成员及所选工具、资源和模板，再与目标 DSH 实际发现对照。平台 v2 公开原始工具名或转换后的 `operationId`；DSH 以完整分组 ID 添加一次命名空间。来源身份以配置及返回元数据为准。 |
| 已发布编排 | `compositionGet {toolName}` 确认发布版本，按需用 `compositionSource` 核对该版本源码。描述以编排自己的定义为准。 |

动作参数先用 `platform_mcp` 的 `describe` 读取；工具实际调用形式为 `action` 加 `input`。`test` 只证明发现结果，不证明业务调用成功。接口没有提供的协议版本、分页、Prompt 或原始报文标为未知或待补证，不虚构管理动作。已有足够证据时不重复发现全部连接。

## OpenAPI 描述如何影响模型

对照原始规范、转换目录、实际分组和模型可见的定义。需要源码核验时由程序维护者查 `packages/host/hep-mcp/src/` 的 `openapi-manager.ts`、`openapi-client.ts` 与 `openapi-connection.ts`。

- 选一个同时有 `summary` 和 `description` 的操作，检查最终名称、前提条件、副作用与结果解释是否完整。
- 对照 `operationId`、HTTP 方法与路径，检查名称清洗及分组后的冲突。核对路径、查询参数和请求体的类型、枚举、必选项、默认值与错误传播。
- 对照工具、资源和模板三个目录。只读提示不足以证明无副作用，调用须有实际授权。区分上游原文、适配器补充和角色指导。

追溯每项缺失最早出现的位置，用同一来源和目标角色复测。
