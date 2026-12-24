# 更新与卸载

更新有两种方式：在群里发指令（走云崽自带的更新模块） 或者进插件目录手动 `git pull`
卸载更简单 删目录 + 清理 Redis 数据即可 —— 但要先看清楚哪些东西在 Redis 里

## 升级前先看

2.0.0 是带破坏性变更的主版本升级 拉代码前请先迁移旧版 `.json` 备份 再确认下面三条历史注意点

::: danger 2.0.0：旧版 JSON 备份不再兼容
- 2.0.0 只认 `.mzb` 备份 存量 `.json` 不会出现在 `#修仙备份还原` 或管理台的备份列表里 不能还原 不计入 `maxBackupFile` 的保留数量 不会自动迁移或删除
- `scripts/backupJson.js` 已删除 `pnpm backup:tool` 只剩 `inspect` / `dump` / `verify` `pack` 与 `convert` 已移除 升级后无法在 2.0.0 里转换旧 `.json`
- 旧 `.json` 仍原样留在 `backup/xiuxian/` 目录 确认不需要可以手动删除
- 已有的 `.mzb` 备份不受影响 MZB 格式与读取逻辑没有变化 1.3.0 生成的 `.mzb` 照常可用
- 升级前请留在 1.3.0（或带 `convert` 的旧版源码）完成转换 已经升级的用户要用旧版 1.3.0 源码里的工具转
:::

### 升级前迁移旧 JSON 备份

在 `1.3.0`（或带 `convert` 的旧版源码）的插件目录里完成 先别 `git pull`：

1. 确认工具还是 1.3.0 的：`pnpm backup:tool --help` 的用法里能看到 `convert`
2. 批量转换 两种写法二选一 想先保留源文件就用第一种：

   ```sh
   # 方式一 先保留源 .json 校验通过后再自己删
   pnpm backup:tool convert backup/xiuxian

   # 方式二 转换成功后直接删源 .json
   pnpm backup:tool convert backup/xiuxian --delete
   ```

   旧工具遇到已存在的同名 `.mzb` 会跳过 源 `.json` 也不会删 要覆盖可加 `--force`
   转换失败不会删源文件

3. 对每个新生成的 `.mzb` 做完整性校验 全部通过再升级：

   ```sh
   pnpm backup:tool verify backup/xiuxian/<文件名>.mzb
   ```

