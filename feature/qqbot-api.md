# QQBot 接口

「QQBot 接口」是对 QQBot 适配器的补充 API 接口：它会在每条群消息上补齐官方接口提供 但适配器还没封装的群信息与群操作能力 并把几个常用的 Markdown / 指令拼接工具挂到全局对象上 方便本插件与其它插件直接调用

::: warning 默认关闭 需要手动开启
`config/config/interface.yaml` 里的 `enable` 默认为 `false`（注释写着「调试接口全局开关」）
锅巴面板中该项名称为「Interface → 调试接口开关」 说明文字大意是「添加一些API接口 方便开发者调试和测试」
开启后建议重启机器人
:::

## 动机

README 中写得很直接：

> QQBot适配器更新有点慢
> 所以我看看能不能自己加点API接口（只加了一点点）
> 需要去锅巴面版自行开启接口功能（默认关闭）

所以这里的接口是「适配器等不及了 先自己补上」的产物 功能范围有限 行为也可能随官方接口调整而变化

## 启用方式

| 步骤 | 操作 |
| --- | --- |
| 1 | 打开锅巴面板 进入 Interface 分组 |
| 2 | 打开「调试接口开关」 对应配置键 `config.interface.enable` |
| 3 | 重启机器人（`global.Mozu` 只在插件加载时挂载一次） |

对应配置项只有一条：

| 配置键 | 锅巴面板标签 | 说明 | 默认值 |
| --- | --- | --- | --- |
| `config.interface.enable` | 调试接口开关 | 「添加一些API接口 方便开发者调试和测试」 控制接口是否生效 | `false` |

## 生效条件

- **仅 QQBot 适配器**：`if (!['QQBot'].includes(e?.bot?.adapter?.name) || !Config.config.interface.enable) return false`
- **仅群聊**：私聊消息直接返回 不会补数据
- **不拦截消息**：插件 `MozuInterface` 的优先级是 `-Infinity` 并且使用 `accept(e)` 形式 处理完总是 `return false` 只做数据补充 不影响其它插件的匹配

## 新增了哪些接口

### 机器人 用户与分享链接

这三个挂在 `e` 上 不是 `e.group`：

| 接口 | 用途 | 备注 |
| --- | --- | --- |
| `e.getBotInfo()` | 取机器人自己的详情 | `GET /users/@me` 失败时返回 `null` |
| `e.getUserInfo(user_id)` | 取某个用户的基本信息 | `GET /v2/users/{openid}/info` 传进来的 ID 会先去掉机器人自身前缀 失败返回 `null` |
| `e.generateUrl(data = 'MozuInterface')` | 生成一个带 `callback_data` 的分享链接 | `POST /v2/generate_url_link` 依次兼容 `data.data.url` / `data.url` / `url` 失败时返回 `null` |

```js
const bot = await e.getBotInfo()
const user = await e.getUserInfo(raw.openid)
const url = await e.generateUrl('MozuInterface')
```

### 群信息与机器人状态

| 接口 | 用途 | 备注 |
| --- | --- | --- |
| `e.group.info` | 群基本信息 + 机器人群内状态 合并为 `{ ...groupInfo, group_bot_state: groupBotState }` | 仅在该字段不存在时写入 数据来自官方接口 |
| （缓存）`Mozu:groupinfo:<群号>` | 群信息缓存 | 通过 `GET /v2/groups/{group_id}/info` 获取 缓存 3600 秒 |
| （缓存）`Mozu:groupbotstate:<群号>` | 机器人群内状态缓存 | 通过 `GET /v2/groups/{group_id}/bot_state` 获取 缓存 3600 秒 |
| `e.group.is_admin` | 机器人在群内是否为管理员 | `bot_state.member_role` 为 `admin` 或 `owner` 时置为 `true` |

群号优先取事件里的原始值（`e.raw.group_id` 或 `e.group_openid`） 没有原始值时再去掉 `self_id:` 这类机器人前缀 接口与缓存键都用这个原始群号

### 群成员列表与信息

| 接口 | 用途 | 备注 |
| --- | --- | --- |
| `e.group.getMemberList()` | 取群成员完整列表 | `GET /v2/groups/{id}/members?cursor=` 官方接口按游标分页 这里自动翻页并把每页的 `members` 合并成一个数组 每页请求之间至少隔 1 秒 某一页失败就停在那一页 返回已经取到的部分 单次调用最多翻 100 页 游标为空或出现重复游标也会停止 |
| `e.group.getMemberInfo(openid)` | 取单个群成员的信息 | `GET /v2/groups/{id}/members/{openid}` 失败返回 `null` |

