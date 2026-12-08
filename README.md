# Mozu-Plugin 文档站

[Mozu-Plugin](https://github.com/MozuGit/Mozu-Plugin) 的官方文档站 基于 [VitePress](https://vitepress.dev/) 构建

线上地址：**https://mozumiao.com**

## 本地开发

```sh
pnpm install
pnpm dev        # 开发预览 http://localhost:5173
pnpm build      # 构建到 .vitepress/dist
pnpm preview    # 预览构建产物
```

## 目录结构

```text
.
├─ .github/workflows/deploy.yml   # 推送 main 自动构建并发布到 GitHub Pages
├─ .vitepress
│  ├─ config.mts                  # 站点配置：导航、侧边栏、搜索、页脚
│  ├─ llms
│  │  ├─ pages.mts                # llms.txt 的站点简介与页面清单（新增页面时补这里）
│  │  └─ index.mts                # 生成 llms.txt / llms-full.txt，并挂 dev 中间件
│  └─ theme
│     ├─ index.ts                 # 主题入口（注册首页组件）
│     ├─ custom.css               # 金色主题定制
│     └─ components/HomeLinks.vue # 首页「生态 / 工具 / 社区」三列区块
├─ public                         # 静态资源（Mo.png、favicon.ico、CNAME）
├─ index.md                       # 首页（Hero + 特性卡 + 三列区块）
├─ guide/                         # 快速开始
├─ feature/                       # 功能说明
├─ config/                        # 配置说明
├─ webui/                         # 内置管理台
├─ develop/                       # 开发指南
└─ other/                         # 关于、鸣谢、更新日志
```

## 写作约定

- 每页以单个 `# 一级标题` 开头 正文从 `##` 开始
- 正文**不用中文逗号句号**：断句用空格 一口气读下来 一句一行
  全角标点只留 `：` 与 `（）`（代码里的括号另算） 需要停顿就换行 不要用 `。` `，` `；`
- 能用表格就别写段落 配置项 指令 报错原因一律上表
- 侧边栏在 `.vitepress/config.mts` 的 `sidebar()` 中维护 新增页面记得同步
- 每页底部的「在 GitHub 上编辑此页面」由 `.vitepress/config.mts` 的 `editLink` 提供 指向本仓库 `MozuGit/Mozu-Plugin-md` 的 `main` 分支
- 内部链接写 `/guide/install` 这样的绝对路径（`cleanUrls: true` 不带 `.html`）
- 可用容器：`::: tip` / `::: warning` / `::: danger` / `::: info` / `::: details 标题`
  代码组用 `::: code-group` + ` ```sh [标签] `

## llms.txt

站点带两个给大模型读的纯文本文件 它们不进仓库 由脚本从 md 现读现生成：

| 文件 | 线上地址 | 内容 |
| --- | --- | --- |
| `llms.txt` | https://mozumiao.com/llms.txt | 站点索引：一句话简介 + 按栏目分组的页面清单 每条带一句话说明 |
| `llms-full.txt` | https://mozumiao.com/llms-full.txt | 全站正文合并成的单个 Markdown 已去掉 frontmatter Vue 组件与 `:::` 容器语法 |

- `pnpm build` 结束时由 `buildEnd` 写进 `.vitepress/dist` 随站点一起发布 不需要手工维护
- `pnpm dev` 下直接打开 `/llms.txt` 与 `/llms-full.txt` 按请求现生成 改完 md 刷新就是最新结果
- 页面标题取自 md 的一级标题 正文直接读源文件 所以改文案不用回来同步
- **新增页面**时在 `.vitepress/llms/pages.mts` 对应栏目补一条 `route` + 一句话 `description` 即可
- 忘了补也不会漏：未登记的页面会被自动收进「其他页面」并在构建日志里提示 删了页面却留着条目会提示「找不到源文件」并跳过

## 许可

文档内容基于 [GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html) 发布 与主项目保持一致
