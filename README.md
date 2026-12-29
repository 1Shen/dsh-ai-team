# AI们 · AI Team

在 DeepSeek Harness 桌面端（DSH）里私聊或群聊。DeepSeek 使用 DSH 原生会话，Gemini 通过 Antigravity CLI（`agy`）接入，ChatGPT 通过 Codex CLI（`codex`）接入。

**交给安装助手的话**

> 请按这份 README 在我的 Windows 电脑上安装 AI们和缺少的依赖，配置三个本地渠道并检查结果。保留已有设置，默认不装挂件、中继或额外命令。需要我登录、批准或重开应用时说明具体操作。完成后告诉我哪里改人设、分工和共享记忆，分别列出已验证和未验证的渠道。

## 给 AI 的安装步骤

1. **准备目录和宿主。** 克隆或解压到固定目录，例如 `$HOME\dsh-plugins\dsh-ai-team`。以下命令在包含本文件与 package.json 的目录运行。安装 [DSH Desktop](https://www.deepseek.com/download/)，由用户首次启动并登录，确认原生 DeepSeek 可用。适配基线为 Windows、DSH 0.3.0-rc.4，版本范围见 package.json 的 engines.dsh。插件包含全部桥接脚本，无需其他源码仓、npm install、pip 安装或额外工具服务器。
2. **补齐运行环境。** 先检查已有程序。建议 [Node.js 24](https://nodejs.org/)（带 npm）和 [Python 3.12](https://www.python.org/downloads/windows/)（命令为 python）。缺 Codex 时按 [官方说明](https://developers.openai.com/codex/cli/) 执行 `npm.cmd install -g @openai/codex`。缺 agy 时按 [Google 指引](https://antigravity.google/docs/getting-started/) 下载并核对 [Windows 安装脚本](https://antigravity.google/cli/install.ps1)，再在本机执行。不要改变全局执行策略。
3. **完成登录。** 用户分别在自己的终端运行 `agy login` 和 `codex login`，已登录的跳过。首次使用 agy 时完成交互初始化。登录、账号选择与授权由本人操作。只检查命令成功与否，避免粘贴账号信息。新装程序后让 DSH 进程获得更新的环境变量。
4. **运行预检。** 执行 `node scripts/check.mjs`。它检查清单、桥接模块、Python、两套命令行、Codex 登录及 DSH 初始化情况，不发聊天消息。按下方排查说明处理 FAIL。单个外部渠道缺失时仍可安装主插件，并在群聊的「分工」中停用当前不可用成员，避免误派。
5. **注册插件。** 优先让 DSH 内的助手使用 `plugin_manager`。先调用 `{"action":"list_bundles"}`，确认当前为 desktop。若已有 `@local/dsh-ai-team`，先核对来源和版本，已匹配就跳过。若有旧包 `@local/dsh-agy-panel`，不要并装，两者使用同一插件行。全新安装调用 `{"action":"install_bundle","target":"<仓库绝对目录>"}`，将占位符替换成实际目录（可用正斜杠）。只注册主仓根目录，不单装 bridge。返回 `application=applied` 即已应用，其余情况按 `nextStep` 提示用户。不得自动授权构建脚本、绕过版本限制、重载核心插件或直接改桌面配置。
6. **确认默认配置。** 再查 list_bundles 和 list_plugins，核对 `@local/dsh-ai-team` 与 `agy-panel` 已启用。进入「AI们」，选工作区并新建会话，打开群聊。首次使用自动生成成员和人设。保留默认工作模式、峰谷编码分工、任务记忆开启、自动交接关闭。切勿导入别人的配置、聊天记录或记忆。已有房间保留原设置。
7. **验收。** 确认三位成员与「共享记忆」入口可见。账户允许且用户同意消耗额度时，分别私聊发送「只回复 OK，不使用工具」，再在群聊点名一人，确认仅该成员回答。结果按渠道报告。未发送的渠道标为未实聊，预检通过不代表登录或模型可用。不要代用户重启客户端。

**没有 plugin_manager 时**，可把本文件和绝对目录交给 DSH 内置助手执行第 5 步。若机器已装兼容的 dsh 命令和 pnpm，也可由用户完全退出已初始化的 Desktop 后，在仓库根目录的 PowerShell 执行以下命令，再由用户启动 Desktop。

```powershell
dsh plugin --profile desktop add (Get-Location).Path
```

本地目录安装可能直接链接源码，安装后保留目录。需要卸载时先用 list_bundles 核对来源，再仅对本包使用 remove_bundle，不清空用户数据。

## 前端构建与开发

前端源码位于 `src/client/`（入口 `index.js`，页面 `page-state.js` / `page-layout.js`，房间操作 `room-*.js`，私聊 `workspace-*.js`，群聊 `group*.js`，侧栏与顶栏组件 `navigation.js`，样式 `styles.css`），由 `build.mjs` 使用 esbuild 打包为仓库内的 `dist/client.js`（插件 `exports["./client"]` 指向它）。改动 `src/client/` 后执行：

```powershell
npm install        # 首次安装，仅 devDependency esbuild；运行时依赖仍为 0
npm run build      # 重新生成 dist/client.js（UTF-8 无 BOM、可重现）
```

`dist/client.js` 随源码一同提交；DSH 加载时不会自动构建。旧单文件 `client.js` 已删除，不要手改 `dist/client.js`。

## 自定义头像

内置 4 位员工头像位于 `assets/` 目录，如需替换成自己的本地头像，请参考 [assets/README.md](assets/README.md)。

## 人设、分工和记忆

- **改群聊人设**。进入「AI们 → 群聊」，点顶部「AI们」打开「成员管理 → 人设卡」。编辑或新建后点「保存人设卡」。新卡还要回到「AI们」标签，编辑成员，选择「工作人设卡」或「闲聊人设卡」，点「保存成员」。绑定对该成员全局生效，群聊顶部可切换「工作 / 闲聊」。原生私聊人格由各自渠道管理。
- **改当前房间**。在「群聊 → 分工」调整成员、职责、自动交接、峰谷路由和「自动沉淀任务记忆」，点「保存分工」。直接 @ 成员可指定本轮由谁回答。
- **加记忆**。点房间顶部「共享记忆 → 新增记忆」，填标题和内容，选「本群」或「全局」，检查「允许在群聊中使用」，再保存。也可在消息上点「记住」。跨群偏好在「关于你」管理。置顶全局记忆会持续进入上下文，建议先用本群试一条，例如「这个项目的测试命令是 npm test」。
- **隐私**。数据默认保存在用户目录的 `.dsh/employee-center`、`.dsh/agy-bridge` 和 `.dsh/codex-bridge`。群消息、选中的记忆和相关工作区内容可能随请求发给对应服务。不要写入凭据或不允许共享的资料。默认 Codex 为 workspace-write（可写工作区），Gemini 沿用 CLI 权限机制。先用没有敏感文件的测试目录。
- **SQLite 记忆架构**。个人知己记忆（关于你 / 羁绊 / 日志 / 规则）唯一真源是 SQLite：`~/.dsh/team-gateway/gateway.db` 的 `user_memories`、`user_memories_fts`（FTS5 触发器同步）、`memory_revisions`（批次审计，可回滚）、`distill_cursors`；后台静默或每满 6 轮异步蒸馏，只读 Markdown 镜像导出到 `~/.dsh/employee-center/memory-export`。旧 `memories.json`/`memory-repo/` 已一次性只读导入，不再写入。房间、消息、会话、冷却等也保存在该库（WAL）。

## 常见问题

| 现象 | 检查方法 |
| --- | --- |
| 找不到 agy 或 Python | 默认 agy 位于 `%LOCALAPPDATA%\agy\bin\agy.exe`。自定义时让 DSH 继承 `DSH_AGY_CLI` 和 `DSH_GEMINI_PYTHON`，值为对应程序绝对路径。插件配置 relayPath、环境变量 DSH_GEMINI_RELAY_PATH 会优先于仓内 relay.py，检查旧值。 |
| Codex 启动失败 | 在同一 Windows 用户下确认 `codex --version` 和 `codex login status`。优先使用标准 npm 全局安装。非标准布局可在没有默认安装时将 CODEX_BIN 指向 codex.exe。 |
| 模型不可用 | 预设 Gemini 为 `gemini-4-neon-high`，ChatGPT 为 `gpt-6.3-astra`。以本人账号能用的模型为准。私聊在输入框模型栏选择，群聊在「成员管理 → AI们 → 编辑 → 模型 ID」调整并保存。 |
| Gemini 正忙或工具无法执行 | 等上一轮结束。非交互模式可能无法完成需人工批准的操作，回到本人终端确认权限，不绕锁或跳过审批。 |
| 已安装却无入口 | 检查版本、插件行、目录链接、清单编码和安装返回的 nextStep。只读检查，不修改 profile 或锁文件。 |

## 可选扩展

- [鲸鱼挂件](https://github.com/MeteorNOX/DeepSeek-Balance-Whale-Widget) 和 [GPT 挂件](https://github.com/guyue211/dsh-gpt-niang-quota) 由各自作者维护，按原仓说明安装。
- 自制 Gemini 额度挂件单独分发为 [dsh-gemini-widget](https://github.com/1Shen/dsh-gemini-widget)。自动交接读取其额度接口，未安装时额度未知，仍可聊天。跨机委派另用 [dsh-relay](https://github.com/1Shen/dsh-relay)（预览版，默认私有），默认不配置。原生输入框的 `/gemini` 是可选快捷命令。AI们无需 Gemini 或 Codex 命令插件。
- [AI们技能](skills/ai-team/SKILL.md) 供安装和排错使用。可在目标项目按需复制到 `.dsh/skills/ai-team/SKILL.md`，保留现有同名文件。[协作规则](AGENTS.md) 可按项目选用。两者均不要求全局安装。

## 离线开发检查

在 Windows 仓库根目录逐条运行。使用模拟 CLI，不要求真实发送消息。

```powershell
npm run build
node --test "test/*.test.mjs"
node test/client-check.mjs
node test/client-smoke.mjs
node scripts/check.mjs
python -B test/test_relay_contract.py
```

第三方代码来源见 [声明](THIRD-PARTY-NOTICES.md)。

## Gemini Web（可选）

在群聊中点「去 Gemini 调研」，检查提示词后打开 Chrome，使用当前浏览器登录态手动发送。按[扩展安装说明](gemini-web-bridge/README.md)加载并配对。桥接默认监听本机 127.0.0.1:47821。回传回答时请核对目标房间，剪贴板回传可预览和编辑。报告保存在该工作区的 docs/reports/。
