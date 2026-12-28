# 平台管理助手 DSH HOME

按任务查看[运行身份](AGENTS.md)、[任务分流](skills/workspace-management/SKILL.md)、[工作区指南](docs/workspace-guide.md)、[研究方法](docs/harness-research/README.md)和[业务智能体审查原则](docs/harness-research/agent-review.md)。维护 HOME 前读[研发协作约定](AGENTS.override.md)。

## 使用与核验

管理助手使用集成根下的 `platform-manager-dsh-home/`。平台管理入口以 `standard` 创建会话，工作目录是 `manager-workspace/`。个人开发机将业务智能体仓和业务插件仓检出到当前开发者的分支。会话和附件按归属授权。数据仓由宿主管理，助手通过平台接口访问。详见[工作区与访问范围](docs/workspace-guide.md)。

个人开发者使用本机 GitHub 身份提交和推送，在 PR 中查看检查和评审。可将 PR 地址交给 DSH 原生 Forge 面板跟踪。主线成果通过 Git 同步到个人分支，平台更新沿用本地账号与工作树。

在 `hep-lab/` 根准备匹配的程序与 HOME，依赖版本沿工作区锁和工具链预检。

```bash
source ./tools/hep-env.sh --inherit
./harness-engineering-platform/packages/tooling/hep-deploy/platform-support/hep platform prepare
```

按 [harness-platform](profiles/harness-platform/package.json) 核对 Bundle、有效补丁及跳过项。用新会话确认身份、Skill 发现与实际工具调用。已打开的会话沿用其 Preset。可选订阅授权和模型选择由现场配置。回退时核对程序、插件与 HOME 是否匹配。

原生会话、附件、授权和生成状态随目标 HOME 保留。更新只交付版本化资产。凭据随所属配置管理，用户明确排除的 DeepSeek API Key 留在 Git 工作树之外。

按[七仓文档原则](https://github.com/wr5912/hep-lab/blob/feat/PLATFORM-quasi-production-20261122/REVIEW.md#文档保留与退役)精简保留材料。任务方法归对应 Skill，避免复述工具 Schema。修改后用新会话核对发现、读取和实际调用。
