# 平台管理助手 DSH HOME

这里维护管理助手的[运行身份](AGENTS.md)、[任务分流](skills/workspace-management/SKILL.md)、[方法索引](docs/README.md)和原生 [Profile](profiles/)。开发协作见 [AGENTS.override.md](AGENTS.override.md)。审查业务智能体时，按需读取[业务智能体审查原则](docs/harness-research/agent-review.md)。

## 使用与核验

管理助手使用集成根下的 `platform-manager-dsh-home/`。平台管理入口以 `standard` 创建会话，工作目录是 `manager-workspace/`。开发者共享已授权的业务工作树，管理会话和附件按归属授权。数据仓由宿主管理，助手通过平台接口访问。详见[工作区与访问范围](docs/workspace-guide.md)。

在 `hep-lab/` 根准备匹配的程序与 HOME，依赖版本沿工作区锁和工具链预检。

```bash
source ./tools/hep-env.sh --inherit
./harness-engineering-platform/packages/tooling/hep-deploy/platform-support/hep platform prepare
```

按 [harness-platform](profiles/harness-platform/package.json) 核对 Bundle、有效补丁及跳过项。用新会话确认身份、Skill 发现与实际工具调用。已打开的会话沿用其 Preset。可选订阅授权和模型选择由现场配置。回退时核对程序、插件与 HOME 是否匹配。

原生会话、附件、授权和生成状态随目标 HOME 保留。更新只交付版本化资产。凭据随所属配置管理，用户明确排除的 DeepSeek API Key 留在 Git 工作树之外。
