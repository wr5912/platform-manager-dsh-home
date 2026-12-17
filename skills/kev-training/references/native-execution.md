# 原生执行交接

用于按 `compute-variant-research` 意图表进入实施的算力任务，以及已明确授权的普通管理会话。只读策划、固定抽样或其他专项不借此扩大工具范围。沿用当前 Agent、父版、Run、数据摘要与已有产物；不依赖开发者私有临时目录或聊天历史。AI 复核 IR 时先读 `platform_agents.context` 的真实主体，模型只填写判断、标签和依据；原生记录经下文工具核验后自动形成标注来源。model 为空时保留未知，不补造模型身份。

## 入口与凭据

从系统工作区上下文取 `program_root`、`asset_root`。先核对当前程序版本是否提供 CLI 及其 `--help`；以下入口仅在实际可用且获授权时使用，不可用则停止依赖步骤。SSH CLI 位于程序根的 `packages/host/hep-compute-variants/contracts/training-ssh.ts`，可用 Node 24 直接运行。用原生 `bash` 调用它；长期命令设置 `run_in_background:true`，保存真实 `jobId`，用 `job_output/job_list` 收集状态和输出。

连接读取数据根 `config/compute-training-servers.json` 中已登记的真实 `server_id`；没有连接先完成实际登记，不从示例拼ID。密码引用 `ref:training-server/<slug>` 对应数据根 `.hep/state/credentials/training-servers/<slug>.json`。专用文件由授权的凭据配置过程准备，模型不读取或输出正文。密码文件合同为 `{schema_version:1,kind:"ssh_password",password:真实值}`；SSH key使用 `{schema_version:1,kind:"ssh_key",identity_file:实际绝对路径}`，也可在没有引用时沿用原生SSH agent。CLI内部用 `SSH_ASKPASS` 交付密码，不将密码放入argv、环境值或日志。

CLI不创建服务器、生成密钥或猜测其他 `ref:` 的位置。首次连接按OpenSSH `accept-new` 保存本任务使用的known_hosts；认证失败与SSH banner可达是不同状态。

## 命令卡与生命周期

命令卡来自程序仓 `training-plan.mts prepare/commands` 的当前实际输出，保留 `{cwd,argv,env,unset_env,requires?}`。先满足 `requires`，不改写计划器参数来跳过编码或数据核对。显式提供 `UV_PROJECT_ENVIRONMENT` 时，全部阶段的命令卡使用该目录的 `bin/uv`，执行前在此任务 venv 中安装并验证 uv；未指定时沿用原生 `uv` 解析。SSH工作目录、卡中cwd与远端文件均须在所选服务器的workDir内。

以下 `CLI`、`ROOT`、`SERVER`、`CARD`、`RECEIPT` 均替换为实际绝对路径或已登记ID，不能原样执行占位符：

```text
node --experimental-strip-types CLI exec --asset-root ROOT --server-id SERVER --card CARD --receipt RECEIPT
node --experimental-strip-types CLI status --asset-root ROOT --receipt RECEIPT
node --experimental-strip-types CLI cancel --asset-root ROOT --receipt RECEIPT
```

首次exec先持久保存命令摘要与远端目录，再派发；同一receipt已存在时拒绝重复启动。回执含真实PID、Linux进程出生时间、命令卡摘要和退出状态。断线/不确定结果保持unknown，先status；训练成功还须读取实际训练报告和checkpoint，不能只看CLI退出0。

cancel核对命令身份、PID出生时间、进程组和runner路径，再发送TERM并检查整个所属进程组。`stopping`表示仍有进程存活，不能说已经停完；`job_kill`只处理原生本地Job，不独自证明远端训练已停。CLI不自动重试未知执行，也不自动强杀未核清的进程。远端Linux需有OpenSSH、POSIX shell、setsid、ps、awk、base64与GNU dd。

完整命令输出保留在回执remote目录的 `output.log`；Job输出是有界观察，不能代替日志工件。建议把receipt放在本次任务的本地忽略目录，阶段完成后将不含凭据的来源、命令摘要、实际退出、日志和工件摘要回流对应Experiment的交付资料。后台模型服务还须独立核对真实服务PID、`/v1/models`、模型来源与可用端点；启动命令结束不代表模型已就绪。

## KEV 训练提供方

正式的 KEV LoRA 训练使用程序仓 `packages/host/hep-compute-variants/contracts/training-provider.ts`。从平台 context 取实际工具路径和数据根，沿用原请求编号。提供方调用程序仓的 `training-plan.mts commands`，核对编码报告、真实服务器、代码、分区、模型缓存、CUDA、空闲显存及输出目录。准备与提交分别检查服务器状态。按已确认的训练预算填写显存下限和运行秒数上限。

