# 配置文件说明

Mozu-Plugin 的所有配置都是 YAML 文件 按用途分成插件通用配置 示例功能 修仙数据 群管 管理台登录五组
`config/` 下对应五组目录
这页说明每组每个文件管什么 关键字段有哪些 以及手改 YAML 时要注意什么

## 五组目录结构

`config/` 下按用途分成五组目录：`config/config/`（通用配置） `config/example/`（示例功能配置） `config/xiuxian/`（修仙数据） `config/groupAdmin/`（群管） `config/panel/`（管理台登录）
每组目录里都是 `default/`（模板）+ `config/`（实际生效）两个子目录

```text [目录结构]
Mozu-Plugin/
└── config/
    ├── config/               # 一、通用配置
    │   ├── default/          # 随仓库发布的默认值
    │   │   ├── Redis.yaml
    │   │   ├── interface.yaml
    │   │   └── openai.yaml
    │   └── config/           # 实际生效的用户配置
    ├── example/              # 二、示例功能配置
    │   ├── default/
    │   │   ├── fayan.yaml
    │   │   ├── like.yaml
    │   │   ├── makeMessage.yaml
    │   │   └── chosenOne.yaml
    │   └── config/
    ├── xiuxian/              # 三、修仙数据
    │   ├── default/
    │   │   ├── xiuxian.yaml  setting.yaml  Realm.yaml  beast.yaml
    │   │   └── drop.yaml  sect.yaml  title.yaml  sroot.yaml
    │   └── config/
    ├── groupAdmin/           # 四、群管
    │   ├── default/setting.yaml
    │   └── config/setting.yaml
    └── panel/                # 五、管理台
        ├── default/login.yaml
        ├── default/auth.yaml
        └── config/
```

::: tip `default` 与 `config` 的关系
仓库里只带 `default` 目录（`/config/*/config` 已在 `.gitignore` 中忽略）
插件加载时如果缺少 `config/<层>/config/*.yaml` 会自动从 `default/` 复制一份
读取时以 `default` 为基底 把 `config` 里的键覆盖上去 嵌套对象会**逐层递归合并** 用户只写一部分子键时 其余子键继续取默认值
所以：**改配置改 `config` 目录 不要改 `default`**
删掉某个键会回落成默认值 删掉整个文件则下次加载会重新复制一份默认文件

另外 `config` 里某个键被写成**空值**（`null` / 留空）时 也会被 `default` 里的值顶替 不会真的读成空
想「清空」某个列表请显式写 `[]`
`default` 里没有的键写成空值会被直接移除 不会留在结果里
:::

::: info 目录是自动扫描的 不再写死
`model/Config/Config.js` 启动时会扫 `config/` 下的**所有子目录** 只要该目录里有 `default/` 或 `config/` 子目录就会被加载（按名字排序 以 `.` 开头的目录跳过）
所以上面这五组只是「仓库此刻的样子」：新增一组配置不需要再改代码 建好 `config/<新组>/default/*.yaml` 就能用 `Config.<新组>.<文件名>` 读到
:::

## 一 通用配置 `config/config/`

### Redis.yaml

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `host` | `127.0.0.1` | Redis 服务器地址 |
| `port` | `6379` | Redis 端口号 |
| `database` | `0` | 数据库编号（0–15） 2026-12-16 起真正生效 非法值会回退到 `0` 并打印警告 |
| `connectTimeout` | `10000` | 连接超时时间（毫秒） |
| `keepAlive` | `3000` | 心跳间隔（毫秒） |
| `noDelay` | `true` | 禁用 Nagle 算法 降低延迟 |
| `global` | `false` | 是否把 Redis 客户端挂到云崽的 `global.Redis` 上（`apps/interface.js` 读取此键） |

::: warning 改这一层要重启
Redis 连接在插件加载时就建立 `Redis.yaml` 的任何改动都需要重启机器人才生效
:::

::: danger 升级前先确认 database
旧版本把 ioredis 的库号选项写成了 `database` 而它实际认的是 `db` 所以**不管这里填什么 以前一直连的都是 DB0**
2026-12-16 起这一项已经修好 升级前先看 `config/config/config/Redis.yaml`：

- 如果 `database` 是非 0 的值 要么先改回 `0` 要么先把原 DB0 里的 `Mozu:*` 数据迁移到目标库
- 直接升级而不处理 修仙数据 管理台登录态与发言统计看起来都会「消失」 启动日志会打印
  `[Mozu-Plugin][Redis] 当前连接 Redis DB<n>；旧版本曾忽略 database 配置并始终使用 DB0`
