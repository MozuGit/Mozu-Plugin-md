# 内置管理台

Mozu-Plugin 自带一个网页管理台（页面标题 `魔族陌 - MozuAdmin`） 不用进群 不用记指令 就能看修仙数据 改修仙配置 发兑换码 管玩家和宗门 做备份

## 它是怎么起来的

插件根目录的 `index.js` 在加载业务模块之前会先尝试启动服务：

```js [index.js]
try {
  await import('./server/index.js')
} catch (err) { logger.error("[魔族陌面版] 服务器启动失败：", err) }
```

服务启动失败只会打一条日志 不影响机器人的其他功能
服务本体是 Express：`app.use(express.json())` 把 `server/router/index.js` 挂到 `/api` 用 `express.static()` 暴露 `server/static` 目录 并让 `GET /` 返回 `server/static/index.html`

## 访问地址与端口

| 项目 | 真实取值 |
| --- | --- |
| 默认端口 | `11451`（来自 `config/panel/config/login.yaml` 的 `port`） |
| 监听地址 | `0.0.0.0` 即所有网卡都可访问 |
| 展示地址 | `login.yaml` 的 `host` 填 `auto` 时自动获取本机公网 IP（结果缓存到 Redis 键 `Mozu:remote-ip` 有效期 24 小时） 这一步的 Redis 查询带 3 秒超时 获取 IP 带 5 秒超时 超时只打一条警告并跳过 不会卡住启动 |
| 真实客户端 IP | 由 `login.yaml` 的 `trustProxy` 决定（对应 `app.set('trust proxy', ...)` 默认 `false`） 登录限流按它记账 见 [部署与安全](/webui/security) |
| 本地地址 | `http://127.0.0.1:11451` |
| 端口非法时 | 端口不是 1–65535 的整数就只记一条「端口配置无效 面版未启动」 服务不启动 |

启动成功时日志里会打印两行地址——**外网地址那一行只在 `host` 为 `auto` 时出现**：

```text
┃ 外网地址：http://<本机公网IP>:11451
┃ 本地地址：http://127.0.0.1:11451
```

前端路由用的是 hash 模式（`createWebHashHistory`） 所以具体页面的地址形如 `http://127.0.0.1:11451/#/xiuxian/player`

::: warning 别把端口直接暴露到公网
管理台默认不带 HTTPS 密码与登录 token 都是明文 HTTP 传输
对外提供访问请走反向代理 做法见 [部署与安全](/webui/security)
:::

## 登录方式

登录页是路由 `login`（`/login`） 采用单列居中布局 品牌区在上 密码表单在下 手机端不再分左右两栏
页面加载时会查询两步验证状态 启用了 TOTP 就直接显示 6 位动态验证码输入框 查询失败时 第一次提交也会由服务端返回的 `needTotp` 触发前端展开输入框

| 环节 | 说明 |
| --- | --- |
| 密码 | 新页面**直接提交密码** 不再在前端先做 SHA-256 服务端用 scrypt 校验 比对对象是 `config/panel/config/login.yaml` 的 `password` 详见[部署与安全](/webui/security) |
| 密码为空 | 直接返回「未设置密码」 无法登录 请先设一个 |
| 连续输错 | 同一个 IP 的登录失败计数达到 `panel.auth.max_password_attempts`（默认 10 次）后提示「登录尝试次数过多，请60秒后重试」（计数键 `Mozu:panel:password:error:<IP>` 从首次失败起 60 秒过期） 密码错误与 TOTP 动态码错误合并计数 |
| 两步验证 | `totp.enabled` 为 `true` 时 密码正确还不够 必须再填一次 6 位动态码（`lib/TwoFactorAuth.js` 用 `speakeasy` 校验 容错窗口 1） 任一因子不对都统一提示「密码或动态验证码错误」 |
| 忘记密码 | 登录页「忘记密码」→ 获取验证码（8 位数字 打印在机器人日志里 5 分钟有效 同 IP 未过期时不能重复获取）→ 用验证码 + 新密码重置 新密码要求 6～128 位 累计尝试超过 `panel.auth.max_code_attempts`（默认 5 次）会作废验证码并锁定 5 分钟 **启用了两步验证时还要一起填动态码** 缺码时服务端返回 `needTotp` 页面会展开动态码输入框 重置成功会注销所有登录 token |
| 登录态 | 登录成功返回一串随机的 32 字节 token 浏览器存在 `localStorage` 服务端以 Redis 键 `Mozu:panel:token:<token>` 保存 **有效期由 `config/panel/config/auth.yaml` 的 `token_ttl` 决定**（默认 7 天 `-1` 表示永不过期） |
| 退出 | 到 **设置 → 安全 → 退出登录** 用 `POST` 调 `/api/login?action=exit` 删掉该 token 键 无论 token 是否还有效都返回成功 |

