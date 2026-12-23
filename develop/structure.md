# 项目结构

这一页说明 Mozu-Plugin 仓库里每个目录 每个文件分别负责什么
看懂结构之后再动手改代码 会比直接翻文件快很多

如果你还没装插件 先看 [安装](/guide/install)

## 目录总览

```text
Mozu-Plugin/
├── .github/
│   └── workflows/
│       └── format-check.yml # PR 的 Prettier 检查与构建工作流
├── apps/                  # 指令层：按功能分文件，启动时被递归扫描加载
│   ├── example/           # 官方示例模块（同样会被加载）
│   │   ├── fayan.js       # 魔族陌:发言统计
│   │   ├── like.js        # 魔族陌:定时点赞（只有 task，没有 rule）
│   │   ├── makeMessage.js # 魔族陌:伪造聊天
│   │   └── chosenOne.js   # 天选之人（随机禁言一个人，原 whois.js）
│   ├── groupAdmin/
│   │   ├── groupAdmin.js  # 魔族陌:官机群管（禁言 / 解禁 / 撤回 / 针对撤回 / 解除全部禁言）
│   │   ├── message.js     # 记录群消息 ID（给 #撤回 用 没有 rule 只有监听）
│   │   └── recallMessage.js # 针对撤回：名单内的成员一发消息就自动撤回
│   ├── xiuxian/
│   │   ├── backup.js      # 魔族陌:修仙备份（含定时备份 task）
│   │   ├── help.js        # 魔族陌:修仙帮助
│   │   ├── title.js       # 魔族陌:修仙称号（定时发放 / 清理）
│   │   └── xiuxian.js     # 魔族陌:修仙主入口
│   ├── interface.js       # MozuInterface：QQBot 接口扩展
│   └── update.js          # 魔族陌:更新插件
├── config/                # 五个配置组：config / example / groupAdmin / panel / xiuxian
│   ├── config/default/    # 通用配置默认值（Redis / interface / openai）
│   ├── example/default/   # 示例模块默认值（fayan / like / makeMessage / chosenOne）
│   ├── groupAdmin/default/# 群管配置（setting.yaml：enable / priority）
│   ├── panel/default/     # 管理台配置（login.yaml：地址 端口 密码 TOTP trustProxy；auth.yaml：令牌有效期 限流阈值）
│   └── xiuxian/default/   # 修仙数据 8 个 yaml
├── guoba/
│   ├── schemas/           # 锅巴面板表单 schema，按面板分组拆文件（example.js 内含 4 个功能小节）
│   ├── configInfo.js      # 汇总 schemas / actions / 读写配置
│   ├── index.js           # 导出 supportGuoba()
│   └── pluginInfo.js      # 锅巴面板里的插件名片
├── lib/
│   ├── protocol.js        # mqqapi / laTex / qagent 协议文本工具
│   ├── Redis.js           # ioredis 单例
│   ├── panelAuth.js       # 管理台登录令牌：TTL、限流阈值、Bearer 解析、批量注销
│   ├── password.js        # 管理台密码：scrypt 哈希 兼容旧明文与 SHA-256 摘要
│   └── TwoFactorAuth.js   # TOTP 双因素认证
├── model/
│   ├── Config/
│   │   ├── Config.js      # 配置读取/写入 + 文件监听
│   │   ├── Version.js     # 路径、插件名、版本号
│   │   └── YamlReader.js  # yaml 解析与回写
│   ├── QQBot/
│   │   └── interface.js   # QQBotApi：机器人 / 用户 / 群信息 / 群成员 / 禁言 / 入群审批 / 撤回的直连封装
│   ├── ai/openai.js       # AI 文本审核
│   ├── groupAdmin/
│   │   ├── common.js      # checkPermission()：操作者 / 机器人权限校验
│   │   └── groupAdmin.js  # 禁言列表读取 批量禁言 / 踢人 / 撤回
│   └── xiuxian/
│       ├── xiuxian.js     # 修仙核心逻辑（含双修 beginForTwo / acceptForTwo）
│       ├── button.js      # 按钮生成
│       ├── help.js        # 指令清单
│       ├── RegExp.js      # 修仙指令正则
│       ├── index.js       # 统一出口
│       └── tools/
│           ├── notify.js       # 宗门名称/简介审核通知（私聊主人）
│           ├── textStyle.js    # Markdown 转普通文本（TextStyle: 0 时使用）
│           └── xiuxianText.js  # 指令文案与回复拼装
├── web/                   # 管理台前端（vite 的 root）
│   ├── index.html         # 管理台 HTML 模板
│   ├── public/            # 不参与打包的静态资源（Mo.png / favicon.ico）
│   └── src/               # Vue3 管理台源码（App.vue / main.js / router / views）
│       ├── api/http.js    # 统一请求层（带 token、401 回调、错误包装、data 解包）
│       ├── composables/   # 组合式函数（外观、断点、登录检查、列表缓存、回前台刷新）
│       ├── constants/table.js # 表格统一文案（空状态 / 取消排序）
│       ├── styles/        # 全局样式（liquid-glass 主题变量、appearance 动效、page 分区页骨架）
│       └── views/settings/    # 设置子页（appearance.vue 外观、security.vue 安全）
├── scripts/
│   ├── backup.js          # 离线 Redis 备份 / 还原（写入 .mzb 兼容旧 .json）
│   ├── backupFiles.js     # 备份文件名清洗 / 列表 / 解析 / 裁剪 / 重名后缀
│   ├── backupJson.js      # 旧版 JSON 备份解析与字符串感知的逗号修复
│   ├── backup-tool.js     # 命令行工具：inspect / dump / pack / verify / convert
│   └── mzb.js             # MZB 二进制格式编解码（CRC32 + XOR 混淆）
├── server/
│   ├── index.js           # Express 入口（监听 0.0.0.0，端口取自 login.yaml）
│   ├── router/            # /api 路由（index / auth / about / xiuxian）
│   ├── controllers/       # 路由对应的业务实现
│   ├── utils/xiuxianActive.js # 活跃分析：多区间趋势、昨日新增
│   └── static/            # 【构建产物目录】Vue3 管理台打包输出
├── tools/
│   └── translateChinaNum.js # 中文数字转阿拉伯数字（群管解析禁言时长）
├── guoba.support.js       # 锅巴面板对接入口
├── index.js               # 插件入口
├── package.json           # 依赖、版本号、#Config/#Redis 别名
└── vite.config.js         # 管理台构建配置（root: web，outDir: ../server/static）
```

