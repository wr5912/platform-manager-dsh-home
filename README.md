# 平台管理助手 DSH Home

本仓库以文件保存平台管理助手的原生 Harness：原则、技能、研究方法和稳定 Profile。Harness 资产不写入数据库。初始化后的目录同时作为实际 DSH HOME；会话、附件、身份、反馈、工作区登记和生成配置保存在这里，运行状态由 Git 忽略；凭据可按任务需要随所属配置纳入 Git。用户明确排除的 DeepSeek API Key 保留在 Git 工作树之外，不提交或推送到 GitHub。

运行环境使用 Node.js 24.9+、Python 3.10+。从匹配程序仓运行 `packages/tooling/hep-deploy/platform-support/hep platform prepare`；入口统一加载环境，直接脚本使用五仓 `tools/with-env.sh` 或程序 `packages/tooling/hep-deploy/platform-support/tool-env.sh`，无需逐条 export 解释器和业务路径。Python 测试使用 pytest。`hep-lab` 和离线平台安装均使用工作区中的 `platform-manager-dsh-home/` 作为管理助手的唯一 DSH HOME。

| Profile | 来源与用途 |
|---|---|
| `harness-platform` | 原生 `dsh-base`、`dsh-web-app` 与平台的 `hep-management-host` Bundle，提供管理界面与原生对话 |
| `headless` | 原生 `dsh-base`、`dsh-headless`，用于无界面调用 |
| `studio-dev` | 原生基础组合，供开发扩展 |

原生 Bundle 从匹配的 DSH 安装解析，`hep-management-host` 从匹配的程序仓解析。平台插件及路径 Overlay 由 `prepare` 准备。DSH 在 Host Bundle 之后应用用户的 `cordis.patch.yml`，保留用户对默认模型及推理强度的覆盖。用户自行创建的 `web`、`web-source` Profile 可共存，平台不依赖它们。

管理 Skill 和随包资源统一保存在原生 `$DSH_HOME/skills/`。更新平台程序或管理 HOME 后，通过平台 `prepare` 生成并核对实际 Profile。回滚时使用同批的程序、HOME 和该批部署说明。

`harness-platform` 默认启用 `dsh-plugin-subscriptions`，由 DSH 原生 Profile 装载。Profile 锁定 npm 发布版本，离线安装包携带打包时已安装的依赖。安装时订阅依赖不可取得，或 DSH 启动时跳过订阅 Bundle，管理助手继续使用部署环境配置的默认模型。平台 Host Bundle 的默认值为 `deepseek-official/deepseek-flash`，推理强度为 `off`。 [DSH 插件打包与发布规范](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.zh.md)

可在 DSH 设置中授权 Codex，随后在模型选择器中选用其订阅模型。订阅查询和请求失败由订阅入口或相应会话显示，已选用 Codex 的会话可以手动切换模型。新安装的订阅授权由现场配置，部署更新保留目标 HOME 中已有的授权状态。

含数据的部署包保存现场配置和完整 HOME 状态；更新保留目标现场状态。会话、附件、反馈、身份及凭据需要随包备份和恢复，日志、缓存与依赖可重建。部署包含秘密，应作为私有运行制品保存。

当前 Profile 要求 DSH `0.3.0-rc.1`，版本以平台程序 `packages/runtime/hep-business-runtime/adapter/source.lock.json` 为准。

## 管理身份与原生 Preset

锁定版本的 Web bundle 在 Profile 中声明 `standard`、`ptc`、`minimal`、`cordis` 四个原生 Preset。管理助手的身份由 HOME 的 `AGENTS.md` 提供，管理技能位于 `skills/`。这些配置随 Profile 与 HOME 装载，因此管理 HOME 无需 `.agent-presets/`。如需新增管理 Preset，在 `harness-platform` Profile 的版本化 Patch 中显式声明，并以运行中的 `agentPresets/list` 核对可用性。`--dump-config` 用于核对声明及其组合结果。

普通原生新会话使用用户保存在 DSH 设置里的 `selectedDefault`，没有偏好时使用 `standard`。平台管理入口创建会话时显式使用 `standard`，初始工作目录为绑定的 `manager-workspace/`。已有会话使用各自已记录的 Preset。

- [管理助手原则](AGENTS.md)
- [管理技能](skills/)
- [管理与研究方法](docs/README.md)
