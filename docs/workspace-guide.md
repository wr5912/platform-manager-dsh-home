# 管理助手工作区

管理助手的 DSH home 是本仓库。`AGENTS.md`、`skills/`、`docs/`、原生 Profile 和业务知识均以文件维护，复用 DSH 的规则、Skill、Cordis 和会话机制。Harness 不写入数据库。

## 默认业务工作区

平台仅登记 `manager-workspace/` 一个原生工作区，普通新建管理会话的初始 cwd 使用该目录。其中 `harness-engineering-platform-data/` 与 `business-agents/` 是真实、独立的 Git 仓库。两个子仓仅作为业务目标，不另行注册工作区；删除其他工作区只撤销登记，保留会话和磁盘文件。数据仓保存来源登记、配置定义及现行与历史运行证据，运行权威按域迁入 PostgreSQL。业务仓保存需求、设计、验收定义和当前 Harness。`config/assistant-workspace.json` 声明工作目录与业务范围，`config/repositories.json` 登记业务仓位置。

拉取 business-agents 时，真实业务网络地址属于 `172.16.x.x` 则优先使用 GitLab，其他环境优先使用 GitHub；首选源不可达再尝试另一端，仍按固定提交核对来源。传输地址不改变既有登记、研究记录或会话中的来源身份，也不以远端名称 `origin` 判断唯一来源。

`harness-engineering-platform` 只作为平台工具与运行时实现来源，`platform-manager-dsh-home` 只作为管理身份、Skill 和 Profile 的装载来源；二者不登记为业务会话 cwd 或业务目标。该边界约束业务目标和默认工作区，不宣称操作系统级文件权限隔离；DSH 原生工具仍按其自身权限运行。

| 位置 | 内容 |
| --- | --- |
| 程序仓库 `platform/`、`runtime/` | 平台程序、MCP 框架、组合执行能力、Runtime 适配器 |
| 数据仓库 `agents/`、`evolution/` | 来源登记、当前 evolution/runs 与历史记录 |
| 数据仓库 `config/`、`mcp/` | 部署、来源、MCP 组合与分组定义，MCP 切换前的文件登记 |
| 业务仓库 `agents/<id>/` | 可复用 Harness；DSH 的 workspace、presets、managed 配置和业务 MCP 声明 |
| 本仓库 `skills/`、`docs/` | 管理助手身份、方法、业务 MCP 配置和组合开发能力 |

业务 Harness 入口为业务仓的 `agents/<id>/harness.yaml`。当前来源为 business:<id>，固定 Git tag/commit 使用 @ 引用且只读；未提交修改允许使用，dirty 只作提示。必要构建后，通过指定实例重载并核对实际装载及新 Session 的业务效果，历史 Run 保持自身冻结事实。

## 启动

在程序仓库运行：

```bash
./packages/tooling/hep-deploy/platform-support/hep platform prepare
./packages/tooling/hep-deploy/platform-support/hep platform start
```

五仓预检通过后，由工作区根的 `platform-manager-dsh-home/` 提供唯一的管理助手 DSH HOME。账号和模型密钥保存在数据仓库忽略的 `.hep/state/credentials/`，不放入 Harness。

本仓库的 `profiles/` 保存 DSH 原生 Profile 声明。平台准备和启动时从实际装载的 `standard`、`ptc` 和 `cordis` 管理 Preset 生成原生覆盖，关闭其默认项目和用户 Skill 目录扫描，保留显式 Skill 根和既有工具。管理 Skill 由 HOME 提供，研发投影由各研发工作树使用。依赖、构建缓存、原生会话和设置遵循本地保留约定。

## 方法入口

任务从 `skills/workspace-management/` 进入，按任务读取构建维护、评测改进、Harness 演进、MCP 组合、跨框架迁移或 KEV 技能。方法索引见 [研究方法](harness-research/README.md)。

业务 Harness 保存原生 MCP 服务 ID、分组和工具选择。托管连接参数和凭据从平台当前登记读取，宿主回环服务通过统一 MCP 出口访问。独立实例从现场本地配置取参数。MCP 切换前由数据仓 `mcp/manager.json` 保存服务、授权和分组。启用 PostgreSQL MCP 权威后，服务及授权由 PostgreSQL 保存，分组与组合继续由数据仓维护，托管实例读取生成的运行目录。现场对账用 `hep data reconcile mcp --json`。开发组合时按需读取 [MCP 组合方法](../skills/mcp-composition/SKILL.md) 和 [安全运营组合](mcp-security-operations.md)。

原生执行工具需要调用公开脚本时，先通过五仓 tools/with-env.sh、业务仓同名入口或程序 packages/tooling/hep-deploy/platform-support/tool-env.sh 生效统一环境，不逐条 export 解释器和数据路径；Python 测试使用 pytest。模型、插件或 Profile 变更后，以 DSH 原生装载回执和真实会话确认生效。安装 DSH-Think-zh、Codex Connect 等插件时，把 `DSH_HOME` 指向本仓库，并使用 `harness-platform` Profile；授权文件只保存在忽略的本地目录。远端部署遵循已授权的目标与范围。