如果想连动态码一起省掉 就到 **设置 → 安全** 启用或关闭两步验证 开关与生成密钥都要填当前访问密码 启用或关闭成功后其他设备的登录态会失效
验证器丢了可以用锅巴面板的「强制关闭TOTP」按钮 它同时会注销所有登录令牌
登录页左右分栏的旧布局已移除 窄屏与桌面统一为单列居中

## 页面清单

路由与页面文件名取自 `web/src/router/index.js`：

| 路径 | 路由 name | 页面文件 | 能做什么 |
| --- | --- | --- | --- |
| `/login` | `login` | `login.vue` | 密码 + 动态码登录 忘记密码重置 |
| `/` | — | — | 重定向到 `/login` |
| `/xiuxian` | `xiuxian` | `xiuxian/home.vue` | 首页：修仙人数 宗门数量 活跃分析 |
| `/xiuxian/home` | — | — | 重定向到 `/xiuxian` |
| `/xiuxian/config` | `xiuxianConfig` | `xiuxian/config.vue` | 修仙配置：按 schema 渲染并保存 一键重置 |
| `/xiuxian/cdk` | `xiuxianCdk` | `xiuxian/cdk.vue` | 兑换码操作：卡片列表 搜索筛选排序 分页 增删改查与使用记录管理 |
| `/xiuxian/player` | `xiuxianPlayer` | `xiuxian/player.vue` | 玩家管理：检索与编辑玩家数据 |
| `/xiuxian/sect` | `xiuxianSect` | `xiuxian/sect.vue` | 宗门管理：检索与编辑宗门数据 |
| `/xiuxian/backup` | `xiuxianBackup` | `xiuxian/backup.vue` | 修仙备份：备份 还原 删除 |
| `/index` | `index` | `index.vue` | 占位页（只有一句「插件主页」） 实际会被弹回 `/xiuxian` |
| `/settings` | — | `settings.vue` | 设置外壳 进入后自动跳到 `/settings/appearance` |
| `/settings/appearance` | `settingsAppearance` | `settings/appearance.vue` | 外观：主题 圆角 动效 |
| `/settings/security` | `settingsSecurity` | `settings/security.vue` | 安全：修改密码 退出登录 双重验证（TOTP） |
| `/about` | `about` | `about.vue` | 关于：版本 作者 链接 联系方式 |

侧边栏只有三项：**魔族陌修仙** **设置** **关于**
进入「魔族陌修仙」后顶部再用一排按钮切换 首页 / 修仙配置 / 兑换码操作 / 玩家管理 / 宗门管理 / 修仙备份 进入「设置」后则在 **外观 / 安全** 两个子页之间切换

::: details 为什么访问 `#/index` 会跳走
`web/src/App.vue` 里维护了一份允许的路由 name 列表（`xiuxian` `xiuxianHome` `xiuxianConfig` `xiuxianCdk` `xiuxianPlayer` `xiuxianSect` `xiuxianBackup` `settingsAppearance` `settingsSecurity` `about`） 不在列表里的页面会被 `router.push('/xiuxian')` 弹回修仙首页——`index` 就是被弹回的那个
:::

## 各功能页说明

### 首页（`/xiuxian`）

