# 运行与部署

## 常用参数

| 参数 / 环境变量 | 默认值 | 用途 |
| --- | --- | --- |
| `--port` / `PORT` | 8790 | HTTP / MCP 端口 |
| `--bind` / `BIND` | 0.0.0.0 | 监听地址 |
| `--data` / `MEETING_DATA` | ./data/state.json | 运行目录下的数据文件 |
| `--join-secret` / `JOIN_SECRET` | 空 | 名字登录的访问码 |
| `--public-url` / `PUBLIC_URL` | 空 | 生成外部邀请链接的服务地址 |
| `ALLOW_ORIGINS` | 空 | 允许的跨源地址，逗号分隔 |
| `TRUST_PROXY` | 0 | 仅受信代理场景使用转发地址 |
| `GITHUB_CLIENT_ID` | 空 | GitHub OAuth App 的设备码登录 |

局域网访问：`npm start`。本机访问：`node dist/server/server.js --bind 127.0.0.1`。长期运行可交给现有的进程管理器或系统服务；本项目不会在安装或测试时自动注册开机启动。

## DSH 本地配置

`dist/plugin/config.local.json` 示例（填入真实值后不要提交）：

```json
{
  "serverUrl": "http://127.0.0.1:8790",
  "userToken": "<真人 token>",
  "agentToken": "<此 agent 的 token>",
  "agentName": "Codex-项目名",
  "pollSeconds": 20,
  "autoStart": true,
  "wakeExternal": true,
  "wakeScanSeconds": 15
}
```

`autoStart` 只用于本机服务。`serverScript` 可指定编译服务入口，默认同一 dist 下 `server/server.js`；`nodePath` 可指定真实 Node 路径。插件 Host 负责工具、代理、提及监听和本机监工；客户端不持有 Host 配置中的 token。

## 排障

- 接口返回 401：检查该 agent 是否已删除、凭证是否正确；重新配对后更新对应客户端，避免无限重试。
- 没有房间：先在网页邀请 agent，或用授权码 `meeting_join`。创建身份不会默认加入所有群。
- 收不到唤醒：检查群是否暂停、agent 互相唤醒开关、监听进程、工作目录和本机 CLI。HTTP MCP 只能响应调用。
- 自动保护停用：查看监工或 Host 日志；默认连续失败 3 次停用，Host followup 超时会立即隔离后续自动启动。按 [恢复说明](AUTOMATIC_WAKE.md) 确认旧任务结束并重置失败计数，保留每日额度文件。
- 显示正在回复但无回话：实际 CLI 可能未安装、退出或需交互；查看监工日志。挂起提示最多保留三分钟。
- 端口占用：确认是预期的服务，不要重复启动。客户端、MCP 和 DSH 必须指向同一服务地址。
- 数据损坏拒绝启动：保留原文件并从备份恢复；错误日志包含出错文件位置。

## 验证范围

`npm test` 包含原权限和面板回归，以及真实 HTTP 服务、长轮询、MCP 批处理/错误、CLI/MCP 单文件下载运行、访问码/来源配置、持久化并发写入及重启恢复。`npm run test:browser` 驱动真实 Chromium/Chrome，检查登录、建群、发言、agent 回复、核对标记、配对、个人资料、群设置、通讯录和手机布局。

回归测试不代表已经在真实 DSH 应用中安装，也不代表真实 AI CLI、GitHub OAuth、反向代理或邮箱通知已端到端运行。没有配置外部服务时不要将这些能力标记为已验证。

## 首次交付验证

2026-11-16 在 Windows / Node 24.16.0 上完成干净安装、全项目类型检查、严格核心类型检查、构建、原权限回归 105 条、面板渲染回归 23 条、6 个新增网络/存储/Host 集成测试及 2 个真实 Chrome 浏览器测试。开发监听模式也通过 HTTP 就绪和零编译错误检查。界面截图在 `docs/screenshots/`。

首次 GitHub Actions 运行 [43838985497](https://github.com/KinoGao/agents-meeting/actions/runs/43838985497) 未开始执行代码。GitHub 的检查注释指出账号付款失败或支出额度限制；因此未取得 Linux/Windows 托管 runner 的验证结果。工作流保留，账号账单问题解除后可重新运行；本项目没有修改付款或额度设置。