## .github/ —— PR 检查

`.github/workflows/format-check.yml` 只在 `pull_request` 事件触发 权限只有 `contents: read` 同一个 PR 再推送会取消上一轮未结束的检查
两个 job 都在 Ubuntu 上运行 用 Node 24 与 pnpm 11.7.0：

| job | 名称 | 做什么 |
| --- | --- | --- |
| `format-check` | Prettier | 检出代码后直接跑 `pnpm dlx prettier@3.9.10 --check .` 不安装项目依赖 格式不对就失败 后面的 `build` 不会执行 |
| `build` | CD - 构建 | 需要 `format-check` 通过 再执行 `pnpm install --no-frozen-lockfile --ignore-scripts` 与 `pnpm build` 验证管理台能构建 |

仓库不提交 pnpm 锁文件（`pnpm-lock.yaml` 在 `.gitignore` 里） 工作流因此固定 Prettier 版本 只装格式化工具一个包
本地对应命令是 `pnpm format`（写入格式化）与 `pnpm format:check`（只检查） 提交 PR 前先自检

## 根目录文件

| 文件 | 作用 |
| --- | --- |
| `index.js` | 插件入口 先启动内置服务器 再递归扫描 `apps/**/*.js` 注册全部指令模块 |
| `guoba.support.js` | 只做一件事：`export { supportGuoba } from "./guoba/index.js"` 供锅巴面板调用 |
| `web/index.html` | 管理台的 HTML 模板（Vite 的入口） 标题为「魔族陌 - MozuAdmin」 |
| `vite.config.js` | 管理台构建配置：`root: 'web'` `outDir: '../server/static'` `emptyOutDir: true` |
| `package.json` | 依赖清单 `version` 版本号 `imports` 别名 |
| `.github/workflows/format-check.yml` | PR 的 Prettier 格式检查与构建 见上文「.github/ —— PR 检查」 |
| `web/public/` | 不参与打包的静态资源：`Mo.png` `favicon.ico` 由 `server/index.js` 另挂一个 `express.static` 对外提供（`vite.config.js` 里 `copyPublicDir: false` 构建不会复制它） |
| `.prettierrc` / `.prettierignore` | 代码格式化配置：无分号 单引号 `printWidth: 120` `arrowParens: "always"` `trailingComma: "none"` 提交前跑 `pnpm format` PR 工作流会跑同一套检查 |
| `LICENSE` / `README.md` | GPL-3.0-or-later 许可 项目说明 |

