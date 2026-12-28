# 部署入口选择

`deploy` 指向当前安装配套的 `packages/tooling/hep-deploy/platform-support/dsh-deploy`。变量从本次授权和实际回执取得。操作前按所在工作区的环境合同准备。预检与应用的安装根、来源和摘要保持一致。

## 单仓组件

仅限完整离线安装中的 `business-agents` 或 `harness-engineering-platform-data`。在来源环境准备已提交版本，使用正式交付通道送达目标。在目标安装环境执行预检，确认介质和目标路径。

```bash
"$deploy" pack-component --component "$component" --commit "$commit" --environment "$environment" --out "$zip"
"$deploy" update --component "$component" --bundle "$zip" --dry-run --json
```

获准应用时在目标环境去掉 `--dry-run`。需要恢复时先核对备份归属和代次，使用 `update --component "$component" --rollback --dry-run --json` 预检，按恢复授权执行并复测。

## 双仓增量入口

仅用于工具明确支持的既有安装。目标路径取远端绝对路径。此入口使用程序、数据两个已提交快照，不能据此承诺同步未提交内容、现场配置或独立管理 HOME。

```bash
"$deploy" update --program-root "$source_program" --data-root "$source_data" \
  --ssh "$target" --prefix "$installed_program" --remote-data-root "$installed_data" --dry-run
```

最小数据安装按目标合同增加 `--minimal-data`。预检可能产生传输暂存。用户仅授权数据更新时，若有程序或依赖变化则停止此路径。安装依赖、重载、迁移分别确认适用范围和现有授权。
