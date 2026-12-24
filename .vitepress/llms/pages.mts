export interface LlmsPageConfig {
  route: string
  description: string
  title?: string
}

export interface LlmsSectionConfig {
  title: string
  pages: LlmsPageConfig[]
}

export const SITE = {
  url: 'https://mozumiao.com',
  name: 'Mozu-Plugin',

  summary:
    '适用于 TRSS-Yunzai 的开源 QQ 机器人娱乐插件，内置魔族陌修仙、群管禁言、伪造聊天、发言统计与一套可视化配置管理台；本站是它的官方中文文档站。',

  intro: [
    '插件必须放进 Yunzai 的 `plugins/` 目录里运行，不能单独启动；运行前提是 Node.js ≥ 21 与可连接的 Redis，修仙、群管与 QQBot 接口相关功能还需要 QQBot 适配器，改用其他适配器时这些指令不会有任何反应。',
    '本站全部页面为简体中文，地址形如 `https://mozumiao.com/guide/install`（`cleanUrls` 不带 `.html`，目录首页以 `/` 结尾），按「快速开始 → 功能 → 配置 → 管理台 → 开发 → 关于」组织。',
    '下面的清单每页只给一句话说明；需要正文时请直接取 `llms-full.txt`，那是同一个清单里所有页面合并成的单个 Markdown 文件，已去掉 frontmatter、组件与 VitePress 容器语法。',
  ],

  optional: [
    {
      title: '文档全文（单文件）',
      url: 'https://mozumiao.com/llms-full.txt',
      description: '全站正文按导航顺序合并成的 Markdown 单个文件',
    },
    {
      title: '站点地图',
      url: 'https://mozumiao.com/sitemap.xml',
      description: '构建时生成的页面地址清单',
    },
    {
      title: '插件主仓库',
      url: 'https://github.com/MozuGit/Mozu-Plugin',
      description: '源码、Issues 与 Releases',
    },
    {
      title: '文档站仓库',
      url: 'https://github.com/MozuGit/Mozu-Plugin-md',
      description: '本站源码 发现文档写错可以直接改',
    },
  ],
}

export const SECTIONS: LlmsSectionConfig[] = [
  {
    title: '快速开始',
    pages: [
      {
        route: '/',
        title: '文档站首页',
        description: '站点入口 三分钟跑起来的安装命令与功能概览',
      },
      {
        route: '/guide/',
        description: '整站地图 按栏目列出全部页面 并给出第一次使用的最短路径',
      },
      {
        route: '/guide/what',
        description: '插件定位 功能模块一览 目录分层 运行前提与免责说明',
      },
      {
        route: '/guide/install',
        description: '克隆到 plugins/Mozu-Plugin 安装依赖 重启 以及怎么确认真的装上了',
      },
      {
        route: '/guide/update',
        description: '指令更新与手动 git pull 升级前检查 2.0.0 旧 JSON 备份迁移 卸载步骤 数据清理与备份还原',
      },
      {
        route: '/guide/faq',
        description: '按现象速查 指令没反应 依赖装不上 面板看不到插件 管理台与 Redis 排错',
      },
    ],
  },
  {
    title: '功能',
    pages: [
      {
        route: '/feature/xiuxian',
        description: '核心玩法与指令表 修炼 突破 闭关 切磋 双修 宗门 妖兽 秘境 灵根 兑换码 换绑ID',
      },
      {
        route: '/feature/make-message',
        description: '伪造聊天与伪造复读的语法 图片 时间戳写法 以及会被撤回的边界',
      },
      {
        route: '/feature/fayan',
        description: '发言榜日/周/月榜 发言记录清除 统计口径与称号',
      },
      {
        route: '/feature/like',
        description: 'cron 定时给指定 QQ 点赞 没有群指令 默认关闭',
      },
      {
        route: '/feature/chosenOne',
        description: '天选之人 随机抽一个群友并当场禁言几秒 可调 0–100 的发起人中招概率',
      },
      {
        route: '/feature/group-admin',
        description: 'QQBot 适配器下的禁言 解禁 撤回 针对撤回 与踢人 支持 @ 与裸 openid 默认关闭',
      },
      {
        route: '/feature/qqbot-api',
        description: '给 QQBot 适配器补的机器人 用户 群成员 禁言 入群审批 撤回等接口 默认关闭',
      },
    ],
  },
  {
    title: '配置',
    pages: [
      {
        route: '/config/guoba',
        description: '在锅巴面板里改 Redis 管理台 修仙 群管 示例功能 AI 审核 接口开关',
      },
      {
        route: '/config/files',
        description: 'config/*/default 与 config/*/config 的关系 以及每个字段的含义',
      },
      {
        route: '/config/openai',
        description: '修仙宗门名称与简介的 AI 审核 baseURL model apiKey 配置',
      },
    ],
  },
  {
    title: '管理台',
    pages: [
      {
        route: '/webui/',
        description: '插件自带的 Vue3 管理台 启动方式 端口 登录与功能范围',
      },
      {
        route: '/webui/security',
        description: '管理台密码存储 登录与 TOTP 限流 会话注销 以及反向代理与备份敏感性',
      },
    ],
  },
  {
    title: '开发',
    pages: [
      {
        route: '/develop/structure',
        description: 'apps/ model/ lib/ config/ guoba/ server/ web/ 与 .github/ PR 检查的分层职责',
      },
      {
        route: '/develop/module',
        description: '按现有约定新增一条指令 写 apps/ 文件 挂配置 接锅巴面板',
      },
      {
        route: '/develop/xiuxian-data',
        description: '境界 妖兽 秘境 丹药 功法 灵根等 YAML 数据的扩展方式',
      },
    ],
  },
  {
    title: '关于',
    pages: [
      {
        route: '/other/about',
        description: '作者 交流群 反馈渠道与赞助方式',
      },
      {
        route: '/other/thanks',
        description: '参考与致谢的开源项目',
      },
      {
        route: '/other/changelog',
        description: '最新版本的变化与升级须知 只保留最新版本',
      },
    ],
  },
]