### 入口 index.js 做了什么

读源码可以分成四步：

1. `await import('./server/index.js')`：启动内置 Express 服务器
 这一步包在 `try/catch` 里 失败只会打印「服务器启动失败」 插件其它功能不受影响
2. 递归读取 `apps` 目录 过滤出所有 `.js` 文件
3. 用 `Promise.allSettled` 并行 `import` 每个文件
 某个文件报错时打印「载入插件错误：<文件路径>」并附上原始错误 然后继续加载其它文件
4. 按文件名匹配导出（`key.toLowerCase() === appName.toLowerCase()` 匹配不到就取第一个导出） 最后打印带版本号的载入横幅并 `export { apps }`

版本号来自 `model/Config/Version.js` 的 `Version.Plugin_Version` 它直接读取 `package.json` 的 `version` 字段
`Version.Plugin_Name` 则取插件目录名 所以把仓库克隆成别的目录名 更新指令里的插件名也会跟着变

### #Config 与 #Redis 别名

`package.json` 里声明了两个 subpath imports 源码里到处都在用：

```json
"imports": {
  "#Config": "./model/Config/Config.js",
  "#Redis": "./lib/Redis.js"
}
```

| 别名 | 真实路径 | 用途 |
| --- | --- | --- |
| `#Config` | `./model/Config/Config.js` | 读写 `config/` 下的 yaml 配置 |
| `#Redis` | `./lib/Redis.js` | 共用一个 ioredis 连接 |

因此新增模块时 推荐统一写 `import Config from "#Config"` 而不是写一长串相对路径

## apps/ —— 指令层

每个文件导出若干继承 `plugin` 的类 `super()` 里声明名字 事件 优先级和 `rule` 正则 命中后调用对应的 `fnc`
当前目录：

| 路径 | 类 / 功能 |
| --- | --- |
| `apps/xiuxian/xiuxian.js` | 修仙总入口 只做适配器与黑白名单校验 会去掉指令首尾的 @ 标签（标签与指令之间允许空白） 排除 @ 机器人自己 再把正文交给 `model/xiuxian/tools/xiuxianText.js` |
| `apps/xiuxian/help.js` | `#修仙帮助` |
| `apps/xiuxian/backup.js` | 修仙备份 / 还原 + 一个 cron 定时备份 task |
| `apps/xiuxian/title.js` | 排行榜称号定时发放与过期清理 |
| `apps/interface.js` | QQBot 接口补充（群信息缓存 禁言 入群申请等） |
| `apps/update.js` | 更新插件与查看更新日志 |
| `apps/example/fayan.js` | 发言统计 |
| `apps/example/like.js` | 定时点赞：只有 `task`（按 cron 给目标 QQ 点赞） 没有 `rule` |
| `apps/example/makeMessage.js` | 伪造聊天 |
| `apps/example/chosenOne.js` | 天选之人：随机抽一个群成员禁言几秒 `self_add_rate` 为 0–100 的数字 控制发起人自己中招的概率（插件名就叫「天选之人」 原文件名为 `whois.js`） |
| `apps/groupAdmin/groupAdmin.js` | 官机群管：`#禁言` / `#解禁` / `#撤回` / `#针对撤回`（`#取消针对撤回`）/ `#解除全部禁言` / `#踢`（`#踢黑`） |
| `apps/groupAdmin/message.js` | 不是 `plugin` 子类 只在文件顶层挂一个 `Bot.on('message')`：开着群管时把每条 QQBot 群消息的 `msg_idx` 与 `message_id` 写进 Redis 给 `#撤回` 用 zset 每群只保留最近 2000 条 |
| `apps/groupAdmin/recallMessage.js` | 同样不是 `plugin` 子类 只挂 `Bot.on('message')`：开着群管时检查发信人是否在本群 `recallSbMsg` 名单里 命中就立刻撤回这条消息 |