```text
node PROVIDER prepare --asset-root ROOT --request-id REQUEST --server-id SERVER --plan PLAN --encoding-report REPORT --min-vram-mib MIB --max-seconds SECONDS
node PROVIDER submit --asset-root ROOT --request-id REQUEST
node PROVIDER status --asset-root ROOT --request-id REQUEST
node PROVIDER restore --asset-root ROOT --request-id REQUEST
node PROVIDER cancel --asset-root ROOT --request-id REQUEST
node PROVIDER readArtifact --asset-root ROOT --request-id REQUEST --name adapter_model.safetensors
```

提交后保存原请求与远端作业编号。新会话使用相同数据根和请求编号恢复。断连时保留原编号并报告连接原因。需要取消时检查原进程组的最终状态。训练完成后对所需的 checkpoint 文件分别读取实际字节数、SHA-256、格式与模型依赖；已观察产物发生变化时保留冲突。整个 checkpoint 的完整性、服务装载和业务比较分别验收。

## 工件与下一阶段

逐个已知普通文件上传或回收，不复制Runtime HOME、缓存目录或凭据：

```text
node --experimental-strip-types CLI transfer --asset-root ROOT --server-id SERVER --direction upload --local LOCAL_FILE --remote REMOTE_FILE --receipt TRANSFER_RECEIPT
node --experimental-strip-types CLI transfer --asset-root ROOT --server-id SERVER --direction download --local NEW_LOCAL_FILE --remote REMOTE_FILE --receipt TRANSFER_RECEIPT
```

CLI使用原生scp并核对两侧实际SHA-256；下载不覆盖已有文件。依据真实训练清单分别回收LoRA、head、training_config、metrics、校准与日志，基座权重保留为依赖来源引用。传输通过不代表训练或业务通过。

模型只监听远端 `127.0.0.1` 时，用同一连接转发明确端口。映射文件是数组，每项为 `{bind_address:"实际本地IP",local_port:实际本地端口,remote_port:实际远端端口}`；可分别填写两个模型的映射。`bind_address` 必填；业务实例运行在容器中时，选择容器实际可达的平台主机地址，并从该实例核验端点，不能把本机loopback可达写成容器可达。

```text
node --experimental-strip-types CLI forward --asset-root ROOT --server-id SERVER --mappings MAPPINGS_JSON --receipt TUNNEL_RECEIPT
```

`forward` 使用前台 `ssh -N -L`、`ExitOnForwardFailure=yes`，由普通原生后台Job托管，不创建额外执行服务。远端目标固定为 `127.0.0.1`。保存实际Job ID和receipt；`running`表示已核验SSH PID、出生时间、完整参数和该进程持有的本地监听，仍需另行请求模型API。`status/cancel`读取同一receipt，通过共享数据目录的私有控制socket交给持有SSH的原生Job核验或停止；不同bash的PID命名空间不能互相替代。控制通道不可达时保持unknown，再用真实Job身份核对，不据此重启隧道。Job收到TERM也会关闭SSH并清理AskPass。隧道`closed`不表示远端模型进程已停，远端停止仍须使用其独立执行回执核验。

数据复核通过后交 `kev-trace-pipeline`，编码/训练/校准交本技能，服务核对交 `kev-deploy`，再回 `compute-variant-research` 用当前公共generation_contract构建、冻结、装载与比较。用户已明确委托AI复核时，逐题保留真实模型、Session、依据与functional_validation用途；不把该用途扩大为人工真值、业务等效或页面end确认。整体授权未改变时按成功回执连续进入下一阶段；失败只停止依赖步骤。

## 平台回放取证

训练前先在当前 `local_state_root` 的任务目录保存共用的 NLU、state、questions 与 replay 源码，再运行采集与回放。目录和文件身份写入该任务已有的 `handoff.json`，清单记录逐文件字节数、SHA-256、三个 constructor 摘要及 `replay_source_sha256`。已冻结的阶段交付设为只读；后续任务从该数据路径恢复，最终将同一版本的运行源码按当前资产合同写回所属业务 Harness，业务仓作为唯一可编辑来源。源码或构造口径改变时保存新版本，并重新执行受影响的回放、编码和训练。

普通管理会话可用程序根 `packages/host/hep-evaluation/contracts/platform-replay-input.ts` 批量保存实际平台 HTTP 回执，不手工复制工具输出。`URL` 必须匹配当前数据根登记的平台基址，`CONFIG` 是已核对模型和构造器身份的回放配置文件，`OUT` 为新目录：

```text
node --experimental-strip-types PROGRAM_ROOT/packages/host/hep-evaluation/contracts/platform-replay-input.ts collect --url URL --asset-root ROOT --dataset-id DATASET_ID --record-id RECORD_ID --replay-config CONFIG --out OUT
node --experimental-strip-types PROGRAM_ROOT/packages/host/hep-evaluation/contracts/platform-replay-input.ts batch --url URL --asset-root ROOT --run-id RUN_ID --replay-config CONFIG --out OUT
```