```js
const members = e.group?.getMemberList ? await e.group.getMemberList() : []
const one = e.group?.getMemberInfo ? await e.group.getMemberInfo(raw.openid) : null
```

::: warning 成员多了会慢
翻页之间的 1 秒间隔是**定额限速** 千人群要等将近一分钟 别在指令里同步调用 需要时就放到定时任务或后台跑
:::

### 群成员禁言

| 接口 | 用途 | 备注 |
| --- | --- | --- |
| `e.group.muteMember(openid, time = 0, obj = [])` | 禁言（或解除禁言）群成员 `time` 单位为秒 `obj` 为可选的额外成员数组 | 通过 `POST /v2/groups/{group_id}/restrict_chat_setting` 实现 只有原本没有该方法时才会挂载 |
| `e.group.muteMember(openid, 0)` | 解除禁言 | 该项的 `time` 为 `0` 时请求体里的 `op` 为 `del` 否则为 `add` 并按 `+08:00` 计算 `mute_expire_at` |
| `e.group.muteMember(openid, time, [{ openid, time }])` | 一次处理多个成员 | 第三个参数 `obj` 是额外的 `{ openid, time }` 数组 会与第一个参数合并成待处理列表 某一项没写 `time` 时沿用第二个参数的值 写 `0` 则该项单独解除禁言 内部先按 `op` 把成员分成「解禁 `del`」与「禁言 `add`」两组 **再每组每 20 个成员发一次请求** 任何一批失败就立即返回 `false` 全部成功返回 `true` |
| `e.group.getGroupMuteList()` | 获取当前群禁言列表 | 通过 `GET /v2/groups/{group_id}/restrict_chat_setting` 实现 统一返回 `{ members: [...] }` 响应是数组时也会包成这个结构 请求失败时返回 `{ members: [] }` 并打错误日志 |
| `e.group.kickMember(openid, addBlack = false, openids = [])` | 移除群成员 `addBlack` 为真时同时加入群黑名单 | 通过 `POST /v2/groups/{group_id}/batch_remove_members` 实现 请求体是 `{ member_openids, addBlack }` 同样**每 20 个成员发一次请求** |

请求体结构为 `members: [{ op, member_openid, mute_expire_at }]` 其中 `member_openid` 会去掉 `self_id:` 前缀 `mute_expire_at` 由「当前秒级时间 + `time` + 1 秒」按 `+08:00` 时区生成
**`op: 'del'`（解禁）时该字段是空字符串 `''`**
请求失败时方法返回 `false`

也就是说实际禁言时长会比填的多出约 1 秒 这一点在 [群管](/feature/group-admin) 里也一样

::: tip 禁言与解禁现在分两组提交
1.3.0 之前 `muteMember()` 把 `del` 与 `add` 混在同一批 `members` 里发 官方接口会直接报错
现在先按 `op` 分成两组 再各自按 20 条切批 所以「一次既禁言 A 又解禁 B」也能正常完成
:::

### 入群申请列表

| 接口 | 用途 | 备注 |
| --- | --- | --- |
| `e.group.getJoinList()` | 获取入群申请列表 | 通过 `GET /v2/groups/{group_id}/join_request_list` 实现 返回 `{ list, next_cursor }` 缺字段会补空 失败时返回 `{ list: [], next_cursor: '' }` 并打错误日志 |

### 入群申请审批

| 接口 | 用途 | 备注 |
| --- | --- | --- |
| `e.group.approve(openid, op, rejectMsg = '', addBlack = false, joinRequestId = '')` | 通过或拒绝一条入群申请 | `POST /v2/groups/{group_id}/approval_join_request/{openid}` `op` 为 `true` 时请求体是 `op: 'approve'` 为 `false` 时是 `op: 'decline'` 并且才带 `reject_reason` 与 `add_to_member_blacklist` 成功返回 `true` 失败返回 `false` |

第 5 个参数 `joinRequestId` 可显式指定入群申请 ID 不传或传空时 `approve()` 会先调一次 `getJoinList()` 用 `openid` 去匹配 `member_openid` / `openid` 自动找 `join_request_id` 再随请求发送 找到与否都不会阻断审批 只是不带该字段

```js
// 通过
await e.group.approve(openid, true)
// 拒绝 并附理由 + 拉黑
await e.group.approve(openid, false, '资料不完整', true)
// 已知申请 ID 时可以显式传入
await e.group.approve(openid, false, '资料不完整', true, 'join_request_id')
```

### 撤回群消息

