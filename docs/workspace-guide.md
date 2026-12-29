# 管理助手工作区

## 默认业务工作区

平台将 `manager-workspace/` 绑定为管理助手的唯一原生工作区。先用 `context` 核对工作区 ID 与实际授权根。获准开发者共享 `business-agents/` 和已接入的 `dsh-business-plugins/` 工作树、Git 索引与工作区文件。提交前核对范围和并行修改，仅对本次操作设置发起人的 Git 作者与提交者。预览、终端和助手工具遵循工作区访问范围。

管理会话和附件按归属授权。`superadmin` 对本工作区的跨账号查阅保留审计，写入、导出和账号管理另行授权。普通管理员的管理职责不自动授予跨账号会话读取权限。共享目录不用于保存私有会话副本。

| 对象 | 从哪里核对 |
|---|---|
| 业务资产 | `business-agents/manifest.yaml`、`agents/<id>/harness.yaml`、`evaluation.md` 与 `dsh-home/`。固定 Git 来源只读。 |
| 业务插件 | 从实际装载回执追到发布包、摘要和授权插件仓。平台插件由独立的平台插件仓维护。 |
| 宿主数据 | 集成根下的 `harness-engineering-platform-data/` 维护来源、部署、分组和当前编排。`config/assistant-workspace.json` 定义工作区范围，`config/repositories.json` 登记业务来源。助手仅经平台授权接口读取和变更。 |
| 管理助手 | 集成根下的 `platform-manager-dsh-home/` 提供管理身份、Skill 和 Profile。原生 Session 与 HOME 由 DSH 管理。 |
| 工具与运行记录 | 程序仓提供平台工具和 Runtime 适配器。按域核对 PostgreSQL 接管状态，运行制品按回执定位。 |

## 启动

按[管理助手 HOME](../README.md#使用与核验)准备。从集成根加载 `source ./tools/hep-env.sh --inherit` 后，在程序仓按授权使用 `./packages/tooling/hep-deploy/platform-support/hep platform start`。核对管理 Profile 的有效补丁、Preset、显式 Skill 根和新会话工作目录。业务插件在选定业务实例另行验证。

## 方法入口

从 [workspace-management](../skills/workspace-management/SKILL.md) 分流。研究和审查按[主题](harness-research/README.md)读取。已知业务对象时核对 `business:<id>` 或固定来源和实际装载。历史 Run 保留其冻结来源。

### 排障入口

- 平台故障保留请求、状态码、错误与操作 ID，通过授权入口查询。需要程序侧诊断时交给平台维护者。
- 业务故障按 Agent ID 和版本查对应的 `troubleshooting.md`（如有）、实际配置与加载回执。配置修改和实例操作按授权办理。

## 任务文件

助手和终端从进程的 `TMPDIR` 取得本次分配的 `tmp/`，同级 `out/` 用于下载交付。运维在宿主打开、检查或结清任务目录时使用以下 CLI，`PROGRAM_ROOT` 和 `TASK_ID` 取自平台配置及实际回执。

```bash
"$PROGRAM_ROOT/packages/tooling/hep-deploy/platform-support/hep" data task-files open --json
"$PROGRAM_ROOT/packages/tooling/hep-deploy/platform-support/hep" data task-files inspect --task-id "$TASK_ID" --json
"$PROGRAM_ROOT/packages/tooling/hep-deploy/platform-support/hep" data task-files close --task-id "$TASK_ID" --state completed --json
```

`open` 返回 `task_id`、`tmp` 和 `out`。暂停或换会话继续时，先用 `inspect` 核对原任务目录，再调用 `open --task-id "$TASK_ID" --json` 刷新活动时间，然后读写文件。回执显示目录缺失或已过期时，新开任务并告知用户旧文件状态。子任务沿用父任务分配的 ID，在 `tmp` 下使用独立位置。

- 抓取副本、转换中间文件和临时脚本放在 `tmp/`。给脚本或工具传入回执中的临时路径。用户需要下载的成品放在 `out/`，用 DSH 原生 Markdown 文件链接交付，例如 `[报告](<.tmp/实际任务ID/out/报告.md>)`。当前 cwd 位于其他目录时使用回执里的绝对路径。交付前回读文件，用户能否打开仍以 DSH 原生权限为准。
- 可长期维护的文件在到期前通过所属仓库的正式入口保存并回读。会话附件、Run、日志、部署制品和凭据沿用各自原生路径。
- 收尾时等依赖该目录的子进程退出，再调用 `close` 并报告实际交付件。已完成任务从完成时起保留 7 天。打开、暂停、失败或结果未知的任务从最近活动起保留 30 天。`--retain-reason` 只记录原因。再次读写先用 `open` 续作。处理旧散落文件时核对归属、活动任务和直接引用，沿用单独授权的整理流程。

## 层级索引与按需阅读

从最近的索引定位实际对象。实时状态查平台，方法查对应 Skill。每个入口只保留用途、范围和必要链接。实现细节优先引用代码、测试或工具帮助，保留独有的判断依据。移动或删除时检查工具、打包和直接引用，详见[资料维护](../skills/workspace-management/references/document-maintenance.md)。

### 组合编排资产自包含

数据仓 `mcp/compositions/<id>/` 维护组合定义和 Python 源码。共用资料和测试按所属目录维护，跨组合依赖只通过公开 ID、固定发布和输入输出合同。禁止依赖兄弟包私有文件、凭据或运行记录。每个编排只保留当前发布或当前草稿。已执行的 Run 按原身份查询。

业务 Harness 保存服务 ID、分组和工具选择。服务登记和凭据按实际接管结果核对。托管实例消费平台运行配置，独立实例使用目标环境配置。助手按 [MCP 组合方法](../skills/mcp-composition/SKILL.md) 在授权任务中准备与验证源码。

### Skill 资产自包含

- 每个 Skill 是独立的资产包。完成其职责所必需的方法、示例与资料在包内维护；入口 `SKILL.md` 保留触发、路径选择、关键约束和必要索引，详情按需引用 `references/`，可执行辅助放 `scripts/`，模板及静态资源放 `assets/`。不强制创建空目录，也不以篇幅或目录齐全代替任务完整。
- 禁止将必要方法藏在包外说明文档、兄弟 Skill 的私有文件、临时目录、开发者绝对路径或越界软链接中。显式交给另一 Skill 的独立任务只能使用其公开入口，说明交接的输入、产出与恢复责任；不能用“交接”掩盖本 Skill 的缺失步骤。
- 项目规范、公开工具合同、业务资产、凭据引用和 Run 保持各自唯一事实源，声明其用途与定位即可，不为自包含复制这些当前事实。必要外部资料应按需纳入包内 `references/` 并标注来源、版本与许可；固定上游快照只读，本地适配单独维护，不产生第二份可编辑权威。
- 创建、修改、迁移、导出及审查均检查整个包的引用与依赖闭包，包括引用中的引用、脚本导入和静态资源。分别记录包内资源、公开规范/工具依赖、公开 Skill 交接与缺失依赖；必要资源缺失或私有越界依赖不得判为通过。原生装载和业务效果另行验证。检查仅用于资产维护和离线审查，不在 DSH 原生对话上增加检查或拦截。