采集器内部从专用admin文件登录，Cookie只保留在内存；不把账号或Cookie放入命令参数和证据。它顺序调用只读 `datasets/read`、`datasets/source`、`runs/trace`，批量时先用 `datasets/list(include_eligibility:false)` 取得真实ID，保留完整决策分片摘要、来源身份与原生行号/seq。输出单条 `input.json` 或批量 `inputs/NNNNNN/input.json`，可交付当前变体实际实现的回放入口；采集本身不生成模型回执、标签或训练结果，先前已发生业务调用的输入仍由prepare如实跳过。

`manifest.json` 区分平台原文件SHA与实际HTTP响应正文SHA。回执正文通过公共脱敏合同核对后才逐字保存；发现未脱敏秘密则阻断该正文保存，不另造脱敏投影冒充原HTTP。`partial` 保留已取得的安全回执，不表示完整输入，重试使用新输出目录。此过程不修改原Run；完成后仍需实际模型、编码器与复核阶段各自的回执。

回放实现以当前任务固定源码清单与实际 CLI 帮助为准，核对输入构造器、模型固定来源、请求和响应摘要。采集不替代真实模型调用；新 IR 的题目按当前完整 state/question 逐题复核，不直接移植历史动作或标签。失败和未覆盖的决策点分别保留，不声称已完成训练或业务等效。

## IR 功能复核与来源最终化

入口是程序根 `packages/host/hep-evaluation/contracts/ir-review.ts`。先固定原始未标注 IR 文件及 SHA、通过实际编码的 sample_id 数组文件及 SHA。普通管理会话调用 `platform_agents.context`，随后用下列命令逐片读取，审读材料由入口按原文件派生。完整题目在工具上限内一次返回。较长材料直接使用返回的 `next_read_command` 续读至 `complete`。完整内容及摘要由 `finalize` 核验。

```text
node --experimental-strip-types PROGRAM_ROOT/packages/host/hep-evaluation/contracts/ir-review.ts material IR_FILE IR_SHA SAMPLE_ID CURSOR
node --experimental-strip-types PROGRAM_ROOT/packages/host/hep-evaluation/contracts/ir-review.ts readback ANSWERS_FILE
```

模型看到全部材料后，在下一模型步骤用原生 `write` 一次保存答案 JSONL，每行仅 `{sample_id,status,value,basis}`；status 可为 verified、weak、ambiguous、invalid 或 unlabeled。核对当前题型和候选，证据不足保留不确定状态。随后调用 readback 核对同一文件与 SHA；Session、model、event seq、概率及来源元数据均不由模型填写。

用实际管理 Session 和文件摘要调用最终化。同次 Session 的分片读取、回读和最终化使用同一个实际程序入口。复核历史回执时使用当时固定的程序根。`IRCLI` 是该入口的绝对路径，各文件、`URL` 与 `ROOT` 使用已核对的实际值。

```text
node --experimental-strip-types IRCLI finalize --url URL --asset-root ROOT --session-id SESSION_ID --helper-path IRCLI --ir-file IR_FILE --expected-ir-sha256 IR_SHA --sample-ids-file IDS_FILE --expected-ids-sha256 IDS_SHA --answers-file ANSWERS_FILE --expected-answers-sha256 ANSWERS_SHA --out NEW_DIR
```

finalize 只读公开原生 Session 的完整 follow/page 记录，核对模型已收到完整新输入、成功写入与同 SHA 回读，再派生 `annotations.jsonl` 和 `receipt.json`。主体、模型及读取和写回位置由原生事实产生；原 IR 和答案保留，既有输出目录不覆盖。blocked 时按 reason 核实际状态再继续，不盲目重放写入。原生日志只在内存处理，回执仅保存必要身份、摘要与位置。生成的 `{sample_id,label}` 可直接交 `node <kev_data>/dataset-compile.ts annotate`；verified 是 AI 功能复核主张，不表示人工真值或变体 end。

## 业务源码导入

目标使用已授权的 business:<id> 当前工作树，固定 Git tag/commit 只读。先核对完整来源文件、原字节 SHA、目标路径及目标原摘要；新 Agent 按 agent-maintenance 原生文件流程初始化，已有 Harness 不直接写文件绕过资产编辑合同。

通过 platform_agents 或程序统一入口 packages/tooling/hep-deploy/platform-support/hep agent 执行 edit/read → edit/preview → edit/apply → edit/read。输入文件的 experiment_id 承载实际 business 选择器，edits 每项包含 path、完整 content 与生成本次编辑时取得的 expected_sha256。新文件先读取确认不存在再用 null，移动提供 move_to 并同批更新引用。

大段文本应从已核验来源构造同一完整输入文件，不手工截断、重复抄写或读取到新 SHA 后覆盖原基线。目标摘要变化先核对并行修改，字节相同只回读不重复写；写回执未知先读实际文件，核到目标字节不冒称已收到成功回执。

命令由统一环境定位 Node/Python，使用已核对的程序根、数据根和输入绝对路径，不临时 export 或调用内部实现。文本导入不处理二进制模型；模型工件沿原训练回收工具保存真实文件和摘要。完成导入不包含构建、装载或业务验收，后续继续现有 assets/build、platform_instances 与 research-eval 路径。
