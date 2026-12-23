# 天选之人

一条指令的群聊小游戏：发 `天选之人` 机器人从群里随机抽一个人**当场禁言几秒**
源码是 `apps/example/chosenOne.js`（类 `MozuChosenOne`）

::: warning 会真的禁言
抽中的人会被禁言 5～60 秒
只在你自己的群里用
:::

## 使用条件

| 条件 | 说明 |
| --- | --- |
| 指令 | `天选之人` / `#天选之人`（`^#?天选之人$`） |
| 适配器 | 仅 QQBot 其他适配器静默返回 |
| 场景 | 仅群聊 |
| 开关 | `example.chosenOne.enable` 默认**开启** |
| 机器人权限 | 必须是群管理（`member_role === 'admin'`） 否则不响应 |

## 流程

1. 从群成员里随机抽一人
2. 若发送者不是主人 再取一个 0–100 的随机整数 `Math.round(Math.random() * 100)` 结果 `<= self_add_rate` 就把目标换成**发送者自己**（见下节）
3. 随机一个 5～60 秒的时长
4. 若 Redis 里记着上一轮的倒霉蛋（`Mozu:chosenOne:mute:<群号>`） 先给他解禁
5. 禁言目标并记进同一个键（TTL 等于禁言时长） 然后回复一条带「我也要玩喵~」按钮的 Markdown

每群同时只记录一个人 所以不会出现两个人一直被禁

## 发起人概率

`self_add_rate` 是 0–100 的数字（单位 %） 默认 `50` 控制发起人被换成目标的概率
源码判定就这一行：

```js
if (Math.round(Math.random() * 100) <= Config.example.chosenOne.self_add_rate && !ev.isMaster) {
  who = stripId(ev.user_id ?? ev.sender?.user_id)
  name = ev.raw?.author?.username || ev.sender?.nickname || ev.sender?.card || who || '未知'
}
```

`Math.round(Math.random() * 100)` 得到 0–100 的整数 再和 `self_add_rate` 做 `<=` 比较
也就是 `Math.round(Math.random() * 100) <= self_add_rate && !ev.isMaster`
结果命中且发送者不是主人 就把原本抽到的目标换成**发送者自己**

| 取值 | 发起人被换成目标的概率 | 说明 |
| --- | --- | --- |
| `0` | 0.5% | 不是彻底关闭 仍有小概率命中 |
| `1` | 1.5% | 旧配置 `true` 会被当作 `1` 比较 |
| `50`（默认） | 50.5% | 约五成 |
| `99` | 99.5% | 还差一点才必中 |
| `100` | 100% | 才必中 |

`self_add_rate` 填 0–99 的整数 `r` 时 概率是 `(r + 0.5) / 100` 只有 `100` 才是必中

- **主人始终不受影响**：`!ev.isMaster` 为假时不触发替换 主人发起时目标仍是正常随机抽到的人
- 命中后原随机结果作废 目标直接换成发送者自己（昵称也一起换）

::: tip `self_add_rate` 不是加权
它是在随机结果之外**再做一次判定**：命中就把目标换成发送者 原结果作废
不是给谁加权重 也不会提高其他人被抽中的概率
:::

## 配置

| 字段 | 面板名称 | 默认 | 说明 |
| --- | --- | --- | --- |
| `example.chosenOne.enable` | 天选之人开关 | `true` | 总开关 |
| `example.chosenOne.self_add_rate` | 发起人概率 | `50` | 0–100 的数字（单位：%） 锅巴面板为 `InputNumber` 最小 `0` 最大 `100` 概率见[发起人概率](#发起人概率) |

::: warning 从旧版本升级：`self_add_rate` 要手动改成数字
旧版 `self_add_rate` 是布尔开关 旧默认 `true` 时约三成概率命中
现在改成 0–100 的数字 新默认 `50`
旧配置里的 `true` / `false` **不会自动迁移成数字** 也不会再按旧语义解释
在新判定里它们分别被当作 `1` / `0` 参与比较 发起人中招概率只剩约 1.5% / 0.5% 而不是旧的约三成 / 完全关闭
读取配置时用户值优先 旧值还会盖住新默认 升级后请到 `config/example/config/chosenOne.yaml` 或锅巴面板把它手动改成 0–100 的数字：

| 旧值 | 现在被当作 | 发起人中招概率 | 怎么办 |
| --- | --- | --- | --- |
| `true` | `1` | 约 1.5% | 想接近旧版约三成可填 `30`（30.5%） 想用新默认填 `50` |
| `false` | `0` | 约 0.5% | 旧版是关闭 新值 `0` 也不等于关闭 仍有约 0.5% 概率 要彻底停用请关掉 `enable` |

`0` 不是彻底关闭 仍有约 0.5% 概率 真的不想让发起人被替换只能关掉 `enable`
:::

::: warning 更早的版本配置文件名是 `whois.yaml`
与旧代码配套的配置文件是 `config/example/config/whois.yaml` 新代码读的是 **`config/example/config/chosenOne.yaml`**
升级后插件会在 `config/example/config/` 下自动生成一份默认的 `chosenOne.yaml`（`enable: true` `self_add_rate: 50`） 旧文件不会被读取
如果之前改过这两项 请把值手动搬到新文件 再删掉旧的 `whois.yaml`
改过 `default/whois.yaml` 的话同理
搬 `self_add_rate` 时记得按新的 0–100 数字写 不要照搬布尔值
:::

## 常见问题

| 现象 | 原因 |
| --- | --- |
| 没反应 | 不是 QQBot `enable` 被关 或在私聊 |
| 机器人不回应 | 机器人不是群管理（这种情况不报错） |
| 谁都禁不了 | 机器人只有普通成员权限 旧版曾把 `member_role` 直接当真值判断 现已改成必须等于 `admin` |
| 升级后发起人几乎不中招 | 旧配置还是 `self_add_rate: true` / `false` 布尔值 手动改成 0–100 的数字 |
| 把 `self_add_rate` 设成 0 还会抽到发起人 | 正常现象 0 仍有约 0.5% 概率 不是彻底关闭 不想触发只能关掉 `enable` |
| 改不了时长 | 时长在源码中固定为 5～60 秒随机 没有配置项 |

## 相关页面

- [群管](/feature/group-admin)：同样需要机器人是群管理
- [配置文件说明](/config/files)：`config/example/` 目录
- [锅巴面板配置](/config/guoba)：`example.chosenOne.*` 两项的位置
