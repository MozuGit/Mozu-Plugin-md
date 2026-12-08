# 更新日志

::: info 本页由作者手动维护 且只保留最新版本
这里不会自动同步 Git 提交
想了解全部改动 请直接看 [提交记录](https://github.com/MozuGit/Mozu-Plugin/commits/main) 与 [Releases](https://github.com/MozuGit/Mozu-Plugin/releases)
:::

## 当前版本

**v1.3.0**

这个值来自仓库根目录 `package.json` 的 `version` 字段
`model/Config/Version.js` 读取它并暴露为 `Version.Plugin_Version` 启动日志 管理台「关于」页用的都是同一个值
所以升级后只要 `package.json` 变了 版本号就会跟着变

## 1.3.0 发布后合入的改动（2026-12）

版本号仍是 `1.3.0` 但 `main` 分支又合入了一批改动 备份格式 管理台外观与群管都有变化
升级做法没变：拉代码 重装依赖 重启 旧的 `.json` 备份不用转换

### 备份改为 .mzb 二进制

| 变化 | 说明 |
| --- | --- |
| 新格式 | 备份从 JSON 数组改成 MZB v1 二进制（24 字节 `MOZUBK` 头 + 记录 + CRC32 尾） 默认文件名 `<年-月-日_时-分>.mzb` |
| XOR 混淆 | payload 用 6 字节随机 nonce 生成的密钥流做 XOR **只防止 `strings` 与文本编辑器直接读懂 不是加密** 拿到文件就能用 `pnpm backup:tool dump` 解出明文 |
| 旧备份兼容 | `restoreKeys()` 先看文件头 旧版 `.json` 仍能列出并直接还原 文件名可以带后缀也可以不带 同名时优先 `.mzb` |
| 保留策略 | `maxBackupFile` 改成按文件修改时间保留最近 N 个（旧版 `.json` 也计入） 备份清单同样只列最近 N 个 |
| 忽略范围 | `.gitignore` 的备份忽略范围从 `/backup/xiuxian/*` 扩大成 `/backup/*` |
| 新增工具 | 新增 `scripts/mzb.js` `scripts/backupFiles.js` `scripts/backup-tool.js` 与 `pnpm backup:tool` 脚本 支持 `inspect` / `dump` / `pack` / `verify` / `convert` 见[备份文件工具](/guide/update#备份文件工具) |

### 管理台

| 变化 | 说明 |
| --- | --- |
| 令牌与限流可配 | 新增 `config/panel/default/auth.yaml`：`token_ttl`（默认 `604800` 秒 `-1` 永不过期） `max_password_attempts`（默认 10） `max_code_attempts`（默认 5） 锅巴面板「魔族陌面版」分组多了「面版登录令牌」三个字段 **改后需重启** |
| 保存不再清掉 TOTP | 锅巴保存配置时如果表单没带 `totp.enabled` / `totp.secret` 会沿用当前值 此前会被清空 导致两步验证被意外关闭 |
| 外观重构 | 外观从「琉璃拟态」换成**平面配色** 三套主题：启明（浅色蓝橙）/ 星穹（浅色紫 默认）/ 霓幻（深色荧光） 强调色默认跟随主题 背景 玻璃质感 字体三个选项被移除 圆角与动效保留 |
| 外观偏好迁移 | `localStorage` 键仍是 `mozu:panel:appearance:v1` 但 `version` 升到 5 旧偏好读取时重置成「星穹 + 跟随主题」 圆角与动效保留 |
| 页面切换动画 | 顶级页面加滑入动画 兑换码 / 玩家 / 宗门 / 备份页统一交叉淡入 修掉切换时的抖动与内容区空白 |
| 登录页窄屏适配 | 移动端登录页改为上下布局 修掉横向溢出 |
| 关于页统一 | 关于页头部与其他顶级页面统一 加了标题与一行说明 |
| 修仙配置页改版 | 配置按「分组 → 配置行」铺开 数组 / 对象子表单点「编辑」进弹窗增删改 顶部有刷新与更新时间 底部常驻保存条显示「配置已同步 / 有未保存的修改」 |

### 群管

| 变化 | 说明 |
| --- | --- |
| 新增 `#针对撤回` | `#针对撤回 @某人` 把成员加入本群名单 之后他发的每条消息都会被自动撤回 `#取消针对撤回 @某人` 把成员移出名单 |
| 名单存储 | Redis set `Mozu:groupAdmin:<群号>:recallSbMsg` 没有过期时间 也没有「清空名单」命令 只能逐个取消 |
| 撤回节奏 | `QQBotApi.recallMsg()` 改成 10 条一批 批间只歇 10 毫秒 并且请求发出后不等待响应 所以撤回很快返回 失败既不在回复里体现 也不一定写日志 |

### 命名与默认值

| 变化 | 说明 |
| --- | --- |
| 接口开关改名 | 配置注释与锅巴面板从「测试接口开关」改成「调试接口开关」 说明文字改成「添加一些API接口 方便开发者调试和测试」 模块描述改成「魔族陌:调试接口」 功能不变 |
| 群管开关改名 | `groupAdmin/default/setting.yaml` 的注释与锅巴面板标签都改成「启用官机群管」 |
| OpenAI 默认模型 | 由 `deepseek-v4-flash` 改成 `deepseek-flash` 自己填过模型名的不受影响 |

### 代码与仓库

- `model/xiuxian/index.js` 统一 re-export `xiuxianText` 外部改成 `import { RegExp, xiuxianText } from '../../model/xiuxian/index.js'`
- 新增 `apps/groupAdmin/recallMessage.js`（针对撤回的消息监听） 删除 `web/src/composables/useGlassPointer.js`（指针高光随琉璃拟态一起移除）
- 换行统一为 LF `.vscode/settings.json` 开启保存时自动格式化 `.prettierignore` 忽略 `pnpm-lock.yaml` 与 `pnpm-workspace.yaml`

::: tip 这一轮升级最需要注意的三件事
1. 备份文件变成 `.mzb` 二进制 想看内容或转回 JSON 用 `pnpm backup:tool dump`
2. 旧的 `.json` 备份**不用转换**也能直接还原 别把它删了
3. 管理台外观会被重置成「星穹 + 跟随主题」 想换回来去 **设置 → 外观** 重新选
:::

## 1.3.0 的主要变化

版本号仍是 `1.3.0` 但发布后又合入了一批修复 重心在内置管理台的安全性上

### 管理台（影响最大）

| 变化 | 说明 |
| --- | --- |
| 登录态改为 7 天过期 | token 从「Redis 集合 `Mozu:panel:token` 没有 TTL」改成独立键 `Mozu:panel:token:<token>`（写入时带 `EX` `TOKEN_TTL` 默认 7 天 现在由 `config/panel/config/auth.yaml` 的 `token_ttl` 决定） **插件启动时会 `DEL` 掉旧的集合键 所以升级后所有浏览器都要重新登录** |
| 登录限流按 IP 记账 | 密码错误计数键由全局的 `Mozu:panel:password:error` 改为 `Mozu:panel:password:error:<IP>` 验证码尝试次数记在 `Mozu:panel:code:<IP>:count` 刷某一个 IP 不会再连累其他访客 |
| 新增 `trustProxy` | `config/panel/default/login.yaml` 新增 `trustProxy`（默认 `false`） 客户端 IP 改由 Express 的 `req.ip` 决定 不再无条件信任 `x-forwarded-for` **挂了 nginx / CDN 的必须按实际层数设为 `1` 或 `2`** 否则限流会把所有访客当成同一个 IP 默认值不会替你判断 请手动确认 只有把它删空或填成识别不了的值时 插件才会在启动 以及首次遇到反代请求时各警告一次 |
| 重置密码需要动态码 | 启用两步验证后 「忘记密码」流程除短信式验证码外还要填 TOTP 动态码 缺码时前端会展开输入框 |
| 密钥不再回显 | 锅巴面板不再把 `totp.secret` 发到前端 面版密码输入框换成 `InputPassword` 修仙配置的校验提前到**写文件之前** 校验失败不会留下写了一半的配置 |
| 其它加固 | 验证码由「实际只有 7 位」修正为真正的 8 位 密码比对改用 `crypto.timingSafeEqual` 退出登录无论 token 是否有效都返回成功 `lib/Redis.js` 的连接错误会打日志而不是静默吞掉 |

### 修仙

- `修仙帮助` 的正则补上结尾锚点（`#?(魔族陌)?修仙帮助$`） `修仙帮助xxx` 这类写法**不再触发**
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

::: tip 这次升级最需要注意的两件事
1. **升级后管理台要重新登录**（旧 token 会被清掉）
2. **挂了反向代理就一定要配 `trustProxy`** 否则登录限流会按代理 IP 记账 形同虚设
   做法见 [部署与安全](/webui/security)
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
e.group.approve(openid, op, rejectMsg, addBlack)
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

版本号遵循 `主版本.次版本.修订号` 当前 `1.3.0` 是正式版本号

- 数字部分变化代表功能与结构的实际变更 越大越新
- 若版本号带 `-beta.N` 之类的后缀 说明是**预发布版本** 管理台「关于」页会据此把状态标成「测试版」 远端版本更高时标「可更新」 完全一致时标「最新版」
- 想确认自己跑的是正式版还是测试版 看 `package.json` 的 `version` 有没有后缀即可

## 升级前的准备

- 备份配置：复制一份 `config/` 目录（尤其是 `config/xiuxian/config/` 那里是修仙的实际数据）
- 备份玩家数据：管理台「修仙备份」页或群内备份指令会把 `Mozu:xiuxian:*` 导出成 `.mzb`（旧版为 `.json`） 升级前跑一次更放心
- 记下当前版本号 方便升级出问题时回退对比
- 抄一份 `config/panel/config/login.yaml` 的 `host` / `port` / `password` 并记下是否启用了两步验证
  升级后旧登录态会失效 配置不对就进不去管理台

## 如何更新

插件内置了更新指令 需要**主人权限**（`apps/update.js` 里会检查 `e.isMaster`） 实际动作交给 Yunzai 的更新模块执行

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

配置文件的处理规则要记住 `default/` 里**新增的键**会在读取时与你的用户配置合并（`getDefOrConfig()` 用户配置优先） 而你已经改过的键不会被覆盖
`default/` 里新增的**整个文件**会在下次启动时被复制到 `config/`
所以升级后建议对照 [配置文件说明](/config/files) 检查有没有需要手动确认的新选项

## 更新后的自检

1. 看启动日志：确认出现 `┃ Mozu-Plugin 载入成功` 与新的版本号 且没有 `载入插件错误：<文件路径>`
   然后确认 `trustProxy` 与实际部署一致（挂了代理就改成 `1` 或 `2`）
   如果日志里出现 `[魔族陌面版] 未配置 trustProxy` 的黄色警告 说明这一项被清空了 需要补上
2. 重新登录管理台（旧 token 已被清理） 进「关于」页：版本显示应与 `package.json` 一致 状态为「最新版」
3. 打开锅巴面板：确认各功能 schema 正常加载（「魔族陌面版」分组里应能看到「反代/CDN 信任」） 改一个开关保存后能写回 yaml
4. 群里发一条 `#发言榜` 之类的轻量指令 确认消息链路正常
   有 QQBot 适配器的话再发一条 `#修仙帮助` 确认帮助页与「联系主人」入口正常

出问题时的排查思路见 [常见问题](/guide/faq) 与 [新增功能模块](/develop/module)

## 完整变更历史

- 提交记录：<https://github.com/MozuGit/Mozu-Plugin/commits/main>
- 版本发布：<https://github.com/MozuGit/Mozu-Plugin/releases>