- 页面顶部是「数据概览」标题与一句说明 右上角显示「更新于 HH:mm:ss」与一个刷新按钮（只重拉数据 不刷新浏览器）
- 「修仙概况」卡片：修仙人数 宗门数量 **昨日新增（新注册）** 三个统计值
- 「修仙活跃分析」卡片：右侧一排胶囊按钮切换 **近 7 天 / 近 10 天 / 近 14 天 / 近 30 天 / 近一年**
 下方显示今日活跃人数与「近 N 天平均人数」（选近一年时是月均） 再下面是趋势图
- 点趋势图的某一天（近一年则点某个月）会弹窗列出当天活跃玩家 含修仙 ID 与 openid openid 可点击复制
- 数据来自 `GET /api/xiuxian/getInfo?range=N` 与 `GET /api/xiuxian/get_active_players?date=`（近一年用 `?month=`）

::: tip 手机上趋势图要左右滑
窄屏下趋势图会变成可横向滑动的长图 拖动图表就能看更早或更晚的数据
图下方会给一行提示（`左右滑动图表 查看完整趋势`） 滑到两端时变成「向右滑动图表 查看更早数据」 / 「向左滑动图表 查看后续数据」
:::

### 修仙配置（`/xiuxian/config`）

- 页面直接复用锅巴面板的 schema（`guoba/schemas/xiuxian.js`）按「分组 → 配置行」渲染 字段与含义见 [锅巴面板配置](/config/guoba)
- 数组与对象类的子表单不铺在主页面 点行上的「编辑」在弹窗里增删改 弹窗里会显示「已配置 N 项」与每项的摘要
- 顶部显示「更新于 HH:mm:ss」与刷新按钮 底部保存条标明「配置已同步」或「有未保存的修改」
- cron 类字段旁边有「选择」预设下拉 群号类字段用群选择器填写
- 保存后逐项写入 `config/xiuxian/config/*.yaml`
 保存前会校验境界表非空 丹药 / 功法 / 秘境数组格式 丹药与功法 `id` 不重复 灵根 `id` 不重复 灵根四档概率齐全且非负总和为 100 任一不过整次保存被拒绝
- 「确认重置」按钮把 `config/xiuxian/default/` 整个覆盖到 `config/xiuxian/config/` **不可撤销** 重置后会重新加载修仙配置缓存 重载失败会提示重启 Yunzai

### 兑换码操作（`/xiuxian/cdk`）

- 兑换码以卡片网格展示 每张卡片有类型标签（通用 / 专属） 强制标签 修改与删除按钮 使用情况以及逐条奖励（修为 / 灵石） 专属码还会显示使用人与使用时间
- 工具栏支持「添加兑换码」「批量删除」 可按兑换码或使用人搜索 快速筛选 全部 / 未使用 / 已使用 / 通用 / 专属 以及排序 默认 / A→Z / Z→A / 通用优先 / 强制优先 / 按修为 / 按灵石
- 列表默认每页 12 个 可切 12 / 24 / 48 支持全选本页 筛选后仍保留跨页选择 有不在当前筛选里的已选项时会显示数量提示
- 添加 / 修改弹窗可填通用开关 强制设置开关 修为与灵石列表（每行一个） 修改时还能维护使用记录：通用码按「使用人ID + 使用时间」添加或删除 专属码可切换使用状态并补填使用人ID与时间
- 新建同名兑换码会被拒绝 并提示直接编辑或先删除 兑换码名最长为 256 个字符 新增时不能带换行或控制字符 修为 / 灵石奖励必须是安全整数数组 每类最多 1000 项且总和不能溢出
- 数据落在 Redis（`Mozu:xiuxian:cdks` 与 `Mozu:xiuxian:cdk:<名称>`） 改动即时生效

### 玩家管理（`/xiuxian/player`）

- 顶部显示当前玩家总数
 筛选条件有：修仙ID（文本） 修为（支持 `包含` `=` `>` `<` `>=` `<=` 六种比较符） 灵石（同样的六种比较符） 境界（下拉 选项取自境界表） 灵根（下拉 选项取自灵根表） 性别（男 / 女 / 未设置） 另有「重置」按钮清空条件
