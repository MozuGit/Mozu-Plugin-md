import fs from 'node:fs'
import path from 'node:path'
import { SECTIONS, SITE, type LlmsPageConfig } from './pages.mts'

function routeToFile(route: string): string {
  const clean = route === '/' ? '' : route.replace(/^\//, '')
  return route === '/' || clean === '' ? 'index.md' : `${clean.endsWith('/') ? `${clean}index` : clean}.md`
}

function fileToRoute(rel: string): string {
  const withoutExt = rel.replace(/\.md$/, '')
  if (withoutExt === 'index') return '/'
  if (withoutExt.endsWith('/index')) return `/${withoutExt.slice(0, -'index'.length)}`
  return `/${withoutExt}`
}

function joinUrl(base: string, route: string): string {
  const host = SITE.url.replace(/\/+$/, '')
  const prefix = base === '/' ? '' : base.replace(/\/+$/, '')
  return `${host}${prefix}${route}`
}

function normalizeNewlines(text: string): string {
  return text.replace(/\r\n?/g, '\n')
}

function splitFrontmatter(text: string): { data: { title?: string }; body: string } {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(text)
  if (!match) return { data: {}, body: text }
  const titleMatch = /^title:\s*(.+)$/m.exec(match[1])
  const raw = titleMatch?.[1]?.trim().replace(/^(['"])(.*)\1$/, '$2')
  return { data: raw ? { title: raw } : {}, body: text.slice(match[0].length) }
}

function findH1(body: string): string | null {
  let fenced = false
  for (const line of body.split('\n')) {
    if (/^\s{0,3}(```|~~~)/.test(line)) {
      fenced = !fenced
      continue
    }
    if (fenced) continue
    const match = /^#\s+(.+?)\s*$/.exec(line)
    if (match) return match[1]
  }
  return null
}

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function firstParagraph(body: string): string {
  let fenced = false
  for (const line of body.split('\n')) {
    if (/^\s{0,3}(```|~~~)/.test(line)) {
      fenced = !fenced
      continue
    }
    if (fenced) continue
    const text = line.trim()
    if (!text) continue
    if (/^(#{1,6}\s|:::|\||-{3,}|\*{3,}|>|- |\d+\.\s)/.test(text)) continue
    if (/^[<[]/.test(text)) continue
    const plain = stripInlineMarkdown(text)
    if (plain.length < 8) continue
    return plain.length > 120 ? `${plain.slice(0, 120)}…` : plain
  }
  return ''
}

interface PageEntry {
  route: string
  title: string
  description: string
  body: string
  file: string
  url: string
}

interface SectionEntry {
  title: string
  pages: PageEntry[]
}

const SKIP_TOP_LEVEL = new Set(['node_modules', 'public', 'README.md'])

function listMarkdownFiles(root: string, current = ''): string[] {
  const dir = path.join(root, current)
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  const found: string[] = []
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const rel = current ? `${current}/${entry.name}` : entry.name
    if (!current && SKIP_TOP_LEVEL.has(entry.name)) continue
    if (entry.name.startsWith('.')) continue
    if (entry.isDirectory()) {
      found.push(...listMarkdownFiles(root, rel))
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      found.push(rel)
    }
  }
  return found
}

function readPage(root: string, config: LlmsPageConfig, base: string): PageEntry | null {
  const file = routeToFile(config.route)
  const fullPath = path.join(root, file)
  if (!fs.existsSync(fullPath)) return null

  const text = normalizeNewlines(fs.readFileSync(fullPath, 'utf8').replace(/^\uFEFF/, ''))
  const { data, body } = splitFrontmatter(text)
  return {
    route: config.route,
    title: config.title || findH1(body) || data.title || file,
    description: config.description || firstParagraph(body),
    body,
    file,
    url: joinUrl(base, config.route),
  }
}

function collectPages(root: string, base: string): { sections: SectionEntry[]; warnings: string[] } {
  const warnings: string[] = []
  const registered = new Set<string>()

  const sections: SectionEntry[] = SECTIONS.map((section) => {
    const pages: PageEntry[] = []
    for (const config of section.pages) {
      const page = readPage(root, config, base)
      if (!page) {
        warnings.push(`「${section.title}」里的 ${config.route} 找不到源文件 ${routeToFile(config.route)} 已跳过`)
        continue
      }
      registered.add(page.route)
      pages.push(page)
    }
    return { title: section.title, pages }
  })

  // 兜底：md 里有、清单里没有的页面也要能被大模型看到 否则容易漏
  const leftovers: PageEntry[] = []
  for (const rel of listMarkdownFiles(root)) {
    const route = fileToRoute(rel)
    if (registered.has(route)) continue
    const page = readPage(root, { route, description: '' }, base)
    if (!page) continue
    warnings.push(`${page.file} 没有登记到 .vitepress/llms/pages.mts 已临时放进「其他页面」`)
    leftovers.push(page)
  }
  if (leftovers.length) {
    sections.push({ title: '其他页面', pages: leftovers.sort((a, b) => a.route.localeCompare(b.route)) })
  }

  return { sections: sections.filter((section) => section.pages.length > 0), warnings }
}

const CALLOUT_LABELS: Record<string, string> = {
  tip: '提示',
  info: '说明',
  warning: '警告',
  danger: '危险',
  details: '详情',
}

const HTML_TAGS = [
  'a', 'abbr', 'article', 'aside', 'b', 'blockquote', 'br', 'button', 'center', 'code', 'dd', 'del',
  'details', 'div', 'dl', 'dt', 'em', 'figcaption', 'figure', 'footer', 'h1', 'h2', 'h3', 'h4', 'h5',
  'h6', 'header', 'hr', 'i', 'iframe', 'img', 'input', 'ins', 'kbd', 'label', 'li', 'mark', 'nav', 'ol',
  'p', 'pre', 's', 'section', 'small', 'source', 'span', 'strong', 'sub', 'summary', 'sup', 'table',
  'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'u', 'ul', 'video',
].join('|')

const HTML_TAG_RE = new RegExp(`</?(?:${HTML_TAGS})(?:\\s[^<>]*)?/?>`, 'gi')

/**
 * 把一页 md 变成「离开 VitePress 也能读」的纯 Markdown：
 * 去掉页面自己的 H1（合并文件会加）、Vue 组件、HTML 标签、`:::` 容器语法，
 * 并把 `/guide/install` 这类站内链接补成完整地址。
 */
export function cleanupBody(body: string, page: { title: string; url: string; base: string }): string {
  const toAbsolute = (target: string): string =>
    target.startsWith('/') && !target.startsWith('//') ? joinUrl(page.base, target) : target

  const inline = (line: string): string =>
    line
      .replace(
        /<a\s[^<>]*?href="([^"]+)"[^<>]*>([^<>]*)<\/a>/gi,
        (_, href: string, label: string) => `[${label.trim()}](${toAbsolute(href)})`,
      )
      .replace(/<[A-Z][\w.]*(?:\s[^<>]*)?\/>/g, '')
      .replace(HTML_TAG_RE, '')
      // 页内锚点合并后会失去归属 补上所在页面的地址
      .replace(/\]\(#([^)\s]*)\)/g, (_, anchor: string) => `](${page.url}#${anchor})`)
      .replace(/\]\((\/[^)\s]*)\)/g, (_, target: string) => `](${toAbsolute(target)})`)
      .replace(/\s+$/, '')

  const out: string[] = []
  const stack: string[] = []
  let fenced = false
  let removedTitle = false

  for (const line of body.split('\n')) {
    if (/^\s{0,3}(```|~~~)/.test(line)) {
      fenced = !fenced
      out.push(line.replace(/\s+$/, ''))
      continue
    }
    if (fenced) {
      out.push(line.replace(/\s+$/, ''))
      continue
    }

    if (!removedTitle) {
      const h1 = /^#\s+(.+?)\s*$/.exec(line)
      if (h1) {
        removedTitle = true
        if (h1[1] === page.title) continue
      }
    }

    if (/^\s*:::\s*$/.test(line)) {
      const type = stack.pop()
      if (type && type !== 'code-group') out.push('')
      continue
    }

    const open = /^\s*:::\s*([A-Za-z][\w-]*)\s*(.*?)\s*$/.exec(line)
    if (open) {
      const [, type, heading] = open
      stack.push(type)
      // code-group 只是把几段等价代码分组 语法本身没有信息量 直接摊平
      if (type === 'code-group') continue
      const label = CALLOUT_LABELS[type] ?? type
      if (out.length > 0 && out[out.length - 1].trim() !== '') out.push('')
      out.push(heading ? `**${label}：${heading}**` : `**${label}**`, '')
      continue
    }

    out.push(inline(line))
  }

  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`
}

export function renderIndex(sections: SectionEntry[], base: string): string {
  const lines = [`# ${SITE.name}`, '', `> ${SITE.summary}`, '']
  for (const paragraph of SITE.intro) lines.push(paragraph, '')

  for (const section of sections) {
    lines.push(`## ${section.title}`, '')
    for (const page of section.pages) {
      lines.push(`- [${page.title}](${page.url})${page.description ? `: ${page.description}` : ''}`)
    }
    lines.push('')
  }

  lines.push('## Optional', '')
  for (const link of SITE.optional) lines.push(`- [${link.title}](${link.url}): ${link.description}`)
  lines.push('')

  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`
}

export function renderFull(sections: SectionEntry[], base: string): string {
  const header = [
    `# ${SITE.name} 文档全文`,
    '',
    `> ${SITE.summary}`,
    '',
    `以下内容由构建脚本从站内 Markdown 源文件合并生成，页面索引见 ${joinUrl(base, '/llms.txt')}。`,
  ].join('\n')

  const blocks: string[] = []
  for (const { pages } of sections) {
    for (const page of pages) {
      const body = cleanupBody(page.body, { title: page.title, url: page.url, base })
      blocks.push(`# ${page.title}\n\n来源：${page.url}\n\n${body}`.trimEnd())
    }
  }

  return `${header}\n\n${blocks.join('\n\n---\n\n')}\n`
}

interface LlmsSiteConfig {
  srcDir?: string
  root?: string
  outDir: string
  site?: { base?: string }
}

export async function writeLlmsFiles(siteConfig: LlmsSiteConfig): Promise<void> {
  const root = siteConfig.srcDir || siteConfig.root || process.cwd()
  const base = siteConfig.site?.base || '/'
  const { sections, warnings } = collectPages(root, base)

  for (const warning of warnings) console.warn(`[llms] ${warning}`)

  const indexText = renderIndex(sections, base)
  const fullText = renderFull(sections, base)

  await fs.promises.mkdir(siteConfig.outDir, { recursive: true })
  await Promise.all([
    fs.promises.writeFile(path.join(siteConfig.outDir, 'llms.txt'), indexText, 'utf8'),
    fs.promises.writeFile(path.join(siteConfig.outDir, 'llms-full.txt'), fullText, 'utf8'),
  ])

  const pageCount = sections.reduce((total, section) => total + section.pages.length, 0)
  const fullKb = (Buffer.byteLength(fullText, 'utf8') / 1024).toFixed(1)
  console.log(`[llms] llms.txt（${pageCount} 个页面）与 llms-full.txt（${fullKb} KB）已写入 ${siteConfig.outDir}`)
}

export function llmsDevPlugin() {
  return {
    name: 'mozu:llms-txt',
    apply: 'serve' as const,
    configureServer(server: { middlewares: { use: (handler: unknown) => void }; config: { root: string; base: string } }) {
      server.middlewares.use((req: { url?: string }, res: any, next: (error?: unknown) => void) => {
        const pathname = (req.url || '').split('?')[0]
        const name = pathname.split('/').pop()
        if (name !== 'llms.txt' && name !== 'llms-full.txt') return next()

        try {
          const base = server.config.base || '/'
          const { sections } = collectPages(server.config.root, base)
          const text = name === 'llms.txt' ? renderIndex(sections, base) : renderFull(sections, base)
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.setHeader('Cache-Control', 'no-cache')
          res.end(text)
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
