---
name: harness-evolution
description: 改进业务仓中的 DSH Harness，核对当前或固定 Git 来源，保留已有能力，通过资产编辑、真实评测和实例装载验证变化。
---

# Harness 研究演进

沿用用户选定的业务 Agent、来源与授权。当前工作树用 `business:<id>`，固定版本用 `business:<id>@<URL编码后的Git tag或commit>`；固定版本只读。需要判断继承或融合时读取 `research/read-reference {topic:"inheritance-and-fusion"}`；目录职责见[仓库演进不变量](references/repository-invariants.md)。

## 定位与修改

1. 用 `business/detail {source}` 读取真实资产路径、提交、dirty 状态与文件清单；读取目标文件用 `business/read` 或 `edit/read`。根据实际问题、来源、装载和 Run 提出可验证的原因，明确需保留的业务能力。确定修改范围前，用 `research/read-reference {topic:"controlled-improvement"}` 的归属方法判断该改业务资产、核对运行条件，还是提交平台问题。
2. 对来自已登记反馈的改进，使用 `engineering/prepare-improvement {operation_id,target,feedback_id,goal}` 关联原始证据、目标父提交和改进目标，使用 `engineering/status {operation_id}` 恢复。反馈结案由反馈域在实际修改和回归后处理。在授权的当前工作树修改。固定来源作为比较和复用依据，不能向只读 tag 写入；需要从固定来源恢复内容时，完整读取该来源，再与当前目标逐文件核对。未提交修改可以继续使用，不强制提交或创建版本副本。新 Agent 按 `agent-maintenance` 在业务仓创建原生资产。
3. `edit/read {experiment_id:"business:<id>",path}` 取得正文与 SHA；`edit/preview`、`edit/apply` 使用同一目标及 `edits:[{path,content,expected_sha256}]`。新文件先确认不存在，摘要为 null；移动提供 move_to 与完整正文，删除使用 content:null 和原摘要。引用修改同批办理，冲突先重新读取。
4. 插件修改按需使用 `dsh-business-plugin-development`。必要时通过 `assets/dependencies/prepare`、`assets/build-preview`、`assets/build` 准备已有声明的依赖与 Managed 制品，再核对真实回执。不复制 Runtime HOME、Session 或缓存，不修改平台程序代替业务实现。

## 评测与结论

按 `research-eval` 选择实际 Case、比较环境与新 Run。业务 `evaluation.md` 是当前用例唯一来源，Run 冻结本次来源和输入；同次比较不改变口径，历史结果不改写。构建通过不表示实例已加载，按 `platform_instances` 的资产状态与重载回执核对，再验证新 Session 的实际行为。

### 保存观察与结论

用户授权保存时，接收实际业务 Agent、来源、Run、取舍、反例、回归及限制。按[观察与结论](references/decision-update.md)维护所属业务文档并返回回读位置及摘要。摘要冲突先重读，状态未知查询实际文件。只查询时返回观察。结论可为 adopt、continue、reject 或 inconclusive，说明证据与适用范围，实例切换和发布以各自回执为准。