::: tip 怎么加新模块
完整流程见 [新增功能模块](/develop/module)
:::

## lib/ —— 基础能力

| 文件 | 说明 |
| --- | --- |
| `protocol.js` | 导出 `mqqapi`（生成 `mqqapi://aio/inlinecmd` 点击指令文本） `laTex`（彩色文本） `qagent`（@ 某人） `forceSharp` 开启时会给按钮与帮助文本里的指令加 `/` 前缀（云崽会把 `/` 自动转换成 `#`） |
| `Redis.js` | 用 `config/config/*/Redis.yaml` 里的 host / port / db 等参数创建 ioredis 实例并默认导出 库号会解析并限制在 0–15 非法值回退 DB0 且非 0 或非法时会打印 `[Mozu-Plugin][Redis]` 警告 另挂 `error` 事件监听把连接错误打成日志 |
| `panelAuth.js` | 管理台登录令牌与限流阈值的唯一出处：`TOKEN_TTL` `MAX_PASSWORD_ATTEMPTS` `MAX_CODE_ATTEMPTS` 都从 `config/panel/config/auth.yaml` 的 `token_ttl` / `max_password_attempts` / `max_code_attempts` 读取（默认 7 天 / 10 / 5 其中验证码次数必须是正整数） 另有 `tokenKey()`（Redis 键 `Mozu:panel:token:<token>`） `getBearerToken()` `isTokenValid()` `revokeToken()` `revokeAllTokens()` |
| `password.js` | 管理台密码哈希与校验：`hashPassword()` 生成带随机盐的 `scrypt$...` 哈希 `verifyPassword()` 兼容 scrypt 旧 SHA-256 摘要 明文与 `plain:` 前缀 `needsRehash()` 判断登录后是否需要迁移 |
| `TwoFactorAuth.js` | 基于 speakeasy 的 TOTP：`generateSecret()` 生成密钥与 otpauth 链接 `verifyToken()` 校验验证码 |

## model/ —— 业务逻辑

