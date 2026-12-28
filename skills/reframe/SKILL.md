---
name: reframe
description: 重构业务智能体研发问题，澄清目标、服务对象、Harness 来源、运行实例或预期业务结果。用于不同解释将改变实际交付的任务。
whenToUse: 用户主动要求重构问题，或业务目标和对象存在会改变实施范围的歧义时。
---

# 重构业务智能体研发问题

1. 从用户原话和当前任务的 Agent、业务来源、实例及已有回执定位问题。按权限查阅业务需求、`harness.yaml` 和 `evaluation.md` 中直接相关的内容。
2. 用准确的术语说明会影响实施的几种解释，比如改变 Harness 行为、调整实例装载或校正验收口径。指出各自需要的证据。使用类比时说明它能解释的范围。
3. 用用户的业务语言重述任务，写清受益者、预期结果、适用版本和限制。仅在选错会影响交付且现有证据无法区分时询问关键选择。任务确定后进入对应业务工作流，方法或验收仍不具体时先用 `sharpen`。

基于 Lauren Tan 的 pstack Reframe 方法，按管理助手的业务上下文改写。[上游来源 · MIT](https://github.com/cursor/plugins/blob/b4dd22336193349fc85f21956cda8abb8e7ae0cb/pstack/skills/reframe/SKILL.md)