| 接口 | 用途 | 备注 |
| --- | --- | --- |
| `e.group.recallMsg(...message_id)` | 批量撤回群消息 | `DELETE /v2/groups/{group_id}/messages/{message_id}` 参数可以是一个 ID 数组或任意层级的嵌套（内部先 `flat(Infinity)` 并过滤 `null` `undefined` 空串） |

撤回不是发一次请求就完 内部有自己的节奏：

- 每 **10 条**一批 批与批之间等 **10 毫秒**
- 每条请求都会 `await` 等响应 遇到 429 最多重试 **3 次** 优先按响应头 `Retry-After` 等 没有就按 1 秒 2 秒 4 秒指数退避
- 401 / 403 / 404 这类其他错误不重试 直接把该条记为失败
- **全部成功返回 `true`** 任意一条失败就返回 `false` 失败的 ID 不会在返回值里列出
- 所以大批量撤回会比以前慢 遇到限流可能还要多等几秒 `#撤回` 指令目前忽略这个返回值 失败不在群里提示

```js
const ok = await e.group.recallMsg(message_id)
const ok2 = await e.group.recallMsg([id1, id2, [id3, id4]])
```

群管指令 `#撤回` 就是基于它实现的 用法见 [群管](/feature/group-admin#撤回消息)

### 底层的 `model/QQBot/interface.js`

上面这些方法不再各自写 `bot.sdk.request` 而是统一委托给 `model/QQBot/interface.js` 里的 `QQBotApi` 类：

```js
import QQBotApi from '../model/QQBot/interface.js'

const api = new QQBotApi(e)            // 构造时从 e 取 bot 与 group_id（私聊里没有 group_id 也不会报错）
await api.getBotInfo()                 // GET    /users/@me
await api.getUserInfo(user_id)         // GET    /v2/users/{openid}/info
await api.generateUrl('MozuInterface') // POST   /v2/generate_url_link
await api.getGroupInfo()               // GET    /v2/groups/{id}/info
await api.getGroupBotState()           // GET    /v2/groups/{id}/bot_state
await api.getGroupMemberList()         // GET    /v2/groups/{id}/members（自动翻页 每页间隔 1 秒）
await api.getGroupMemberInfo(openid)   // GET    /v2/groups/{id}/members/{openid}
await api.getGroupJoinList()           // GET    /v2/groups/{id}/join_request_list
await api.approve(openid, true)        // POST   /v2/groups/{id}/approval_join_request/{openid}
await api.recallMsg(message_id)        // DELETE /v2/groups/{id}/messages/{id}
await api.getGroupMuteInfo()           // GET    /v2/groups/{id}/restrict_chat_setting
await api.muteMember(openid, time)     // POST   /v2/groups/{id}/restrict_chat_setting
await api.kickMember(openid, false)    // POST   /v2/groups/{id}/batch_remove_members
```

::: tip 挂载时只看「有没有」 不覆盖
`apps/interface.js` 里每个方法都套了一层 `if (!hasValue(目标, 方法名))` 也就是**适配器或别的插件已经给过同名方法时不再覆盖**
每个方法查的是自己的名字 例如 `e.getUserInfo` 和 `e.group.recallMsg` 各自判断 用之前最好先判断一下
:::

::: tip `kickMember()` 只接受字符串
`QQBotApi.kickMember()` 会对每个成员调用 `stripId()` 所以传进去的必须是**裸 openid 字符串**（或其数组）
传 `{ member_openid }` 这类对象会被转成无意义的字符串 要传对象请先自己取出 openid `GroupAdmin.kickMembers()` 就是这么做的 它会自动取对象里的 `member_openid` / `openid` / `id`
:::

::: tip 这个类不受 `interface.enable` 限制
`config.interface.enable` 只控制「往 `e.group` 上挂方法」和「挂 `global.Mozu`」
`apps/groupAdmin/` 与 `apps/example/chosenOne.js` 是**直接 new 这个类** 调接口的 所以即使接口开关是关的 群管与天选之人照样能用

反过来说：想让**别的插件**用上这些能力 才需要打开 `interface.enable`
:::

`getBotInfo()` / `getUserInfo()` / `getGroupInfo()` / `getGroupBotState()` / `getGroupMemberInfo()` / `generateUrl()` 失败时返回 `null`（并打一条 `[魔族陌][Interface]` 的错误日志） `getGroupJoinList()` / `getGroupMuteInfo()` 失败时返回空结构而不是 `null` `approve()` / `recallMsg()` 失败时返回 `false`

### 群人数自动维护

插件还监听了 `notice.group.member` 事件：当群信息缓存存在时 按 `member.increase` / `increase` 判断是 +1 还是 -1 直接更新缓存里的 `group_member_num` 避免每次都要重新请求官方接口

### 全局工具（global.Mozu）

开启接口后 插件会把 `lib/protocol.js` 里的三个工具挂到 `global.Mozu` 上 任何插件都可以直接使用：

| 接口 | 用途 | 备注 |
| --- | --- | --- |
| `global.Mozu.mqqapi.command(text, command, ender)` | 生成 `mqqapi://aio/inlinecmd` 行内指令 Markdown 链接 | 点击即发送指令 `ender` 为 `true` 时额外拼一段带头像的写法 源码注释提醒「由于 mqqapi 限制 该方法可能在未来某一时间失效」 |
| `global.Mozu.laTex.colorize(text, perLine, color)` | 生成 LaTeX 彩色文本 | `perLine` 为 `false` 时逐字上色 `true` 时逐行上色 默认颜色为红 橙 黄 绿 青 蓝 紫 紫红 |
| `global.Mozu.qagent`（函数形式为 `qagent(peerUid, peerName)`） | 生成 `qagent://markdown/node` 的用户卡片链接 | 用于「联系主人」这类可点击的 QQ 名片 |

另外 文件顶部还有一行独立判断：

```js
if (Config.config.Redis.global) global.Redis = Redis
```

它的作用是把 Redis 实例挂到 `global.Redis` 上 与 `interface.enable` 无关

::: info 相关开关
挂载与否由 `Config.config.Redis.global` 决定 默认配置文件里的键名就是 `global`（注释：「将Redis挂载到云崽global上」） 用锅巴面板的「全局Redis」开关或直接改 YAML 都可以
:::

## 调用示例

这些能力只在 QQBot 适配器的群里 且接口开关打开时才会被补齐 因此调用前建议做好判断：

```js
// 禁言 / 解除禁言（openid 为 QQBot 的成员 openid）
if (e.group?.muteMember) await e.group.muteMember(openid, 60)
if (e.group?.muteMember) await e.group.muteMember(openid, 0)   // time 为 0 → op: 'del'，解除禁言

// 批量：第三个参数是额外的 [{ openid, time }]，内部每 20 个成员发一次请求
if (e.group?.muteMember) {
  await e.group.muteMember(openid, 60, [
    { openid: openid2, time: 0 },   // 这一项单独解除禁言
    { openid: openid3 },            // 不写 time 就沿用第二个参数（60 秒）
  ])
}

// 移除群成员（第二个参数为 true 时同时加入群黑名单）
if (e.group?.kickMember) await e.group.kickMember(openid, false)
if (e.group?.kickMember) await e.group.kickMember(openid, true, [openid2, openid3])

// 获取入群申请列表
const joinList = e.group?.getJoinList ? await e.group.getJoinList() : false

// 获取当前群禁言列表（注意列表在 .members 里）
const muteInfo = e.group?.getGroupMuteList ? await e.group.getGroupMuteList() : []
const muted = muteInfo?.members ?? []

// 群成员：全部列表会自动翻页 单个成员直接传 openid
const members = e.group?.getMemberList ? await e.group.getMemberList() : []
const member = e.group?.getMemberInfo ? await e.group.getMemberInfo(openid) : null

// 入群审批：第二个参数 true 通过 false 拒绝
if (e.group?.approve) await e.group.approve(openid, false, '资料不完整', true)

// 撤回消息：可以一次传多个（数组或嵌套数组都行）
if (e.group?.recallMsg) await e.group.recallMsg([id1, id2])

// 机器人自己 用户信息与分享链接挂在 e 上
const bot = await e.getBotInfo?.()
const user = await e.getUserInfo?.(openid)
const shareUrl = await e.generateUrl?.('MozuInterface')

// 判断机器人在群内是否为管理员
if (e.group?.is_admin) { /* ... */ }
```

本插件自身的 Markdown 输出与可点击指令按钮（帮助 发言榜 修仙面板）就是基于 `mqqapi` `segment.markdown` `segment.button` 实现的 可以直接参考它们的用法

## 官方文档

接口的字段与返回结构以官方文档为准：<https://bot.q.qq.com/wiki/>
README 现在给的参考链接是官方 API v2 的自动生成目录：<https://bot.q.qq.com/wiki/develop/api-v2/autogen/>

## 相关页面

- [群管](/feature/group-admin)：直接调用 `QQBotApi` 实现的禁言 / 解禁
- [天选之人](/feature/chosenOne)：同样直接调用 `QQBotApi`
- [魔族陌修仙](/feature/xiuxian)：大量使用 QQBot 的 Markdown 与按钮能力
- [锅巴面板配置](/config/guoba)：接口开关的位置与用法