- 只有 0–15 的整数有效 其余值回退到 DB0 并打印 `非法 database 配置`

这一项只能在重启后生效 详见[更新与卸载](/guide/update#升级前先看)
:::

### interface.yaml

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `enable` | `false` | 调试接口全局开关 开启后给 QQBot 适配器补充 API 接口 |

### openai.yaml

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `baseURL` | `"https://api.deepseek.com"` | OpenAI 协议接口地址 |
| `model` | `"deepseek-flash"` | 用于审核的模型名 |
| `apiKey` | `"sk-***"` | 占位值 必须换成自己的密钥 |

这一层里的 `openai.yaml` 用于修仙宗门名称/简介的 AI 审核 详见 [AI 自动审核](/config/openai)

## 二 示例功能配置 `config/example/`

这一组管的是伪造聊天 发言统计 定时点赞与天选之人四个功能 它们的配置文件名与代码里的读取路径都是 `Config.example.*`

### fayan.yaml

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `enable` | `true` | 发言统计开关 |
| `sendMarkdown` | `true` | 使用 Markdown 发送（仅 QQBot 使用） |
| `count` | `10` | 排行榜最多显示条数 |

### makeMessage.yaml

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `enable` | `true` | 伪造聊天开关 |
| `onlyMaster` | `false` | 是否仅主人使用 |
| `whiteQQList` | `[]` | 伪造白名单 QQ 防止这些 QQ 被伪造（主人无效） |
| `repeatCount` | `10` | 伪造复读时随机成员人数（未填参数时的默认次数） |

### like.yaml（定时点赞）

定时给指定 QQ 点赞 靠 `cron` 触发
`enable` 关闭或 `targets` 为空时整个任务直接跳过

```yaml [config/example/default/like.yaml]
# 定时点赞开关
enable: false

# 定时点赞cron
cron: 0 0 8 * * ?

# 点赞目标
targets: []

# 点赞批次
batchCount: 5

# 单批点赞次数
times: 10

# 批次间隔（ms）
interval: 200
```

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `enable` | `false` | 定时点赞开关 |
| `cron` | `0 0 8 * * ?` | 定时点赞cron |
| `targets` | `[]` | 点赞目标 |
| `batchCount` | `5` | 点赞批次 |
| `times` | `10` | 单批点赞次数 |
| `interval` | `200` | 批次间隔（ms） |

::: tip 关于 `cron`
默认 `0 0 8 * * ?` 表示每天早上 8 点执行一次
填写时注意月和星期是互斥的：`*` 表示任意 `?` 表示不指定
`enable` 为 `false` 或 `targets` 为空数组时 任务会在运行时直接跳过 不做任何点赞
:::

功能用法见 [定时点赞](/feature/like)

### chosenOne.yaml（天选之人）

```yaml [config/example/default/chosenOne.yaml]
# 天选之人开关
enable: true

# 发起人增加被选中概率（单位：%）
self_add_rate: 50
```

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `enable` | `true` | 天选之人开关 关闭后 `天选之人` 指令静默返回 |
| `self_add_rate` | `50` | 发起人概率 0–100 的数字（单位：%） 填 50 约五成 填 0 仍有约 0.5% 填 100 才必中 主人发起时不受影响 |

判定是 `Math.round(Math.random() * 100) <= self_add_rate` 数值越大发起人越容易被换成目标

::: warning 旧版布尔值不会自动迁移成数字
旧版 `self_add_rate` 是布尔开关 旧默认 `true` 时约三成 旧配置里的 `true` / `false` 不会自动迁移成数字
在新判定里它们分别被当作 `1` / `0` 参与比较 发起人中招概率只剩约 1.5% / 0.5% 不是旧的约三成 / 完全关闭
升级后请手动把它改成 0–100 的数字 新默认 `50` 想接近旧版约三成可填 `30` 详见[升级前先看](/guide/update#升级前先看)
:::

功能用法见 [天选之人](/feature/chosenOne)
注意这个功能**需要机器人是群管理** 且只在 QQBot 适配器下生效

## 三 修仙数据 `config/xiuxian/`

### xiuxian.yaml（玩法数值）

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `xiulian` | `300` | 修炼冷却（秒） |
| `kaicai` | `300` | 开采冷却（秒） |
| `maxcult` / `mincult` | `3000` / `1000` | 修炼单次随机修为的上限 / 下限 |
| `maxls` / `minls` | `3000` / `1000` | 开采单次随机灵石的上限 / 下限 |
| `retreat.cult` / `retreat.max` | `5000` / `24` | 每小时闭关修为 / 闭关上限（小时 `0` 为无上限） |
| `sign.cult` / `sign.ls` | `18888` / `18888` | 签到奖励的修为 / 灵石 |
| `pvp.atk_cd` / `def_cd` | `60` / `120` | 发起方 / 接受方切磋冷却（秒） |
| `fortwo.cd` | `600` | 同一个人的双修间隔（秒） 发起与接受共用 |
| `fortwo.max_count` | `3` | 每人每天双修次数上限（**填 `0` 不等于无上限** 原因见[双修](/feature/xiuxian#双修)） |
| `fortwo.expire_time` | `180` | 双修邀请多久后失效（秒） |
| `fortwo.cult_reference` | `100000` | 双修修为基准值 单次总量取它的 0.8 ~ 1.2 倍再乘 2 |
| `fortwo.rate` / `same_sex_rate` | `100` / `50` | 异性 / 同性双修成功率（%） |
| `powerFormula` | `"realm / 10 * cult / 100"` | 战力计算公式 变量：修为 `cult` 境界 `realm` |

### setting.yaml（功能开关）

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `enable` | `true` | 修仙全局开关 |
| `master_no_cd` | `false` | 主人不受冷却限制 |
| `forceSharp` | `false` | 是否强制用 `#` 触发（**改后需重启**） |
| `group` | `0` | 群黑白名单：`0` 无 / `1` 黑名单 / `2` 白名单 |
| `blackGroup` / `whiteGroup` | `[]` / `[]` | 黑名单群 / 白名单群 |
| `TextStyle` | `1` | 输出文本样式：`0` 普通文本 / `1` Markdown |
| `priority` | `1000` | 指令优先级（数字越小优先级越大 **改后需重启**） |
| `cronBackup` | `0 0 * * * *` | 修仙定时备份 cron（**改后需重启**） |
| `maxBackupFile` | `10` | 修仙备份文件上限 只统计 `.mzb` 旧版 `.json` 不计入 超出后自动删除最旧的 |
| `contact.peerUid` | `u_KX6qPA4vv-EbmUhf0enyNg` | 联系主人的 QQUid（不是 QQ 号） |
| `contact.peerName` | `魔族陌` | 联系主人的外显文本 |

### Realm.yaml（境界表）

顶层只有一个 `Realms` 数组 共 147 级 从「练气初期」到「永恒•仙境」 **必须按境界从低到高排列**

| 字段 | 示例值 | 说明 |
| --- | --- | --- |
| `name` | `"练气初期"` | 境界名称 |
| `value` | `500` | 突破境界所需的修为 |
| `success` | `100` | 突破成功概率（%） |
| `failed` | `0` | 突破失败损失的修为 |

### beast.yaml（妖兽表）

| 字段 | 示例值 | 说明 |
| --- | --- | --- |
| `huntBeastCD` | `600` | 猎杀妖兽 CD（秒） |
| `beasts[].name` | `"暗影狼"` | 妖兽名称 |
| `beasts[].power` | `5000` | 妖兽战力 |
| `beasts[].reward.cult` / `reward.ls` | `200` / `2000` | 猎杀成功的修为 / 灵石奖励 |
| `beasts[].punishment.cult` | `250` | 猎杀失败扣除的修为 |

### drop.yaml（秘境 / 丹药 / 功法）

| 字段 | 示例值 | 说明 |
| --- | --- | --- |
| `secretRealm_limit.easy` / `medium` / `hard` | `1` / `45` / `81` | 进入三档秘境的最低境界 |
| `secretRealms[].name` | `翠风林地` | 秘境名称 |
| `secretRealms[].level` | `easy` | 秘境难度等级（`easy` / `medium` / `hard`） |
| `secretRealms[].cost_ls` / `drop_rate` | `200` / `20` | 消耗灵石 / 掉落概率（%） |
| `pills[].id` / `name` | `1` / `翠风露` | 丹药 ID（必须唯一）/ 名称 |
| `pills[].cult` / `sell_ls` / `fromSecretRealmID` | `100` / `120` / `1` | 使用获得的修为 / 出售灵石 / 来源秘境 ID |
| `arts[].id` / `name` | `10001` / 功法名 | 功法 ID（必须唯一）/ 名称 |
| `arts[].rate` / `deduct_cult` / `addition` | `50` / `3000` / `6` | 学习成功率 / 反噬扣除修为 / 战力加成（%） |
| `arts[].sell_ls` / `fromSecretRealmID` | `3600` / `6` | 出售灵石 / 来源秘境 ID |

### sect.yaml（宗门）

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `sect_level[].up_exp` / `memberMax` | `0` / `10` | 宗门升级需要的宗门经验 / 人数上限 一行一级 共 10 级 |
| `sect_level[].sign.cult` / `sign.ls` / `sign.sectExp` | `10888` / `10888` / `100` | 每日签到奖励：修为 / 灵石 / 宗门经验 |
| `sect_validation.audit.mode` | `0` | 审核模式：`0` 手动 / `1` AI / `2` 关键词 / `3` 无需审核 |
| `sect_validation.audit.keywords` | `[]` | 黑名单词 仅关键词审核模式触发 |
| `sect_validation.name.max` / `min` / `newline` | `8` / `1` / `false` | 宗门名称长度上限（`-1` 无上限）/ 下限 / 是否允许换行 |
| `sect_validation.desc.max` / `min` / `newline` | `100` / `0` / `true` | 宗门简介长度上限 / 下限 / 是否允许换行 |
| `sect_up_reset` | `false` | 宗门升级后经验是否重置为 0 |
| `create_sect_ls` | `200000` | 创建宗门需要的灵石 |

### title.yaml（排行榜称号）

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `rankTitle.validDays` | `7` | 称号有效期（天） `0` 表示永久 |
| `rankTitle.cron` | `0 0 0 ? * 1` | 定时发放称号的 cron |
| `rankTitle.cult` / `ls` / `power` / `retreat` | 各 3 个称号 | 修为榜 / 灵石榜 / 战力榜 / 闭关榜的称号名列表 |
| `cleanTitle.cron` | `0 0 0 * * *` | 定时清理过期称号的 cron |

### sroot.yaml（灵根）

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `root_drop.five_elements` / `advanced` / `supreme` / `mozumo` | `79` / `15` / `5` / `1` | 各档灵根掉落概率（%） **四项之和必须等于 100** |
| `sroot[].id` / `name` | `1` / `金灵根` | 灵根 ID（唯一 不与物品 ID 冲突）/ 名称 |
| `sroot[].addition` | `1.0` | 灵根提供的战力加成 |
| `sroot[].level` | `five_elements` | 该灵根所属概率档 |
| `obtain_sroot_ls` / `wash_sroot_ls` | `100000` / `50000` | 获取灵根 / 洗灵根需要的灵石 |

## 四 群管 `config/groupAdmin/`

这一组只有 `setting.yaml` 控制「魔族陌:官机群管」模块（`apps/groupAdmin/groupAdmin.js`） 代码里读的是 `Config.groupAdmin.setting.*`

```yaml [config/groupAdmin/default/setting.yaml]
# 启用官机群管
enable: false

# 群管优先级
priority: 100
```

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `enable` | `false` | 官机群管总开关 **默认关闭** 不打开的话 `#禁言` / `#解禁` / `#撤回` / `#针对撤回` / `#解除全部禁言` / 我要自闭都不会响应 |
| `priority` | `100` | 群管指令优先级 数字越小越先响应（**改后需重启**） |

功能用法见 [群管](/feature/group-admin)

## 五 管理台登录 `config/panel/`

### login.yaml

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `host` | `auto` | 管理台对外展示的服务器地址 `auto` 表示自动获取本机 IP |
| `port` | `11451` | 管理台监听端口 |
| `password` | `""` | 管理台登录密码 默认是空值（空值无法登录 必须先设一个） 新版本保存时自动写成 scrypt 哈希 手写明文 旧版 SHA-256 摘要或 `plain:<明文>` 仍可识别 |
| `totp.enabled` | `false` | 是否启用两步验证 |
| `totp.secret` | `""` | TOTP 密钥（Base32） 不会回显到锅巴面板与任何前端接口 |
| `trustProxy` | `false` | 反向代理 / CDN 信任设置 决定 `req.ip` 怎么解析 登录限流按哪个 IP 记账：`false` 直连暴露 / `1` 一层反代 / `2` CDN+反代 / `true` 完全信任头（**改后需重启** 详见 [部署与安全](/webui/security)） |

`password` 认这些形态：

| 写法 | 识别方式 |
| --- | --- |
| 空字符串 | 未设置密码 拒绝登录 |
| `scrypt$...` | 新版本默认写入的 scrypt 哈希（参数 `N=16384` `r=8` `p=1` 16 字节随机盐 64 字节摘要） |
| 64 位十六进制串 | 按旧版 SHA-256 摘要校验 |
| 其他文本 | 按明文校验 |
| `plain:<任意文本>` | 强制按明文校验 适合明文恰好是 64 位纯十六进制的情况 |

旧的明文或 SHA-256 密码不用手工转换：**第一次成功登录后会自动改写成 scrypt 哈希**
通过设置页 锅巴面板或「忘记密码」写入的密码也一律是 scrypt 哈希
登录页本身不再先做 SHA-256 而是直接把密码交给服务端校验 详细流程见[部署与安全](/webui/security)

### auth.yaml

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `token_ttl` | `604800` | 登录令牌有效期（秒） 默认 7 天 `-1` 表示永不过期 |
| `max_password_attempts` | `10` | 单个 IP 的登录失败上限（密码与 TOTP 动态码错误合并计数） 达到上限后锁 60 秒 |
| `max_code_attempts` | `5` | 单次「忘记密码」验证码允许的错误次数 超过后作废并锁定 5 分钟 小于 1 的值回退默认 5 |

这三项在 `lib/panelAuth.js` 加载时被读成常量 改完要重启才生效 填 `0` 或留空都会回落成默认值
`token_ttl` 的 `-1` 是唯一表示「永不过期」的取值 其余数值都会写成 Redis 的 `EX` 过期时间
账号密码 两步验证与限流的做法见 [部署与安全](/webui/security)

## 手改 YAML 的注意事项

1. **缩进只用空格**：一级 2 个空格 不要用 Tab
 YAML 语法错误现在会带着文件路径直接抛出 不再被当成空文档继续读 层级错了也可能报错或读到不完整结构
2. **编码固定 UTF-8**：Windows 记事本另存时选 UTF-8（无 BOM） 不要存成 GBK 否则中文境界名 妖兽名会变乱码
3. **含特殊字符的值要加引号**：例如 `powerFormula: "realm / 10 * cult / 100"` 含 `#` 或 `:` 的文本 不加引号会被当作注释或键值分隔符
4. **改完重启**：`Redis.yaml` `setting.yaml` 的 `priority` / `forceSharp` / `cronBackup` `groupAdmin/setting.yaml` 的 `priority` `login.yaml` 的 `host` / `port` / `trustProxy` `auth.yaml` 的 `token_ttl` / `max_password_attempts` / `max_code_attempts` 都属于「修改后需要重启才能生效」
 其余数值与数据类改动保存后即时生效
 `fayan.yaml` / `makeMessage.yaml` 曾在 1.3.0 从 `config/config/` 搬到 `config/example/` 属于文件搬迁 插件本身不需要重启 但旧路径下的文件不会被读取 自定义值要手动搬到新目录
5. **别改坏数据结构**：数组项必须有 `-`
 `Realms` 必须按境界从低到高
 `pills` / `arts` 的 `id` 必须唯一
 `root_drop` 四项之和必须为 100
 `sect_level` 一行一级 删行会改变宗门等级总数
6. **先备份**：直接把 `config/xiuxian/config/` 整个复制一份再改
 注意指令与管理台里的「修仙备份」备份的是 Redis 里的 `Mozu:xiuxian:*` 数据（玩家 宗门 兑换码等） **不包含这些 YAML 文件**
7. **能用面板就别手写**：锅巴面板与管理台的修仙配置页在保存前会做境界非空 数组格式 丹药 / 功法 ID 重复 灵根 ID 重复 灵根四档概率齐全且非负总和 100 等校验 手写则没有任何校验
8. **面板会重写文件**：从面板保存时插件会用 YAML 库重新序列化整个文件 你手写的排版（空行 对齐 注释位置）可能被重排 数据不会丢

## 相关链接

- [锅巴面板配置](/config/guoba)
- [AI 自动审核](/config/openai)
- [内置管理台](/webui/)
- [修仙数据扩展](/develop/xiuxian-data)
- [群管](/feature/group-admin)
- [天选之人](/feature/chosenOne)