- 「编辑玩家信息」可修改：修为 灵石 境界 灵根 性别 当前使用称号 以及称号列表（称号名 获得时间 到期时间）
- 保存前后端会校验：修为与灵石为非负整数 境界和灵根必须存在于配置表 性别只能是男 / 女 / 未设置 当前称号索引不能超过称号列表长度 没有可更新字段或不合法时返回明确错误

### 宗门管理（`/xiuxian/sect`）

- 显示当前宗门总数
 列表含宗门名称 等级 简介 经验 无需审核状态
- 「编辑宗门信息」可修改：宗门名称 宗门等级（上限为 `sect_level` 的级数） 宗门描述 宗门经验 无需审核
- 保存前后端会校验：宗门名称非空且最多 100 个字符 宗门简介最多 1000 个字符 等级在 `1` 到 `sect_level` 级数之间 宗门经验非负 `noAudit` 只接受布尔值或 0 / 1 不合法时返回明确错误

### 修仙备份（`/xiuxian/backup`）

- 备份列表只读取 `backup/xiuxian/` 下的 `.mzb` 文件 旧版 `.json` 不显示 不能还原 不计入保留数量 也不会被自动删除 确认不需要后可手动删
- 「手动备份」可自定义文件名（留空则用时间戳生成） 新文件一律保存为 `.mzb` 二进制 重名时自动追加 `-2` 这样的后缀 不覆盖已有文件 还支持还原（二次确认） 删除 批量删除
- 还原前会先把当前 `Mozu:xiuxian:*` 自动保存为 `pre-restore-<时间>.mzb` 安全快照 并按全量恢复处理：备份里没有的 `Mozu:xiuxian:*` 键会被清除 空备份 含不匹配 `Mozu:xiuxian:*` 的 key 或损坏记录会被拒绝 安全快照已生成时 还原成功与失败的提示都会给出快照文件名
  备份文件的位置与敏感性见 [部署与安全](/webui/security)

### 设置·外观（`/settings/appearance`）

全是纯前端偏好 **保存在浏览器 `localStorage`（键 `mozu:panel:appearance:v1`）** 不影响机器人 换浏览器或清缓存就会回到默认
改完立即生效 页面右上角有「恢复默认」

| 分组 | 可选项 |
| --- | --- |
| 主题 | 启明（浅色蓝橙）/ 星穹（浅色紫 默认）/ 霓幻（深色荧光） |
| 界面圆角 | 紧凑 / 默认 / 圆润 |
| 界面动效 | 完整 / 减弱 / 关闭 |

- 强调色选项已经移除 按钮 链接与高亮状态一律使用当前主题的主色
- 霓幻主题会同时把 `html[data-mode]` 置为 `dark` 浏览器滚动条与表单控件也跟着变深
- 读取旧偏好时逐个字段校验 主题 圆角 动效中不合法的那个字段会单独回到默认值 旧版留下的 `accent` `version` 字段直接忽略

### 设置·安全（`/settings/security`）

- **账号安全 → 访问密码**：修改管理台密码 需要填当前密码
 启用了两步验证时还要填动态码
 新密码 6～128 位且不能与当前密码相同
 改完会**签发新 token 并注销其他所有登录** 详见 [部署与安全](/webui/security)
- **账号安全 → 退出登录**：就是原来的「退出登录」 从侧边栏搬到了这里
- **双重验证 → Authenticator**：启用前先填当前访问密码 再用验证器 App 扫二维码
 扫不了就手动输入密钥
 输入 App 生成的 6 位验证码完成启用
 启用或关闭成功后其他设备的登录态会被注销 关闭还需要当前访问密码与动态码 密钥随后从 `login.yaml` 的 `totp.secret` 中清空

### 关于（`/about`）

- 显示插件版本并与远端 `package.json` 比对 提示是否有新版本
 显示作者与插件链接（GitHub / Gitee / GitCode） 联系方式（QQ QQ群 爱发电）

## 接口一览