4. 按[手动更新](/guide/update#手动更新)拉代码 重装依赖并重启

已经升级到 2.0.0 的用户：2.0.0 里已没有 `convert` 与 `pack` 需要另取一份完整的 1.3.0 源码
2.0.0 前最后一个 1.3.0 提交是 `d9d47c0` 可以 `git clone https://github.com/MozuGit/Mozu-Plugin.git mozu-1.3.0` 后 `git -C mozu-1.3.0 checkout d9d47c0`
在它的目录里用旧版工具转换 2.0.0 的备份目录 例如 `pnpm backup:tool convert <2.0.0 插件目录>/backup/xiuxian --delete` 再用 `pnpm backup:tool verify <2.0.0 插件目录>/backup/xiuxian/<文件名>.mzb` 校验 生成的 `.mzb` 2.0.0 即可识别
旧 `.json` 也可以在升级前用 1.3.0 的 `#修仙备份还原 <文件名>` 还原 再发一次 `#修仙备份` 重新生成 `.mzb` 注意还原会全量覆盖 丢掉这份快照之后的新数据

2026-12-16 与 2026-12-22 两轮改动里的三条也别忘了 拉代码前逐项确认：

| 事项 | 升级前要做什么 |
| --- | --- |
| Redis 库号开始真正生效 | 旧版本把库号参数传错了 一直连 DB0 新版本会按 `Redis.yaml` 的 `database` 选库 如果这一项原本不是 0 请先改回 0 再启动 或者先把原 DB0 里的 `Mozu:*` 数据迁移到目标库 否则启动后会看到「数据全没了」 日志里也会打印当前连的是 DB 几以及旧版本忽略配置的提醒 |
| 管理台密码协议改为 scrypt | 升级后强制刷新一次旧登录页 旧缓存页面提交的 SHA-256 摘要会被当成错误密码 如果 `login.yaml` 里手写的明文恰好是 64 位纯十六进制 要改写成 `plain:<密码>` 否则会被当作旧摘要 第一次成功登录后旧的明文或摘要会自动改写成 scrypt |
| 天选之人 `self_add_rate` 改为数字（2026-12-22） | 旧版这个字段是布尔开关 旧配置里的 `true` / `false` 不会自动迁移成数字 在新判定里分别被当作 `1` / `0` 参与比较 发起人中招概率只剩约 1.5% / 0.5% 升级后请手动把 `config/example/config/chosenOne.yaml` 里的 `self_add_rate` 改成 0–100 的数字 新默认 `50` 约五成 想接近旧版 `true` 的约三成可以填 `30` 注意 `0` 也仍有约 0.5% 不是彻底关闭 详见 [天选之人](/feature/chosenOne) |

前两条只在之前配置偏离默认值时才会遇到 平时不用额外操作 但配置了非 0 库号或手写 64 位十六进制密码的情况必须提前处理
第三条是老用户最容易忽略的：`config/example/config/chosenOne.yaml` 不会被升级覆盖 如果里面还是旧默认的 `self_add_rate: true` 升级后发起人中招概率会从旧版约三成掉到约 1.5% `false` 则从完全关闭变成约 0.5% 两种旧布尔值都不会自动迁移 请手动改成数字
面板密码的更细节说明见 [部署与安全](/webui/security) 与 [配置文件说明](/config/files)

## 用指令更新

`apps/update.js` 注册了两条规则 事件都是 `message` 优先级 `1145`：

| 指令 | 作用 | 权限 |
| --- | --- | --- |
| `#魔族陌更新` `#魔族陌插件更新` `#Mozu-Plugin更新` `#Mozu-Plugin插件更新` | 拉取最新代码并更新插件 | 仅主人（非主人静默返回 没有任何提示） |
| `#更新Mozu-Plugin` `#更新推送` `#更新Mozu-Plugin插件` | 同上 另一种写法 | 仅主人 |
| `#强制更新Mozu-Plugin` `#强制更新推送` | 带 `强制` 字样的变体 | 仅主人 |
| `#魔族陌更新日志` `#魔族陌插件更新日志` `#Mozu-Plugin更新日志` | 查看更新日志 | 无主人校验 任何人都能触发 |

细节说明：

- 两条更新规则的正则分别是
  `^#*(魔族陌|插件名)(插件)?(强制)?更新$` 与 `^#*(强制)?更新(推送|插件名)(插件)?$`
  其中「插件名」是 `Version.Plugin_Name` 也就是**插件根目录的文件夹名**
目录叫 `Mozu-Plugin` 时上面这些写法才成立
改了目录名 指令里的名字要一起改
`^#*` 表示开头的 `#` 可以有任意多个 也可以一个都没有
- `强制` 只是被拼进改写后的消息里（例如 `#强制更新Mozu-Plugin`） 具体行为由云崽的更新模块决定
- 更新逻辑本身不是本插件实现的：它会尝试加载云崽根目录的 `other/update.js` 失败再退到 `system/apps/update.ts`
 两个都拿不到时 启动日志会打印
  `[Mozu-Plugin]未获取到更新js 更新功能 将无法使用` 这时只能用下面的手动方式更新
- 更新日志那条规则没有主人校验 但它同样依赖云崽的更新模块能识别到这个插件 否则不会有回复

更新完成后通常还要做两件事：**重新装依赖**（版本更新可能引入新依赖）和**重启云崽**

## 手动更新

```sh
cd ./plugins/Mozu-Plugin
git pull
pnpm install
```

然后重启 Yunzai 看到新的载入横幅即完成

::: tip 换不了源的机器
GitHub 拉不动就先换 `origin` 再拉 具体命令见[安装](/guide/install#换源安装)
:::

::: warning 哪些改动需要重启
配置文件的**数值**改动是热生效的（`model/Config/Config.js` 用 chokidar 监听 YAML 文件变化）
但下面这几项在锅巴面板的说明里都标了「修改后需要重启才能生效」：Redis 连接配置 管理台 `host`/`port`/`trustProxy` 修仙指令优先级 修仙定时备份 cron 修仙 `forceSharp`
插件代码本身（`apps/` `model/`）更新后也必须重启
:::

::: tip 升级不会覆盖你的配置和备份文件
`.gitignore` 忽略了 `/config/*/config` 和 `/backup/*` `git pull` 不会动这两处 旧版 `.json` 备份也还在原地 只是 2.0.0 不再识别 迁移办法见[升级前先看](/guide/update#升级前先看)
版本升级新增的配置项也不用手动补：读取配置时会把 `default/` 的值和 `config/` 的用户值逐层递归合并 用户值优先 新字段直接取 `default/` 里的默认值
但**已有字段的类型或含义变化不会自动迁移**：例如 `self_add_rate` 从布尔改成数字 见[升级前先看](/guide/update#升级前先看)
:::

## 卸载

按顺序做三步：**先备份 再删目录 最后清 Redis**

1. **备份数据**（可选但强烈建议）：在群里发 `#修仙备份` 生成一份 `.mzb` 快照 文件落在 `backup/xiuxian/` 下 卸载前把该目录里的 `.mzb` 一起拷走 2.0.0 已不识别旧版 `.json` 想带走旧备份请按[升级前先看](/guide/update#升级前先看)里的旧版工具说明转成 `.mzb`
2. **删除插件目录**：

   ```sh
   rm -rf ./plugins/Mozu-Plugin
   ```

3. **清理 Redis 数据**：插件所有键都以 `Mozu:` 开头 先看一眼再删：

   ```sh
   # 先列出键，确认没有别的东西在用同一前缀
   redis-cli --scan --pattern "Mozu:*"

   # 确认无误后再删
   redis-cli --scan --pattern "Mozu:*" | xargs -r redis-cli del
   ```

4. **重启 Yunzai**
 管理台监听的端口（默认 `11451`）会随进程一起释放 锅巴面板里的插件条目也会消失

各键的归属 方便你有选择地删：

| 键 / 前缀 | 内容 |
| --- | --- |
| `Mozu:xiuxian:*` | 修仙玩家信息 背包 宗门 CDK 称号 OpenID 映射等 |
| `Mozu:xiuxian:lock:*` | 兑换码生成 / 删除 / 使用的 Redis 互斥锁 运行期间带 5 秒过期 用完即删 不会长期保留 |
| `Mozu:msg:*` `Mozu:username` | 发言统计的日/周/月榜数据与昵称缓存 |
| `Mozu:groupinfo:*` `Mozu:groupbotstate:*` | QQBot 接口缓存的群信息与机器人状态（带 1 小时过期） |
| `Mozu:groupAdmin:*` | 群管的 `#撤回` 消息记录与「针对撤回」名单 其中 `message_id` zset 每群只保留最近 2000 条 `message_id_map` hash 与 `recallSbMsg` set 仍不带过期时间也不自动清理 |
| `Mozu:remote-ip` | 管理台探测到的公网 IP 缓存（24 小时过期） |
| `Mozu:panel:*` | 管理台登录令牌（`Mozu:panel:token:<token>` 有效期由 `config/panel/config/auth.yaml` 的 `token_ttl` 决定 默认 7 天 `-1` 为永不过期） 改密码用的验证码与尝试次数 登录限流计数等（验证码是打印在云崽日志里的 不走短信/邮件） |

配置文件（`config/config/config/` `config/xiuxian/config/` `config/panel/config/`）和备份文件都在插件目录内 跟着第 2 步一起删除

## 备份与还原

备份逻辑在 `scripts/backup.js` 机器人指令和管理台都调用它
2.0.0 起只支持 `.mzb` 二进制（Mozu Backup 格式） 旧版 `.json` 不再列出 不能还原 不计入 `maxBackupFile` 的保留数量 不会自动迁移或删除 存量文件确认不需要后可手动删除 升级前迁移见[升级前先看](/guide/update#升级前先看)

| 指令 | 说明 | 权限 |
| --- | --- | --- |
| `#修仙备份` / `#修仙备份 <文件名>` | 把 `Mozu:xiuxian:*` 全部键导出成 `backup/xiuxian/<文件名或时间戳>.mzb` 不写文件名就用 `年-月-日_时-分`（分隔符是短横 避免冒号在 Windows 文件名里非法） 自定义文件名会先经过 `safeBackupName()` 清洗 并强制换成 `.mzb` 后缀 同名时自动追加 `-2` `-3` 等后缀 不覆盖旧文件 | 主人 + `QQBot` 适配器 + 修仙开关打开 + 群黑白名单通过 |
| `#修仙备份还原` | 不带文件名时列出 `backup/xiuxian/` 下可还原的 `.mzb` 备份（带点击按钮） 最多列 `maxBackupFile` 个（该值为 0 时不限制） 旧版 `.json` 不在列表里 | 同上 |
| `#修仙备份还原 <文件名>` | 用指定 `.mzb` 文件还原 文件名可以不带 `.mzb` 后缀 也可以写 `.mzb` 后缀 旧版 `.json` 文件名不再识别（会提示「文件不存在」并列出可用备份） 还原前自动生成 `pre-restore-<时间>.mzb` 安全快照 再走全量还原：`Mozu:xiuxian:*` 中不在备份里的键会被清理 空备份 非法 key 或损坏记录会被拒绝 | 同上 |

`还原` 两个字要紧跟 `修仙备份` 不能写成 `#修仙备份 还原...`
其它要点：

- **定时备份**：`apps/xiuxian/backup.js` 注册了一条 task cron 取自 `Config.xiuxian.setting.cronBackup` 默认值 `0 0 * * * *`（六段式：秒 分 时 日 月 周 即每小时整点）
 执行成功会打印 `[魔族陌修仙] 定时备份成功`
- **文件上限**：`Config.xiuxian.setting.maxBackupFile` 默认 `10` 超出后按文件修改时间删掉最旧的 保留数量只统计 `.mzb`（含 `pre-restore-*` 安全快照） 旧版 `.json` 不计入 也不会被删除 备份清单里同样只列最近的这个数量
- **重名不覆盖**：手动备份 定时备份与管理台备份都会调用 `resolveUniqueBackupName()` 同名文件存在时依次尝试 `-2` `-3` 后缀 写出层还用了独占创建 防止并发时互相覆盖
- **还原前自动安全快照**：群指令与管理台在还原前都会先生成 `pre-restore-<时间>.mzb` 并把路径作为 `safetyBackupFile` 传给 `restoreKeys()` 快照生成失败就中止还原 还原过程中失败时快照会保留 回复与接口响应里会标出文件名 快照同样占 `maxBackupFile` 的名额
- **目录会自动创建**：`backupKeys()` 写出前会 `mkdirSync(path.dirname(outputFile), { recursive: true })` 手工删掉 `backup/` 目录后不需要自己重建 直接发备份指令即可
- **备份格式**：MZB v1 是个二进制容器 头部 24 字节（`MOZUBK` 魔数 版本 `1` 标志位 毫秒时间戳与 6 字节混淆盐） 中间是按 `key / type / ttl / value` 排列的记录 尾部 16 字节（payload 的 CRC32 记录数与 `MZEND` 结束标记）
 写入时默认对整段 payload 做 XOR 混淆 **只是为了不让备份被 `strings` 或文本编辑器直接读懂 不是加密** 拿到文件的人照样能解出明文
- **旧版 JSON 备份兼容已移除（2.0.0）**：`scripts/backupJson.js` 已删除 `restoreKeys()` 只解析 `.mzb` 2.0.0 不再支持旧版 JSON 数组 存量 `.json` 不列出 不能还原 不计入 `maxBackupFile` 不会自动迁移或删除 确认不需要后可手动删除 升级前怎么迁移见[升级前先看](/guide/update#升级前先看)
- **管理台里也能操作**：管理台的修仙备份页走 `/api/xiuxian/backup?action=getlist|backup|restore|delete` 列表同样只列 `.mzb` 效果与指令一致
- **只处理 `Mozu:` 前缀的键**：`scripts/backup.js` 顶部定义了 `const MOZU_PREFIX = 'Mozu:'` 与 `isMozuKey()` / `isMozuPattern()` 两个校验函数
 `backupKeys(pattern, outputFile)` 在 `pattern` 不以 `Mozu:` 开头时打印
  `backupKeys: 非法 pattern "…"，必须以 "Mozu:" 开头` 并返回 `null`
扫描结果与写出的每条记录还会再过滤一次前缀
- **还原的默认值与前缀校验**：`restoreKeys(backupFile, options)` 的默认参数是 `{ purge = true, pattern = 'Mozu:*', safetyBackupFile = '' }` 同样拒绝不以 `Mozu:` 开头的 `pattern`（告警后返回 `null`）
  备份文件里每条 key 还必须匹配本次传入的 `pattern` 只要有一条不以 `Mozu:` 开头或不匹配 `pattern` 整个还原都会被拒绝并打印 `必须匹配 "{pattern}"` 空备份 存在不支持的记录类型 字符串 / hash / list / set / zset 值格式错误或 TTL 非法同样会拒绝 启动还原前就会校验完
  同一份备份里出现重复 key 时按最后一条记录还原 并在日志里打印警告
- **清理范围限定在 Mozu 自己**：`purge` 阶段先扫出 `pattern` 匹配的既有键 再用 `isMozuKey(k) && !backupKeySet.has(k)` 过滤后才 `unlink` —— 只有 `Mozu:` 开头的键可能被删 **云崽自身和其它插件的 Redis 键不在处理范围内**
  （`pattern` 用默认值 `Mozu:*` 时 清理范围会覆盖整个 Mozu 命名空间
 插件内的两个调用方都显式传了 `Mozu:xiuxian:*`）
- **修仙还原会清理 `Mozu:xiuxian:*`（这是预期行为）**：`apps/xiuxian/backup.js` 与管理台的 `server/controllers/xiuxianController.js` 都显式调用 `restoreKeys(filePath, { purge: true, pattern: 'Mozu:xiuxian:*', safetyBackupFile })` 所以备份文件里没有的 `Mozu:xiuxian:*` 键会被删掉 相当于用这份快照整体覆盖当前的修仙数据

::: warning 还原依然会覆盖 Mozu 命名空间内的数据
前缀校验只是把影响范围限制在 `Mozu:` 之内 不代表还原是「合并」：修仙备份的还原会清理 `Mozu:xiuxian:*` 里不在备份文件中的键 用旧快照还原 = 回滚并丢弃此后的新数据
自动安全快照只在本轮备份里起作用 而且也计入 `maxBackupFile` 的保留数量 重要操作前仍建议另存一份当前备份（`#修仙备份` 或在管理台备份页新建一个文件）
:::

## 备份文件工具

`scripts/backup-tool.js` 是个不连 Redis 的命令行工具 2.0.0 起只认 `.mzb`
在插件目录里用 `pnpm backup:tool` 或 `node scripts/backup-tool.js` 调用 不带参数或加 `--help` 会打印用法：

| 命令 | 作用 |
| --- | --- |
| `inspect <文件>` | 看格式 创建时间 是否混淆 记录数 类型分布 带 TTL 的条数 以及 CRC32 是否通过（文件未写入校验值时显示「未启用 CRC」） |
| `dump <文件> [--pretty] [--out <文件>]` | 导出成 JSON 记录数组 不写 `--out` 就打到终端 `--pretty` 带缩进 **导出的 JSON 仅供查看 不能直接还原** |
| `verify <文件>` | 只做完整性校验：魔数 版本 CRC32 记录数与混淆数据能否解开（未写入校验值时只校验结构 记录数与混淆数据） |

```sh
pnpm backup:tool inspect backup/xiuxian/2026-01-01_00-00.mzb
pnpm backup:tool dump backup/xiuxian/2026-01-01_00-00.mzb --pretty --out backup.json
pnpm backup:tool verify backup/xiuxian/2026-01-01_00-00.mzb
```

`inspect` 会打印是否启用混淆（例如「混淆：已启用（XOR 流 随机 nonce）」） 看到「混淆」不代表文件被加密

2.0.0 已删除 `pack` 与 `convert` 执行 `pnpm backup:tool convert backup/xiuxian` 会提示 `未知命令：convert` 并打印用法
`dump` 导出的 JSON 只用于查看 不能当作备份还原 2.0.0 也没有 `pack` 可以把它打包回 `.mzb`
旧版 `.json` 交给 `inspect` / `dump` / `verify` 都会报 `[mzb] 文件头不匹配：不是 .mzb 备份文件` 并以非 0 退出码结束
升级前怎么把旧 `.json` 转成 `.mzb` 见[升级前先看](/guide/update#升级前先看)

相关页面：[常见问题](/guide/faq) [内置管理台](/webui/) [配置文件说明](/config/files)
