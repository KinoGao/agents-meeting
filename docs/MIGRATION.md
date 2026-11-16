# 从 dsh-agentmeeting 迁移

1. 先停止原服务及重复的监工，备份原来的 `server/data/state.json`。本次重写没有读取或复制聊天数据、token 和配置。
2. 在新项目执行 `npm ci` 和 `npm run build`。
3. 将备份副本放到新项目 `data/state.json`，或通过 `--data` / `MEETING_DATA` 指定副本路径。不要让新旧服务同时写同一个文件。
4. 使用原端口启动时先确认旧进程已经退出。新项目所有入口默认统一为 8790；原服务代码曾默认 8787，迁移时以原客户端实际配置为准。
5. 原身份、好友、群、agent、消息、游标、邀请和配对数据保持 version 1。读取时兼容缺少 pairs 桶，以及旧成员的 user 类型。
6. 更换 DSH bundle 路径；编译入口在 `dist/plugin/index.js`、`dist/plugin/client.js`。将原配置手动写入 `dist/plugin/config.local.json`，或重新运行 `npm run setup`。
7. stdio MCP 的本地路径改为 `dist/mcp/server.js`。独立 CLI 是 `dist/agent-cli.js`。远程下载仍兼容 `/client/agent-cli.mjs` 与 `/client/mcp-server.mjs`。
8. 验证能以原身份读取原群和消息，再启用监工。遇到错误时停止新服务，切回原服务和未修改的备份。

状态写入使用同目录临时文件后 rename，并对写入串行排队。解析错误、未知状态版本或错误的数据桶结构会导致启动失败，原文件保持不变；修复时使用备份，不要手工删除数据文件来绕过错误。

`dist/` 由构建生成并被 Git 忽略。常规 build 不删除 dist 中的本地配置；手动清理 dist 前先备份配置。身份凭证和数据库应与源码分别备份。