| 路径 | 说明 |
| --- | --- |
| `Config/Config.js` | 配置中心 启动时把 `config/<目录>/default/*.yaml` 复制到同级的 `config/` 目录 并用 chokidar 监听改动 目录列表由 `dirCfgNames` **自动扫描**得出（`config/` 下凡是带 `default/` 或 `config/` 的子目录都算 按名字排序 跳过 `.` 开头的目录） 可用 `Config.example.fayan` `Config.xiuxian.setting` 这种「`Config.<组名>.<文件名>`」代理方式直接读某个 yaml 默认值与用户值逐层递归合并 `modify()` 会校验目录 文件名与键路径 `reload()` 可在重置配置后重挂监听与缓存 |
| `Config/YamlReader.js` | 基于 `yaml` 包的读写封装 提供 `get / set / delete / addIn / jsonData` 解析出语法错误时会抛出带文件路径的错误 不再当成空文档继续 |
| `Config/Version.js` | 导出 `Plugin_Path` `Plugin_Name` `Plugin_Version` `Plugin_pkg` |
| `QQBot/interface.js` | `QQBotApi` 类：把 `GET/POST/DELETE /v2/…` 这组请求（机器人详情 用户信息 分享链接 群信息 机器人状态 群成员列表/信息 入群申请 入群审批 撤回消息 禁言列表 禁言 踢人）封装成方法 并导出 `stripSelfPrefix()` 与 `resolveRawGroupId()` `apps/groupAdmin/` 与 `apps/example/chosenOne.js` 直接 `new` 它 **不受 `config.interface.enable` 影响** 群成员列表翻页之间会自己等 1 秒且最多 100 页 审批会自动匹配 `join_request_id` 撤回按 10 条一批 批间等 10 毫秒 每条请求都会 await 且对 429 最多重试 3 次 |
| `groupAdmin/common.js` | `checkPermission(e, permission, role, isReply)`：同时校验操作者（主人 / 群主 / 群管）与机器人（是否群管理）权限 失败时直接回复原因 |
| `groupAdmin/groupAdmin.js` | `GroupAdmin` 类：`getMuteList()` 读群禁言列表 `muteMembers(members)` 批量禁言（`time` 为 0 即解禁） `kickMembers(members, addBlack)` 批量踢人（成员可传 openid 数组 也可传 `{ member_openid }` 对象数组 内部会先取出 openid） `recallMsg(...ids)` 批量撤回 |
| `ai/openai.js` | `aiAuditText()`：把用户文本丢给 OpenAI 兼容接口判断是否违规 |
| `xiuxian/xiuxian.js` | 修仙核心：境界突破 修炼开采 闭关 切磋 双修 妖兽 秘境 储物袋 宗门 排行榜等 另含 `rebindId()` `swapBindings()` 与原子 Lua 命令 `xiuxianRebindId` 处理 `换绑ID` 的映射校验和改写 |
| `xiuxian/tools/xiuxianText.js` | 指令文案层 按 `commandHandlers` 与 `prefixHandlers` 分发并拼装 Markdown 由 `model/xiuxian/index.js` 统一 re-export 外部只从 `index.js` 引入 |
| `xiuxian/button.js` | 拼装各种按钮组 |
| `xiuxian/help.js` / `RegExp.js` | 指令清单与指令正则 |

## tools/ —— 独立小工具

