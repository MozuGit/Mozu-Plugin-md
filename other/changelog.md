# 更新日志

::: info 本页由作者手动维护 且只保留最新版本
这里不会自动同步 Git 提交
想了解全部改动 请直接看 [提交记录](https://github.com/MozuGit/Mozu-Plugin/commits/main) 与 [Releases](https://github.com/MozuGit/Mozu-Plugin/releases)
:::

## 当前版本

**v2.0.0**

这个值来自仓库根目录 `package.json` 的 `version` 字段
`model/Config/Version.js` 读取它并暴露为 `Version.Plugin_Version` 启动日志 管理台「关于」页用的都是同一个值
所以升级后只要 `package.json` 变了 版本号就会跟着变

## 2.0.0 的主要变化（2026-12）

`2.0.0` 包含 `1.3.0` 发布后到 2026-12 合入的全部改动：备份格式 管理台外观与群管 面板安全与数据稳定性 `换绑ID` 天选之人概率与 PR 检查
主版本从 `1.3.0` 升到 `2.0.0` 是因为备份兼容性移除 旧版 `.json` 备份在 2.0.0 已不再支持
升级流程仍是拉代码 重装依赖 重启 但下面四件事要先确认

::: danger 升级前必须先处理四件事
1. **旧版 `.json` 备份在 2.0.0 已不能还原**：2.0.0 只认 `.mzb` 旧 `.json` 不再出现在备份列表 不能被还原 也不计入 `maxBackupFile` 存量文件不会自动迁移或删除 升级前先留在 `1.3.0` 在插件目录执行 `pnpm backup:tool convert backup/xiuxian --delete` 转成 `.mzb` 再用 `pnpm backup:tool verify backup/xiuxian/<文件名>.mzb` 验证 确认通过再升级 想保留源文件可先不加 `--delete` 已经升级到 2.0.0 的用户要用旧版 `1.3.0` 源码里的工具转换 `convert` 在 2.0.0 上已不存在 详见[升级前先看](/guide/update#升级前先看)
2. **Redis 库号现在会真正生效**：旧版本忽略 `Redis.yaml` 的 `database` 一直连 DB0 如果那里填了非 0 值 升级后会切到那个库 旧数据看起来全部消失 请先把 `database` 改回 `0` 或者把原 DB0 里的 `Mozu:*` 数据迁移到目标库 再启动
3. **管理台密码协议改为 scrypt**：升级后强制刷新一次旧登录页 旧缓存页面提交的 SHA-256 摘要会被当成错误密码 手写的明文如果恰好是 64 位纯十六进制 要改写成 `plain:<密码>`
4. **天选之人 `self_add_rate` 已改成数字**：旧版的布尔开关 `true` / `false` 不会自动迁移 在新判定里分别只会按 `1` / `0` 参与比较 几乎不再触发「发起人自己中招」（约 1.5% / 0.5%） 升级后请在 `config/example/config/chosenOne.yaml` 或锅巴面板把它改成 0–100 的数字
:::

### 2026-12-23 移除旧版 JSON 备份兼容

`refactor(backup)!: 移除旧版 JSON 备份兼容` 是一次破坏性变更 版本号从 `1.3.0` 升到 `2.0.0`
备份自此只认 `.mzb` 此前对旧版 `.json` 的兼容已全部移除

| 变化 | 说明 |
| --- | --- |
| 只认 `.mzb` | `restoreKeys()` 与 `backup-tool.js` 只按 `.mzb` 解码 直接调用 `restoreKeys()` 或把非 `.mzb` 内容交给 `backup-tool` 时会报「文件头不匹配：不是 .mzb 备份文件」 从 `#修仙备份还原` 或管理台列表访问旧 `.json` 时则是「文件不存在」/ 不显示 `scripts/backupFiles.js` 的 `BACKUP_EXTENSIONS` 也只剩 `.mzb` |
| 已有 `.mzb` 不受影响 | MZB v1 的格式与解析逻辑没有变化 1.3.0 生成的 `.mzb` 备份与 `pre-restore-*` 安全快照继续能列出 校验 还原 |
| 列表与保留 | 旧 `.json` 不再出现在管理台备份列表与 `#修仙备份还原` 列表 不能被还原 也不计入 `maxBackupFile` 保留数量 也不会被自动删除 确认不需要后可手动删 |
| 删除 `backupJson.js` | 旧版 JSON 解析模块 `scripts/backupJson.js` 已删除 `restoreKeys()` 与 `backup-tool.js` 不再引用它 |
| 备份工具精简 | `pnpm backup:tool` 只剩 `inspect` / `dump` / `verify` `pack` 与 `convert` 已删除 不能再把 JSON 打包成 `.mzb` `dump` 导出的 JSON 仅供查看 不能还原 |
| 不自动迁移 | 2.0.0 会忽略存量 `.json` 它们仍留在 `backup/xiuxian/` 不会自动转换 也不会自动删除 |

升级到 2.0.0 之前先留在 `1.3.0` 完成迁移：

1. 在插件目录转换旧备份：`pnpm backup:tool convert backup/xiuxian --delete` 想先保留源文件可以暂时不加 `--delete`
2. 转换后逐个验证：`pnpm backup:tool verify backup/xiuxian/<文件名>.mzb`
3. 确认通过后再拉代码升级到 `2.0.0`

已经升级到 `2.0.0` 的用户 `convert` 已不存在 要另取一份完整的旧版 `1.3.0` 源码并用其中的备份工具转换 2.0.0 前最后一个 1.3.0 提交是 `d9d47c0` 可以 `git clone https://github.com/MozuGit/Mozu-Plugin.git mozu-1.3.0` 后 `git -C mozu-1.3.0 checkout d9d47c0`
也可以先在 `1.3.0` 里用 `#修仙备份还原 <文件名>` 还原旧 `.json` 再发一次 `#修仙备份` 重新生成 `.mzb`（还原会全量覆盖 丢掉这份快照之后的新数据）
完整步骤见[升级前先看](/guide/update#升级前先看)

### 2026-12-22 换绑ID 天选之人与 PR 检查

#### 修仙

| 变化 | 说明 |
| --- | --- |
| 新增 `换绑ID` | 主人指令 支持 `换绑ID <修仙ID> @新玩家` 把指定修仙ID 换绑给 @ 的玩家 省略修仙ID 时使用发起者自己的 ID 也支持 `换绑ID <修仙ID> <另一个修仙ID>` 互换两个修仙ID 的 QQ 绑定 |
| 两步确认 | 第一步只返回确认提示 不改数据 需要按提示发送 `确认换绑ID <修仙ID> @新玩家` 或 `确认换绑ID <修仙ID> <另一个修仙ID>` 确认时必须重新带上参数 没有待确认缓存 |
| 只改绑定 | 只交换 `Mozu:xiuxian:openid:forward` / `:reverse` 里的 QQ 与修仙ID 映射 修仙ID 下的数据保持不变 和会对调 `playerInfo` 档案并同步换绑的 `切换ID` 不同（`playerBag` / `sectInfo` 不跟着走） |
| 新玩家已有 ID | 两个绑定互换：新玩家拿到要换绑的 ID 原玩家拿到新玩家原来的 ID 新玩家没有 ID 时 原玩家的绑定被删除 下次使用会自动生成新 ID |
| 原子校验 | 新增 Lua 命令 `xiuxianRebindId` 在一次脚本里校验并写入映射 未找到该修仙ID 没有绑定记录 已经绑定在这个 QQ 映射不一致 修仙ID格式错误 未 @ 新玩家 参数格式错误或权限不足都会给出对应提示 非主人不能使用 |
| 触发正则放宽 | 修仙指令前导 @ 标签之后与末尾 @ 标签之前现在允许空白 指令末尾多打的空格也能触发 |

#### 天选之人

| 变化 | 说明 |
| --- | --- |
| 发起人概率改为数字 | `example.chosenOne.self_add_rate` 从布尔开关改为 0–100 的数字（单位 %） 默认 `50` 锅巴面板也换成 `InputNumber`（最小 0 最大 100） 判定改成 `Math.round(Math.random() * 100) <= self_add_rate` 默认 50 约五成（50.5%） 100 为必中 主人不受影响 |
| 旧值不会自动迁移 | 旧配置的 `true` / `false` 会被当作 `1` / `0` 参与比较 分别只有约 1.5% / 0.5% 的概率选中发起人 升级后请手动改成数字 `0` 也仍有约 0.5% 概率 不是彻底关闭 |

#### 代码与仓库

| 变化 | 说明 |
| --- | --- |
| PR 检查工作流 | 新增 `.github/workflows/format-check.yml` 只监听 `pull_request` `format-check` job 用 Node 24 + pnpm 11.7.0 跑 `pnpm dlx prettier@3.9.10 --check .` 通过后 `build` job 才执行 `pnpm install --no-frozen-lockfile --ignore-scripts` 与 `pnpm build` |
| 无锁文件约定 | 仓库不提交 pnpm 锁文件 工作流因此固定 Prettier 版本 不安装整套依赖也能先查格式 |

### 2026-12-16 安全加固与稳定性修复

#### 面板密码与登录

| 变化 | 说明 |
| --- | --- |
| 密码改存 scrypt | 新增 `lib/password.js` 设置页 锅巴面板与「忘记密码」写入的都是带随机盐的 `scrypt$16384$8$1$<盐>$<摘要>` 哈希 不再写 SHA-256 摘要 |
| 登录页不再前端算摘要 | 新登录页直接提交访问密码 服务端用 scrypt 校验 旧缓存页面提交的 SHA-256 摘要会被拒绝 升级后需要强制刷新一次登录页 |
| 旧格式自动迁移 | 手写的明文 旧版 SHA-256 摘要与 `plain:` 前缀仍能登录 第一次成功登录后会自动改写为 scrypt 哈希 写回失败只打警告 |
| 64 位十六进制明文 | 明文恰好是 64 位纯十六进制时写成 `plain:<密码>` 否则会被当成旧版 SHA-256 摘要 |
| 重置密码更严格 | 「忘记密码」的新密码从「非空即可」改为 6～128 位 校验通过后写入 scrypt 哈希并注销全部登录令牌 响应提示其他设备已退出登录 |
| 锅巴改密码 | `setConfigData()` 用 `hashPassword()` 写入 scrypt 哈希后调用 `revokeAllTokens()` 清空全部登录令牌 保存后需要重新登录 |
| 登录失败统一提示 | 开启两步验证后 密码错误与动态码错误合并计数 统一提示「密码或动态验证码错误」 并返回 `needTotp: true` 让前端展开动态码输入框 |
| 失败上限 | 达到 `panel.auth.max_password_attempts` 后提示「登录尝试次数过多，请60秒后重试」 TOTP 错误也计入这个数 |
| 写操作只收 POST | `/api/login` 的登录 获取验证码 重置 改密 退出只接受 POST `get_code_ttl` 仍可 GET/POST `/api/login/tfa` 的 `create` / `enable` / `delete` 只接受 POST |

#### 两步验证与限流

| 变化 | 说明 |
| --- | --- |
| 敏感操作重新验密码 | 生成 TOTP 密钥 启用或关闭两步验证都要当前访问密码 启用与关闭还要 6 位动态码 |
| TOTP 错误限流 | 启用 / 关闭时的动态码错误最多 5 次 窗口 5 分钟 键 `Mozu:panel:tfa:error:<IP>` 当前密码错误与设置页改密码共用 `Mozu:panel:password-change:error:<IP>` 的 5 次计数 |
| 会话注销 | 启用或关闭 TOTP 成功后保留当前 token 并注销其他设备 锅巴面板「强制关闭 TOTP」会注销全部 token |
| 验证码失败锁定 | 「忘记密码」验证码错误累计超过 `max_code_attempts` 会删掉验证码 并在 `Mozu:panel:code:lock:<IP>` 锁定 5 分钟 期间获取与重置都提示稍后再试 |
| 配置约束 | `max_code_attempts` 面板最小值改为 `1` 步进 `1` 非正整数读配置时回退默认 `5` 任何一步写配置失败都会返回明确错误 |

#### 数据与备份

| 变化 | 说明 |
| --- | --- |
| Redis 库号修复 | `lib/Redis.js` 把无效选项名 `database` 改成 ioredis 的 `db` 并解析 0–15 非法值回退 DB0 并打印警告 非 0 库号启动时会打印提示旧版本一直连 DB0 |
| 配置读取更稳 | `Config.js` 的默认值与用户值改为逐层递归合并 写入时校验配置目录 文件名与键路径 监听读取失败保留旧配置并打警告 `YamlReader` 解析到 YAML 语法错误会带文件路径抛出 不再当成空文档 |
| 修仙配置校验 | 修仙配置保存前的校验扩展到境界表非空 丹药 / 功法 / 秘境数组类型 灵根四档概率必须齐全 非负且总和 100 校验在写文件之前完成 重置后会重新加载缓存 |
| 备份重名 | 手动 定时与管理台备份在文件名冲突时自动追加 `-2` `-3` 等后缀 文件以独占方式创建 不再覆盖已有备份 |
| 还原安全快照 | 群指令与管理台还原前都会先生成 `pre-restore-<时间>.mzb` 安全快照 生成失败就中止还原 成功后保留并在回复或响应里给出文件名 |
| 还原更严格 | 空备份 含不匹配本次 `pattern` 的 key 记录类型 值格式或 TTL 非法的备份会被拒绝 重复 key 按最后一条还原并打警告 写入改为检查每条 pipeline 结果 |
| 备份工具 | `inspect` / `verify` 遇到未写入校验值的文件会显示「未启用 CRC」 旧版 JSON 解析与 `pack` / `convert` 在 2.0.0 已移除 只剩 `inspect` / `dump` / `verify` |
| 兑换码并发保护 | 生成 删除 使用兑换码加 Redis 互斥锁并使用 `MULTI` 原子写入使用记录与玩家奖励 抢锁超时返回「兑换码操作太频繁 请稍后再试」 |
| 群管消息索引 | `message_id` zset 每群只保留最近 2000 条 并避免同一毫秒内写入互相覆盖 `message_id_map` hash 仍会持续增长 |

#### 修仙与群管

| 变化 | 说明 |
| --- | --- |
| 随机切磋 | 抽对手前会过滤正在闭关 修为不足 5000 与仍在被切磋冷却里的玩家 主人开启 `master_no_cd` 时忽略对方冷却 胜率结算的写库与战力刷新改为等待完成 |
| 秘境探索 | 掉落池为空时自动改用另一种奖品 掉落率限制在 0–100 扣灵石与发奖改为一次 `MULTI` 事务 不会出现扣了费用却没发奖的半成功状态 |
| 数据容错 | 玩家 宗门 称号 背包 兑换码等处的 JSON 解析与字段类型校验更严 坏数据不再让整条指令崩溃 称号清理后当前佩戴称号的下标会正确修正 |
| 删除兑换码 | 修复 `删除兑换码` 从错误集合里移除成员的问题 现在会同时删除 `Mozu:xiuxian:cdks` 与对应 `cdk:<名称>` 并校验不能把别的文字当「全部」 |
| 生成兑换码 | `文本:` 后面写的字不再被当成 `通用` `强制设置` 参数 同名兑换码重新生成会覆盖旧定义并清空使用记录 |
| 群管指令 | 指令前可以先 @ 机器人 目标优先取 @ 数据 没有 @ 时也认裸 openid（QQ 号与纯数字不行） 群主 / 管理员过滤与角色识别更可靠 类型异常的消息不会再让指令抛错 |
| 禁言时长 | 单位补齐 `sec` `second` `min` `minute` `hour` `day` `week` `month` `year` 等英文全称 支持小数 时长必须大于 0 且不超过 30 天 非法或超长会直接回复错误 |
| 撤回消息 | `#撤回 3 条` 这类写法现在能触发 带数量时跳过指令自身与重复 ID 查询被回复消息时兼容多个 `msg_idx` 来源 每条撤回请求都会等待响应 429 最多重试 3 次 |
| 针对撤回 | 群指令与自动监听都统一剥离机器人前缀 自动撤回失败会写警告日志 名单为空时回复「暂无针对撤回群员」 |
| Markdown 安全 | 宗门名称 简介 审核通知 兑换码使用人 ID 等用户可控文本统一做 Markdown 转义 不再能通过名称注入 @ 或链接 普通文本模式也不再误改转义后的美元符号 |
| 标记与文本 | 修仙入口会去掉首尾的 @ 标签 被 @ 的机器人自身按「没有 @」处理 群聊中 @全体成员 不会误触发 |
| QQBot 接口 | 响应信封解包与结构兜底更完善 群成员翻页最多 100 页并能识别游标死循环 入群审批自动匹配 `join_request_id` 并把字段改为 `reject_reason` / `add_to_member_blacklist` 禁言列表统一返回 `{ members }` `e.group.is_admin` 在群主身份下也成立 |
| 示例模块 | 天选之人 发言统计等展示与发送的 ID 统一去掉机器人前缀 天选之人在成员映射为空时不再抛错 |

### 备份改为 .mzb 二进制

| 变化 | 说明 |
| --- | --- |
| 新格式 | 备份从 JSON 数组改成 MZB v1 二进制（24 字节 `MOZUBK` 头 + 记录 + CRC32 尾） 默认文件名 `<年-月-日_时-分>.mzb` |
| XOR 混淆 | payload 用 6 字节随机 nonce 生成的密钥流做 XOR **只防止 `strings` 与文本编辑器直接读懂 不是加密** 拿到文件就能用 `pnpm backup:tool dump` 解出明文 |
| 旧备份兼容（2.0.0 已移除） | 2.0.0 之前 `restoreKeys()` 先看文件头 旧版 `.json` 仍能列出并直接还原 文件名可以带后缀也可以不带 同名时优先 `.mzb` 2.0.0 起只认 `.mzb` 见 2026-12-23 小节 |
| 保留策略 | `maxBackupFile` 改成按文件修改时间保留最近 N 个 备份清单同样只列最近 N 个 2.0.0 起只统计 `.mzb` 旧版 `.json` 不计入 |
| 忽略范围 | `.gitignore` 的备份忽略范围从 `/backup/xiuxian/*` 扩大成 `/backup/*` |
| 新增工具 | 新增 `scripts/mzb.js` `scripts/backupFiles.js` `scripts/backup-tool.js` 与 `pnpm backup:tool` 脚本 2.0.0 起只保留 `inspect` / `dump` / `verify` 见[备份文件工具](/guide/update#备份文件工具) |

### 管理台

| 变化 | 说明 |
| --- | --- |
| 令牌与限流可配 | 新增 `config/panel/default/auth.yaml`：`token_ttl`（默认 `604800` 秒 `-1` 永不过期） `max_password_attempts`（默认 10） `max_code_attempts`（默认 5） 锅巴面板「魔族陌面版」分组多了「面版登录令牌」三个字段 **改后需重启** |
| 保存不再清掉 TOTP | 锅巴保存配置时如果表单没带 `totp.enabled` / `totp.secret` 会沿用当前值 此前会被清空 导致两步验证被意外关闭 |
| 外观重构 | 外观从「琉璃拟态」换成**平面配色** 三套主题：启明（浅色蓝橙）/ 星穹（浅色紫 默认）/ 霓幻（深色荧光） 背景 玻璃质感 字体三个选项被移除 强调色先是只能跟随主题 随后在 2026-12-09 连独立选择也一并移除 圆角与动效保留 |
| 外观偏好迁移 | `localStorage` 键仍是 `mozu:panel:appearance:v1` 但新代码不再写入 `version` 读取时逐个字段校验 主题 圆角 动效中不合法的字段各自回到默认值 旧版留下的 `accent` `version` 直接忽略 |
| 页面切换动画 | 顶级页面加滑入动画 兑换码 / 玩家 / 宗门 / 备份页统一交叉淡入 修掉切换时的抖动与内容区空白 |
| 登录页单列居中 | 登录页改为单列居中布局 品牌区在上 表单在下 手机端不再使用左右分栏 修掉窄屏横向溢出 |
| 关于页统一 | 关于页头部与其他顶级页面统一 加了标题与一行说明 |
| 修仙配置页改版 | 配置按「分组 → 配置行」铺开 数组 / 对象子表单点「编辑」进弹窗增删改 顶部有刷新与更新时间 底部常驻保存条显示「配置已同步 / 有未保存的修改」 |
| 兑换码页改版 | 兑换码页改成卡片网格 支持按兑换码或使用人搜索 快速筛选 排序 分页与全选本页 修改弹窗内可增删使用记录 保存前校验奖励列表 |

### 群管

| 变化 | 说明 |
| --- | --- |
| 新增 `#针对撤回` | `#针对撤回 @某人` 把成员加入本群名单 之后他发的每条消息都会被自动撤回 `#取消针对撤回 @某人` 把成员移出名单 |
| 名单存储 | Redis set `Mozu:groupAdmin:<群号>:recallSbMsg` 没有过期时间 也没有「清空名单」命令 只能逐个取消 |
| 撤回节奏 | `QQBotApi.recallMsg()` 改为 10 条一批 批间等 10 毫秒 每条请求都等待响应 429 最多重试 3 次 全部成功才返回 `true` 详见 2026-12-16 小节 |

### 命名与默认值

| 变化 | 说明 |
| --- | --- |
| 接口开关改名 | 配置注释与锅巴面板从「测试接口开关」改成「调试接口开关」 说明文字改成「添加一些API接口 方便开发者调试和测试」 模块描述改成「魔族陌:调试接口」 功能不变 |
| 群管开关改名 | `groupAdmin/default/setting.yaml` 的注释与锅巴面板标签都改成「启用官机群管」 |
| OpenAI 默认模型 | 由 `deepseek-v4-flash` 改成 `deepseek-flash` 自己填过模型名的不受影响 |

### 代码与仓库

- `model/xiuxian/index.js` 统一 re-export `xiuxianText` 外部改成 `import { RegExp, xiuxianText } from '../../model/xiuxian/index.js'`
- 新增 `apps/groupAdmin/recallMessage.js`（针对撤回的消息监听） 删除 `web/src/composables/useGlassPointer.js`（指针高光随琉璃拟态一起移除）
- 2026-12-16 新增 `lib/password.js` 并把 `lib/Redis.js` 的 ioredis 选项从 `database` 改为 `db` `scripts/backupJson.js` 已在 2.0.0 删除
- 换行统一为 LF `.vscode/settings.json` 开启保存时自动格式化 `.prettierignore` 忽略 `pnpm-lock.yaml` 与 `pnpm-workspace.yaml`

::: tip 备份升级提示
1. 2.0.0 只认 `.mzb` 升级前先在 `1.3.0` 里用 `pnpm backup:tool convert backup/xiuxian --delete` 转换旧 `.json` 再用 `pnpm backup:tool verify` 验证 详见[升级前先看](/guide/update#升级前先看)
2. `pnpm backup:tool dump` 导出的 JSON 仅供查看 不能还原
3. 还原前会自动生成 `pre-restore-*.mzb` 安全快照 它同样计入 `maxBackupFile` 的保留数量
:::

## 1.3.0 的主要变化

1.3.0 发布后又合入了一批较早的修复 重心在内置管理台的安全性上
下面记录的是这批较早合入的改动 它们已随 2.0.0 一起发布 最新的升级注意事项以上面的 2026-12-23 小节与顶部升级前提示为准

### 管理台（影响最大）

| 变化 | 说明 |
| --- | --- |
| 登录态改为 7 天过期 | token 从「Redis 集合 `Mozu:panel:token` 没有 TTL」改成独立键 `Mozu:panel:token:<token>`（写入时带 `EX` `TOKEN_TTL` 默认 7 天 现在由 `config/panel/config/auth.yaml` 的 `token_ttl` 决定） 插件启动时会 `DEL` 掉旧的集合键 从更早版本升级时需要重新登录 |
| 登录限流按 IP 记账 | 密码错误计数键由全局的 `Mozu:panel:password:error` 改为 `Mozu:panel:password:error:<IP>` 验证码尝试次数记在 `Mozu:panel:code:<IP>:count` 刷某一个 IP 不会再连累其他访客 |
| 新增 `trustProxy` | `config/panel/default/login.yaml` 新增 `trustProxy`（默认 `false`） 客户端 IP 改由 Express 的 `req.ip` 决定 不再无条件信任 `x-forwarded-for` **挂了 nginx / CDN 的必须按实际层数设为 `1` 或 `2`** 否则限流会把所有访客当成同一个 IP 默认值不会替你判断 请手动确认 只有把它删空或填成识别不了的值时 插件才会在启动 以及首次遇到反代请求时各警告一次 |
| 重置密码需要动态码 | 启用两步验证后 「忘记密码」流程除短信式验证码外还要填 TOTP 动态码 缺码时前端会展开输入框 |
| 密钥不再回显 | 锅巴面板不再把 `totp.secret` 发到前端 面版密码输入框换成 `InputPassword` 修仙配置的校验提前到**写文件之前** 校验失败不会留下写了一半的配置 |
| 其它加固 | 验证码由「实际只有 7 位」修正为真正的 8 位 密码比对改用 `crypto.timingSafeEqual` 退出登录无论 token 是否有效都返回成功 `lib/Redis.js` 的连接错误会打日志而不是静默吞掉 |

### 修仙

- `修仙帮助` 的正则补上结尾锚点 现在为 `#?(魔族陌)?修仙(帮助|菜单)$` `修仙帮助xxx` 这类写法**不再触发**
- 帮助页的「联系主人」改成固定跳转 QQ `3343712589` `setting.contact.peerUid` / `peerName` 变成只写不读的遗留配置
- `猎杀妖兽` 失败不再把修为扣成负数（最低扣到 0）
- 修正被切磋方冷却读错字段（`pvp.def_cd` 此前实际未生效） `学习功法 <编号>` 取不到编号必然失败 排行榜取数错位 出售丹药写入错误数组 宗门成员权限字段名等问题

### 其它

- **备份文件名的时间戳格式由 `2026-01-01_08:00` 变成 `2026-01-01_08-00`**（冒号在 Windows 文件名里非法）
  自定义文件名会经过 `scripts/backupFiles.js` 的 `safeBackupName()` 清洗 `scripts/backup.js` 也会自动创建备份目录
  有依赖旧命名格式的脚本需要同步改
- 定时点赞的「点赞目标」选择器由群选择器换成好友选择器（`GSelectFriend`）
- 伪造复读现在会先把 `whiteQQList` 里的成员从随机池里剔除 池子被剔空时指令直接返回
- `package.json` 新增 `"engines": { "node": ">=21" }`

::: tip 仍然要注意的两件事
1. 挂了反向代理就一定要配 `trustProxy` 否则登录限流会按代理 IP 记账 形同虚设
   做法见 [部署与安全](/webui/security)
2. 升级后先强制刷新一次管理台登录页再登录 尤其是旧密码还是明文或 SHA-256 摘要时
:::

### 修仙双修

| 变化 | 说明 |
| --- | --- |
| 新增双修 | `发起双修` `接受双修` `同意双修` `双修列表` 四条指令 数值在 `xiuxian.yaml` 的 `fortwo`：冷却 600 秒 每日 3 次 邀请 180 秒过期 修为基准 100000 成功率 100% 同性 50% |
| 带按钮 | 双修相关的回复都会附一组「发起双修 / 接受双修 / 双修列表 / 查询修仙者」按钮 帮助清单里也补了四条 |
| 两个坑 | `max_count` 填 0 不等于无上限 失败按比例倒扣修为且没有 0 下限 详见[双修](/feature/xiuxian#双修) |

### 修仙指令与正则

- 帮助指令正则改成 `#?(魔族陌)?修仙(帮助|菜单)$` `修仙菜单` 与 `修仙帮助` 完全等价
- `model/xiuxian/RegExp.js` 的大数组拆成 `generalPatterns` `itemPatterns` `interactionPatterns` `sectPatterns` `redemptionCodePatterns` 五组再拼回去 匹配行为不变 只是好读好改
- @ 到机器人自己时按「没有 @」处理（`e.at` 等于 `bot.info.union_openid` 时传 `null`）

### 群管

| 变化 | 说明 |
| --- | --- |
| 新增 `#撤回` | 不带数量时撤回被引用的那条与指令本身 带数字时撤回之前最近 N 条 依赖 `apps/groupAdmin/message.js` 记下的消息 ID 只在 QQBot 适配器下可用 见[撤回消息](/feature/group-admin#撤回消息) |
| 禁言与解禁分开提交 | `muteMember()` 先按 `op` 分成 `del` / `add` 两组 再各自按 20 条切批 修掉混合请求报错 |

### QQBot 接口

打开 `config.interface.enable` 后 `e` 与 `e.group` 上多了这些方法 详见 [QQBot 接口](/feature/qqbot-api)：

```text
e.getBotInfo()
e.getUserInfo(user_id)
e.generateUrl(data)
e.group.getMemberList()
e.group.getMemberInfo(openid)
e.group.approve(openid, op, rejectMsg, addBlack, joinRequestId)
e.group.recallMsg(...message_id)
```

### 管理台

- 新增 `web/src/api/http.js` 作为唯一请求出口 token 错误 401 都在这层处理 `main.js` 注册 401 回调后各页面不再自己判断
- 新增 `useAuthGuard` `useMobile` `useSessionCache` `useVisibilityRefresh` 四个组合式函数 表格文案统一到 `constants/table.js`
- `styles/settings.css` 改名成 `styles/page.css` 修仙子页与设置页共用一套页面骨架 窄屏自动收起侧边栏
- 活跃分析图在手机上可以横向滑动并带滑动提示 另修掉配置页吞异常 首页错误提示参数错误 部分组件渲染异常几个问题

### 配置

`Config.js` 的 `dirCfgNames` 由手写数组换成 getter `config/` 下的目录改成自动扫描 新增一组配置不用再改代码

::: tip 升级后建议
1. 重启 Yunzai 让新的配置扫描与 `apps/groupAdmin/message.js` 生效
2. 想用 `#撤回` 就先确认群管开关是开着的 关着时不会记录消息 ID
3. 想玩双修 先看一眼 `fortwo` 的默认值 尤其是 `cult_reference` 与 `max_count`
:::

## 如何查看自己正在运行的版本

| 方式 | 说明 |
| --- | --- |
| 看启动日志 | Yunzai 启动时会打印 `┃ Mozu-Plugin 载入成功` 与 `┃ 版本：v…`（由 `index.js` 输出） 这是最直接的方式 |
| 看本地文件 | 打开 `plugins/Mozu-Plugin/package.json` 查看 `version` 字段 |
| 管理台 | 登录内置管理台 进入「关于」页 会显示当前版本并与远端 `package.json` 比对 标注为最新版 / 可更新 / 测试版 |
| 修仙兜底文案 | 在修仙里发送尚未实现的指令时 兜底回复会带一行 `>版本：v…` |

::: tip 别只看「能跑」
排查问题时请把版本号一起贴上
不同版本的 `apps/` 与 `config/` 结构有差异 版本对不上时文档里的路径可能与你本地并不一致
:::

## 版本号怎么读

版本号遵循 `主版本.次版本.修订号` 当前 `2.0.0` 是正式版本号

- **主版本升级代表不兼容变更**：这次 `2.0.0` 移除的是旧版 `.json` 备份兼容 升级前需先按[升级前先看](/guide/update#升级前先看)完成迁移
- 次版本与修订号变化代表功能与结构的实际变更 越大越新
- 若版本号带 `-beta.N` 之类的后缀 说明是**预发布版本** 管理台「关于」页会据此把状态标成「测试版」 远端版本更高时标「可更新」 完全一致时标「最新版」
- 想确认自己跑的是正式版还是测试版 看 `package.json` 的 `version` 有没有后缀即可

## 升级前的准备

- **先检查旧版 `.json` 备份**：2.0.0 只认 `.mzb` 如果 `backup/xiuxian/` 里还有旧 `.json` 请先留在 `1.3.0` 在插件目录用 `pnpm backup:tool convert backup/xiuxian --delete` 转换 再用 `pnpm backup:tool verify backup/xiuxian/<文件名>.mzb` 验证 确认通过后再升级 已经升级的用户要用旧版 `1.3.0` 源码里的工具转换 2.0.0 不会自动迁移或删除存量 `.json` 确认不需要后可手动删 详见[升级前先看](/guide/update#升级前先看)
- 备份配置：复制一份 `config/` 目录（尤其是 `config/xiuxian/config/` 那里是修仙的实际数据）
- 备份玩家数据：管理台「修仙备份」页或群内备份指令会把 `Mozu:xiuxian:*` 导出成 `.mzb` 升级前跑一次更放心 旧 `.json` 也可以先在 `1.3.0` 里用 `#修仙备份还原 <文件名>` 还原 再 `#修仙备份` 生成新的 `.mzb`（还原会全量覆盖 丢掉这份快照之后的新数据）
- 记下当前版本号 方便升级出问题时回退对比
- 抄一份 `config/panel/config/login.yaml` 的 `host` / `port` 并记下是否启用了两步验证
  `password` 可能已经是 scrypt 哈希 也可能是手写明文或旧摘要 只要记得原始密码即可
  升级本身通常不会让现有登录态失效 只有通过设置页改密码 锅巴面板保存新密码 忘记密码重置或强制关闭 TOTP 才会注销 token

## 如何更新

插件内置了更新指令 需要**主人权限**（`apps/update.js` 里会检查 `e.isMaster`） 实际动作交给 Yunzai 的更新模块执行
从 `1.3.0` 升级到 `2.0.0` 前请先按[升级前先看](/guide/update#升级前先看)迁移旧版 `.json` 备份

| 指令 | 作用 |
| --- | --- |
| `#魔族陌更新` | 常规更新 |
| `#Mozu-Plugin更新` | 同上 用插件目录名调用 |
| `#魔族陌插件更新` | 同上 |
| `#魔族陌强制更新` | 强制更新 本地有改动时也覆盖 |
| `#更新Mozu-Plugin` | 反向写法 效果相同 |
| `#更新推送` | 拉取更新推送 |
| `#魔族陌更新日志` / `#Mozu-Plugin更新日志` | 直接在群里查看更新日志（读取框架的 `getLog`） |

也可以手动更新：进入插件目录执行 `git pull` 然后**重启 Yunzai** 让 `apps/` 重新扫描载入

配置文件的处理规则要记住 `default/` 里**新增的键**会在读取时与你的用户配置合并（`getDefOrConfig()` 用户配置优先 嵌套对象逐层合并） 而你已经改过的键不会被覆盖
`default/` 里新增的**整个文件**会在下次启动时被复制到 `config/`
所以升级后建议对照 [配置文件说明](/config/files) 检查有没有需要手动确认的新选项

## 更新后的自检

1. 看启动日志：确认出现 `┃ Mozu-Plugin 载入成功` 与新的版本号 `2.0.0` 且没有 `载入插件错误：<文件路径>`
   然后确认 `trustProxy` 与实际部署一致（挂了代理就改成 `1` 或 `2`）
   如果日志里出现 `[魔族陌面版] 未配置 trustProxy` 的黄色警告 说明这一项被清空了 需要补上
   如果日志里出现 `[Mozu-Plugin][Redis] 当前连接 Redis DB<n>` 说明 `database` 非 0 请确认旧数据是否已经迁移
2. **强制刷新一次登录页**再登录管理台 进「关于」页：版本应显示 `2.0.0` 与 `package.json` 一致 状态为「最新版」
3. 打开锅巴面板：确认各功能 schema 正常加载（「魔族陌面版」分组里应能看到「反代/CDN 信任」） 改一个开关保存后能写回 yaml
4. 群里发一条 `#发言榜` 之类的轻量指令 确认消息链路正常
   有 QQBot 适配器的话再发一条 `#修仙帮助` 确认帮助页与「联系主人」入口正常
5. 检查 `backup/xiuxian/` 与备份列表：2.0.0 只认 `.mzb` 旧的 `.json` 不会出现在列表里也不能还原 也不会被自动删除 确认不需要后可以手动删 还没迁移的要用旧版 `1.3.0` 源码里的工具转换

出问题时的排查思路见 [常见问题](/guide/faq) 与 [新增功能模块](/develop/module)

## 完整变更历史

- 提交记录：<https://github.com/MozuGit/Mozu-Plugin/commits/main>
- 版本发布：<https://github.com/MozuGit/Mozu-Plugin/releases>