浏览器能做的操作都对应 `/api` 下的接口 除 `/api/login` 外都需要 `Authorization: Bearer <token>`：

| 接口 | 说明 |
| --- | --- |
| `POST /api/login` | 不带 `action` 即登录 `?action=get_code` 取验证码 `reset_password` 重置密码 `change_password` 修改密码（需登录态） `exit` 退出登录 `get_code_ttl` 查询剩余时间可 GET 也可 POST 其余动作传 GET 会返回 405 |
| `GET/POST /api/login/tfa` | `?action=status` 查状态（可 GET/POST） `create` / `enable` / `delete` 管理两步验证（只接受 POST） |
| `GET /api/xiuxian/getInfo` | 修仙人数 宗门数量 近 10 天活跃人数 |
| `GET /api/xiuxian/get_active_players` | 指定日期（`?date=`）的活跃玩家列表 |
| `GET/POST /api/xiuxian/config` | `get_config` / `get_config_elements` / `save_config` / `reset` / `get_groups` |
| `GET/POST /api/xiuxian/cdk` | `getlist` / `add` / `modify` / `delete` |
| `GET/POST /api/xiuxian/player` | `getlist` / `modify` / `getrealm` / `getsroot` |
| `GET/POST /api/xiuxian/sect` | `getlist` / `modify` |
| `GET/POST /api/xiuxian/backup` | `getlist` / `backup` / `restore` / `delete` restore 会自动先生成 `pre-restore-*.mzb` 安全快照并在响应里返回 `safetyBackup` 文件名 |
| `GET /api/about/getInfo` | 插件版本 作者与最新版本 |

::: tip 401 只在公共层处理一次
页面里的请求统一走 `web/src/api/http.js`：它自动带上 `Authorization` 头 把响应解包成 `data` 并把失败包成带 `code` / `status` 的 `ApiError`
`web/src/main.js` 里注册了 401 回调 任何接口返回 401 都会清掉 `localStorage.token` 提示「token过期或无效」并跳回 `/login`
所以页面代码里看不到零散的 401 判断 自己写新页面时也**不要**再抄一遍 直接用 `request()` / `requestRaw()` 就行
:::

## 界面：平面配色主题

管理台现在是一套**平面配色**皮肤 **常驻 没有单独的开关**
三套主题切换的是一组 `--lg-*` CSS 变量 代码集中在 `web/src/styles/liquid-glass.css`（文件名沿用历史名字 内容早已换成平面样式） 偏好由 `web/src/composables/useAppearance.js` 管理 都在 `web/src/main.js` 里一次性引入
页面骨架（大标题 一行说明 胶囊导航 分区卡片 表格空状态）则统一在 `web/src/styles/page.css` 里 修仙几个子页与设置页现在共用同一套结构

直接能看到的：

- **主题**：启明（白底 蓝橙）/ 星穹（浅紫 默认）/ 霓幻（深色荧光） 切换时背景 卡片 文字 边框 阴影整套换掉
- **主色**：强调色设置已移除 按钮 链接与高亮状态固定跟随当前主题的主色
- **平面卡片**：纯色背景 + 1px 细边框 + 轻阴影 没有背景模糊与指针高光（`--lg-blur` 全为 0）
- **圆角**：紧凑 / 默认 / 圆润三档 统一作用到卡片 弹窗与控件
- **动效**：完整 / 减弱 / 关闭 页面切换与卡片悬浮都受它控制
- **字体**：固定用**系统字体**（`-apple-system` / `Segoe UI` / `PingFang SC` 等） 2026-12 起不再提供可切换的 Loli 字体

要改配色 动 `liquid-glass.css` 里 `:root` 下的 `--lg-*` 变量即可 例如 `--lg-brand`（主色） `--lg-radius`（圆角） `--lg-surface`（卡片底色）
主题切换与深色模式由 `useAppearance.js` 写入 `data-theme` / `data-mode` 再把对应变量挂到 `documentElement` 上

它会跟着系统设置自动降级 不需要手动处理：系统开了「减少动态效果」时动画自动收敛 窄屏会收起侧边栏并压缩间距

