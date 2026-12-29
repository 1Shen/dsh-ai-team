# 自定义员工头像

本目录存放 4 位内置 AI 员工的头像文件（PNG 格式），插件运行时直接从本目录读取并通过 `/agy-panel/avatar/<文件名>` 提供给前端展示：

| 文件名 | 对应员工 |
| --- | --- |
| `deepseek.png` | DeepSeek（本机 DSH） |
| `gemini.png` | Gemini（Antigravity CLI） |
| `codex.png` | ChatGPT（Codex CLI） |
| `intranet.png` | 出差 DS（内网中继） |

## 更换方式

1. 准备 4 张（或任意单张）正方形 PNG 图片，建议尺寸 `256×256` 至 `512×512`。
2. 直接覆盖本目录下对应的同名文件（例如替换 `assets/gemini.png`）。
3. 刷新或重启 DSH Desktop 即可生效，无需重新运行 `npm run build`。

## 注意事项

- 仓库默认自带基础占位/公开头像，**请勿将私人图片或无再分发授权的第三方版权图片提交到公开 Git 仓库**。
- 如果你希望在本机替换自定义头像后不被 `git status` 提示改动，可执行：

```powershell
git update-index --skip-worktree assets/deepseek.png assets/gemini.png assets/codex.png assets/intranet.png
```