| 文件 | 说明 |
| --- | --- |
| `translateChinaNum.js` | 把中文数字（`十` `三十` `一百二十` `两`…）转成阿拉伯数字 支持 `零一二两三四五六七八九` 与 `十百千万亿` 群管用它解析「禁言多久」 源码取自 [yenai-plugin](https://gitee.com/yeyang52/yenai-plugin)（GPL-3.0 未做修改） |

## config/ —— 配置与数据

五个子目录结构完全一致：`default/` 是随仓库发布的默认值 `config/` 是运行时自动生成 被 `.gitignore` 忽略的用户配置
读取路径就是 `<组名>.<文件名>` 例如 `Config.example.fayan`

::: tip 目录不是写死的
`Config.js` 的 `dirCfgNames` 是个 getter 每次扫 `config/` 下的子目录 只要有 `default/` 或 `config/` 就纳入（按名字排序 跳过 `.` 开头的）
所以新增一组配置只要建目录 不用回代码里登记 这也是 2026-11 那次重构去掉手写数组的原因
:::

| 目录 | 内容 |
| --- | --- |
| `config/config/default/` | `Redis.yaml` `interface.yaml` `openai.yaml` |
| `config/example/default/` | `fayan.yaml` `like.yaml` `makeMessage.yaml` `chosenOne.yaml`（原 `whois.yaml`） |
| `config/groupAdmin/default/` | `setting.yaml`：群管 `enable` `priority`（面板分组「官机群管」） |
| `config/panel/default/` | `login.yaml`：管理台 `host` `port` `password` `totp` `trustProxy` `auth.yaml`：令牌有效期与限流阈值 |
| `config/xiuxian/default/` | 修仙 8 个数据文件 详见 [修仙数据扩展](/develop/xiuxian-data) |

::: warning 不要直接改 default
`default/` 里改了不会立刻覆盖已有的用户配置 两边容易不一致
要改默认值就同时改 `default/` 和 `config/` 或者删掉 `config/` 下的对应文件让它重新复制
:::

## guoba/ —— 锅巴面板

| 文件 | 说明 |
| --- | --- |
| `guoba/index.js` | `supportGuoba()` 返回 `{ pluginInfo, configInfo }` |
| `guoba/pluginInfo.js` | 面板名片：插件名 标题「魔族陌插件（Mozu-Plugin）」 作者 仓库地址 图标 |
| `guoba/configInfo.js` | 汇总 `schemas` `actions` `getConfigData` `setConfigData` |
| `guoba/schemas/*.js` | 按面板分组拆的 schema 文件（`Redis.js` `panel.js` `xiuxian.js` `groupAdmin.js` `example.js` `openai.js` `interface.js`） 字段名形如 `example.fayan.enable` `example.chosenOne.enable` `xiuxian.setting.enable` |

配置面板的用法见 [锅巴面板配置](/config/guoba)

## scripts/ —— 离线脚本

`scripts/backup.js` 是通用的 Redis 备份 / 还原工具 **只认 `Mozu:` 前缀的键**：`backupKeys(pattern, file)` 用 `scanStream` 遍历匹配的键 按 string / hash / list / set / zset 分别取值 写成 `.mzb` 二进制（pattern 不以 `Mozu:` 开头会告警并返回 `null` 扫描到的非 `Mozu:` 键也会被过滤掉）
`restoreKeys(file, options)` 反向写回 `pattern` 默认是 `Mozu:*` 非法 pattern 与备份文件里带非 `Mozu:` 前缀或不匹配本次 pattern 的 key 都会被拒绝 开启 `purge` 时清理的是「匹配 pattern 带 `Mozu:` 前缀 又不在备份里」的键——**云崽自身的 Redis 键不会被删**
读文件时先看魔数 是 `MOZUBK` 就走 MZB 解码 否则按旧版 JSON 数组解析 所以旧备份仍能直接还原 还原前会校验记录类型 值格式 记录数 TTL 与 key 是否匹配 空备份直接拒绝
`options.safetyBackupFile` 有值时先在写入前把当前 `pattern` 数据另存为一份备份 生成失败会中止还原 已被业务层的统一流程调用
修仙备份模块就是调它来处理 `Mozu:xiuxian:*` 的 还原时显式传 `{ purge: true, pattern: 'Mozu:xiuxian:*', safetyBackupFile }`

| 文件 | 说明 |
| --- | --- |
| `scripts/backup.js` | Redis 键与 `.mzb` / 旧版 `.json` 之间的转换 导出 `backupKeys` / `restoreKeys` 写入用独占创建 备份与还原都会校验 key 前缀与 pattern |
| `scripts/backupFiles.js` | `safeBackupName()` 清洗文件名（去掉开头的点与结尾空格） `resolveUniqueBackupName()` 为重名文件追加 `-2` 等后缀 `listBackupFiles()` 按修改时间列目录 `resolveBackupFile()` 解析文件名 `pruneBackupFiles()` 按修改时间保留最近 N 个 |
| `scripts/backupJson.js` | 旧版 JSON 备份解析：补齐外层数组括号 在字符串外修复多余逗号 空内容与非法 JSON 会抛出清晰错误 供 `backup.js` 与 `backup-tool.js` 共用 |
| `scripts/mzb.js` | MZB v1 格式：24 字节头 `MOZUBK` + varuint 记录 + 16 字节尾（CRC32 记录数 `MZEND`） xorshift32 密钥流做 XOR 混淆 只依赖 `node:fs` / `node:stream` / `node:crypto` 写入文件时支持独占创建 6 字节 nonce 会归一化 |
| `scripts/backup-tool.js` | 不连 Redis 的命令行工具 支持 `inspect` / `dump` / `pack` / `verify` / `convert` 用 `pnpm backup:tool` 调用 说明见[更新与卸载](/guide/update#备份文件工具) |

## server/ —— Express 后端

| 路径 | 说明 |
| --- | --- |
| `server/index.js` | 创建 Express 实例 挂载 `/api` 路由与**两个**静态目录（`server/static` 与 `web/public`） 读取 `login.yaml` 的 `port`（默认 `11451`）后监听 `0.0.0.0` 端口被占用 权限不足等错误会打印排查提示 |
| `server/router/` | `index.js` 汇总 另有 `auth.js` `about.js` `xiuxian.js` |
| `server/controllers/` | `authController` `aboutController` `xiuxianController` 真正的业务实现 |
| `server/static/` | **构建产物目录** 由 `pnpm build` 生成 不用手改 |

管理台相关说明见 [内置管理台](/webui/) 与 [部署与安全](/webui/security)

## web/src/ —— Vue3 管理台源码

前端整体位于 `web/`：`web/index.html` 是 Vite 入口 `web/public/` 放不参与打包的静态资源 源码在 `web/src/`
`main.js` 挂载应用 `App.vue` 是外壳 `router/index.js` 用 hash 路由组织页面 并有一个 `beforeEach` 守卫：没有 `localStorage.token` 就跳登录页
页面都在 `web/src/views/`：

| 页面 | 路径 |
| --- | --- |
| 登录 | `web/src/views/login.vue` |
| 首页 | `web/src/views/index.vue` |
| 修仙 | `web/src/views/xiuxian.vue` 子页 `home` / `backup` / `config` / `cdk` / `player` / `sect` |
| 设置 | `web/src/views/settings.vue`（外壳 默认跳到 `appearance`） 子页 `settings/appearance.vue`（外观） `settings/security.vue`（安全） |
| 关于 | `web/src/views/about.vue` |

请求与状态现在都收进了公共层：

| 文件 | 作用 |
| --- | --- |
| `web/src/api/http.js` | 唯一的请求出口：`request()` 解包 `data` `requestRaw()` 返回完整响应体 自动带 token 401 时清 token 并交给 `main.js` 注册的回调 其它失败抛 `ApiError`（带 `code` / `status`） |
| `web/src/composables/useAuthGuard.js` | 页面级登录检查 `ensureAuth()`：没 token 就提示「请先登录」并跳 `/login` |
| `web/src/composables/useMobile.js` | 768px 断点判断 `App.vue` 用它自动收起侧边栏 各页用它切换移动端布局 |
| `web/src/composables/useSessionCache.js` | 把列表缓存进 `sessionStorage`（默认 5 分钟） 切回来时先显示缓存再请求 |
| `web/src/composables/useVisibilityRefresh.js` | 标签页重新可见时刷新数据 |
| `web/src/constants/table.js` | `createTableLocale()`：统一表格空状态与「取消排序」文案 |
| `web/src/styles/page.css` | 分区页通用骨架与移动端样式（原 `settings.css`） |

外观偏好由 `web/src/composables/useAppearance.js` 统一管理 存在 `localStorage` 的 `mozu:panel:appearance:v1`
主题变量写进 `liquid-glass.css` 的 `--lg-*` 动效强弱由 `appearance.css` 里的 `data-motion` 规则控制 这两处都不经过后端

路由守卫除了「无 token 跳登录页」 还会把**已登录却访问 `/login`** 的用户直接送到 `/xiuxian`——早期版本这里回跳来源路径 从根路径进来时会来回弹 形成重定向循环
token 过期不再由每个页面各自判断：`main.js` 给 `http.js` 注册了 401 回调 统一清 token 提示并回登录页

改完前端需要重新执行 `pnpm build` 产物会覆盖 `server/static` 刷新页面即可看到效果