## 静态资源与源码

管理台页面**不是**运行时编译的源码 而是构建产物：Express 用 `express.static()` 提供 `server/static/` 里面是 `index.html` 与 `assets/`（`index.js` `index2.js`… `index.css`）

除此之外还有**第二个静态目录** `web/public/`：

```js
app.use(express.static(path.join(__dirname, 'static')))
app.use(express.static(path.join(__dirname, '..', 'web', 'public')))
```

| 资源 | 浏览器地址 | 实际文件 |
| --- | --- | --- |
| 图标 | `http://<主机>:11451/Mo.png` | `<插件>/web/public/Mo.png` |
| favicon | `http://<主机>:11451/favicon.ico` | `<插件>/web/public/favicon.ico` |

::: danger 别再只拷 `server/` 目录
`vite.config.js` 设了 `copyPublicDir: false` 构建时**不会**把 `web/public/` 复制进 `server/static`
所以 `server/static` 不是自包含的：只拷 `server/` 能正常启动 但图标 favicon 全部 404（`express.static` 不校验目录是否存在 只会静默 404） 表现为 logo 变破图 标签页没图标

部署或打包时请把 `web/public/` 一起带上
2026-11 之前这些文件放在插件根目录的 `public/` 已随前端整体迁入 `web/`
:::

源码在 `web/src/` 下：Vue 3 + ant-design-vue + vue-router 入口 `web/src/main.js` 壳组件 `web/src/App.vue` 页面在 `web/src/views/`

| 位置 | 内容 |
| --- | --- |
| `web/` | 前端根目录（Vite 的 `root`） `web/index.html` 是入口模板 |
| `web/src/` | 前端源码（改这里） |
| `web/src/styles/liquid-glass.css` | 全局主题变量与 Ant Design 重绘（三套平面配色） |
| `web/src/styles/appearance.css` | 动效强度：减弱 / 关闭 |
| `web/src/styles/page.css` | 分区页通用骨架与移动端样式（原 `settings.css` 改名而来） |
| `web/src/api/http.js` | 唯一的请求出口：带 token 解包 `data` 处理 401 抛 `ApiError` |
| `web/src/composables/useAppearance.js` | 外观偏好：主题 圆角 动效 写入 `localStorage` |
| `web/src/composables/useMobile.js` | 768px 断点的响应式判断 窄屏时外壳自动收起侧边栏 |
| `web/src/composables/useAuthGuard.js` | 页面级登录检查：没 token 就提示「请先登录」并跳 `/login` |
| `web/src/composables/useSessionCache.js` | `sessionStorage` 列表缓存（默认 5 分钟） 减少来回切页时的重复请求 |
| `web/src/composables/useVisibilityRefresh.js` | 标签页重新可见时再拉一次数据 |
| `web/src/constants/table.js` | 表格统一文案：`createTableLocale()` 管空状态与「取消排序」 |
| `server/static/` | 构建产物（浏览器实际加载的文件） |
| `web/public/` | 不参与打包的静态资源：图标 `Mo.png` `favicon.ico` |
| `vite.config.js` | 构建配置：`root: 'web'` `outDir: '../server/static'` `copyPublicDir: false` 输出文件名统一走 `assets/index.*` |
| `package.json` 的 `scripts.build` | `vite build` |

要重新构建前端 在插件目录执行：

```sh
pnpm build
```

它会按 `vite.config.js` 把产物写到 `server/static/`（`emptyOutDir: true` 会先清空旧产物 也不会碰 `web/public/`）
构建完刷新浏览器即可看到新页面 **不需要重启机器人**（静态文件是每次请求实时读盘的）

::: info 只改配置不用构建
管理台的页面结构是固定的 日常改数值 开关 发兑换码都不需要动前端
只有改 `web/src/` 下的页面代码才需要重新 `pnpm build`
:::

## 相关链接

- [部署与安全](/webui/security)
- [配置文件说明](/config/files)
- [锅巴面板配置](/config/guoba)
