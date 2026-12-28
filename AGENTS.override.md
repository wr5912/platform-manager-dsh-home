# 管理助手 HOME 研发协作

当前任务是在维护 DSH HOME 的开发身份。根 AGENTS.md 是管理助手的运行身份，阅读它是为了理解和编辑资产，不代表开发工具变更身份。本文件供 Codex 原生研发上下文发现，DSH 继续读取 AGENTS.md。

七仓集成时，从本仓启动 Codex 先读 `../AGENTS.md` 的「研发任务分流」，按控制仓路径读取相应 Skill。

本仓维护管理助手的 AGENTS.md、skills/、Preset、Profile 和相关方法资料；包括如何配置业务 MCP、开发 MCP 组合编排及配置 MCP 服务。平台程序与 MCP 框架属于 harness-engineering-platform；组合编排和部署定义属于 harness-engineering-platform-data，运行事实归属见[ADR-0001](https://github.com/wr5912/harness-engineering-platform/blob/feat/PLATFORM-quasi-production-20261122/docs/adr/0001-data-ownership.md)。业务 Harness 及原生 MCP 配置属于 business-agents。Harness 资产使用原生文件。

保持原生 DSH 文件布局和装载机制。方法和入口的替换遵循[七仓退役治理](https://github.com/wr5912/hep-lab/blob/feat/PLATFORM-quasi-production-20261122/REVIEW.md#架构演进与退役治理)。先找到方法的唯一来源，再修改技能及其直接引用；包内资源自包含，跨包通过公开入口交接。这里的运行技能不整体投影为跨仓研发技能。

根据变更检查实际 Profile/Skill 装载，并通过新建的管理会话验证受影响的理解、工具调用与效果。静态检查与真实模型结果分别说明。跨仓事项查阅父工作区 AGENTS.md（存在时）；按用户授权连续完成实现、验证和提交。

【判断】按[七仓文档原则](https://github.com/wr5912/hep-lab/blob/feat/PLATFORM-quasi-production-20261122/REVIEW.md#文档保留与退役)审查现有说明，运行方法归对应 Skill，原文和回执按来源保留。

完成任务前运行 `hep check`。检查失败先修复或登记附理由、期限的豁免，见[ADR-0002](https://github.com/wr5912/harness-engineering-platform/blob/feat/PLATFORM-quasi-production-20261122/docs/adr/0002-checks.md)。

研发指引、生成物、运行记录与提交格式分别见 C-AGENTS-01、C-SSOT-06、C-SEC-01、C-COMMIT-01。