验收区分文件保存、实际装载、工具执行和业务结果。外部服务未配置或不可达时记录实际限制，历史记录、模型目录和 Skill 文件不能替代本次执行证据。

### 排障入口

- 平台故障按失败请求、状态码与响应正文查实际程序根的 `docs/troubleshooting.md`。门户语音切换出现 `403 cross-origin request denied` 时查 `portal-voice-403`。
- 业务故障按已核实的 Agent ID 查管理工作区的 `business-agents/agents/<agent-id>/troubleshooting.md`（如有）。威胁事件通知无卡片时查 `threat-notification-cards-empty`。根据实际接口、配置与实例装载核验现场，配置写入或重启遵循用户授权。

## 任务文件

只在任务需要写临时文件或提供下载时开目录。先从 `context` 核对 `program_root` 和 `business_workspace.manager_workspace_root`，用原生 `bash` 执行公开 CLI。以下 `PROGRAM_ROOT` 和 `TASK_ID` 来自实际回执。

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

整个数据仓库（包括 `mcp/`）采用 [Karpathy 的 LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) 的核心思路：保留来源，持续整理可关联的知识，用索引定位，用规则指导维护。以下层级与精简要求是本项目的强制约定。

- **归属清晰、逐级导航**：从根 `README.md` 进入所属领域，再进入对象及其正文或事实源。上级索引只列必要的直接下级入口，不展开全部后代；跨领域关联用链接，不复制正文或改变归属。已有 `index.md` 可继续作为对应入口，同一层不另建重复索引，也不为每个物理目录强建 README 或空目录。
- **入口只放重要索引**：只保留一句简短用途、必要的适用说明与重要链接。禁止放入无关信息、操作教程、实现细节、参数表、来源摘要、版本清单、执行结果、日志或整改叙述；详情、来源登记与变更记录各归其正文，入口只引用。尚未实现等会影响使用判断的状态须简短标明。
- **一个入口只负责自己的对象**：组合编排的 `docs/README.md` 只说明本组合用途与必要边界，并链接有关资料；其他组合由它们自己的入口负责，父级只做导航。
- **先定位、再按需阅读**：未知位置从根入口逐级查找；已知固定对象可直达其入口。实时目录、定义及状态优先通过平台当前工具查询，不为基本问题遍历全仓、加载全部 Skill 或通读完整设计。
- **变更维护直接关联**：新增、移动、合并或撤销内容时，同步所属上级入口和直接入站引用，检查受影响的本地链接、孤立内容与过时说明。只维护实际内容与必要索引，投影由所属服务生成。

### 组合编排资产自包含

- `mcp/compositions/<compositionId>/` 是该组合的资产边界，组合独有的定义、源码、文档、测试材料和静态数据均归本目录。所有文件都只负责本组合，不仅是 `docs/README.md`；跨组合方案与平台公共资料归 MCP 公共层，不得借放在某个组合中。
- 组合之间通过明确声明的组合 ID、固定版本和公开输入输出合同复用。禁止通过链接、导入、软链接或直接读写路径依赖兄弟组合的私有文件及数据；平台公共依赖须明确归属并显式声明，不以另一个组合的目录充当公共库。
- 平台公共登记只定位组合，组合定义在所属包中保持唯一可编辑来源。凭据、执行回执和运行存储由平台按现有合同管理，组合经公开执行或查询接口使用，不直接读取其他组合的私有运行数据。
- README 只保留自身用途、必要边界及包内重要入口；自身设计文档按实际需要建立。验证须核对内容归属、包内引用完整及公开依赖可解析，不能只检查链接是否存在；独立读取或导出一个组合时，不得依赖兄弟包的私有资料。

### Skill 资产自包含

- 每个 Skill 是独立的资产包。完成其职责所必需的方法、示例与资料在包内维护；入口 `SKILL.md` 保留触发、路径选择、关键约束和必要索引，详情按需引用 `references/`，可执行辅助放 `scripts/`，模板及静态资源放 `assets/`。不强制创建空目录，也不以篇幅或目录齐全代替任务完整。
- 禁止将必要方法藏在包外说明文档、兄弟 Skill 的私有文件、临时目录、开发者绝对路径或越界软链接中。显式交给另一 Skill 的独立任务只能使用其公开入口，说明交接的输入、产出与恢复责任；不能用“交接”掩盖本 Skill 的缺失步骤。
- 项目规范、公开工具合同、业务资产、凭据引用和 Run 保持各自唯一事实源，声明其用途与定位即可，不为自包含复制这些当前事实。必要外部资料应按需纳入包内 `references/` 并标注来源、版本与许可；固定上游快照只读，本地适配单独维护，不产生第二份可编辑权威。
- 创建、修改、迁移、导出及审查均检查整个包的引用与依赖闭包，包括引用中的引用、脚本导入和静态资源。分别记录包内资源、公开规范/工具依赖、公开 Skill 交接与缺失依赖；必要资源缺失或私有越界依赖不得判为通过。原生装载和业务效果另行验证。检查仅用于资产维护和离线审查，不在 DSH 原生对话上增加检查或拦截。
