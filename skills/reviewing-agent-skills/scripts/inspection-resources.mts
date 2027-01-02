import { readdirSync } from 'node:fs'
import { dirname, extname, isAbsolute, relative, resolve } from 'node:path'
import { canonical, contains, escaped, finding, lineAt, maxDeepFiles, readText, splitLines, status, type Finding } from './inspection-support.mts'

const markdownLink = /!?\[[^\]\n]*\]\(\s*(<[^>\n]+>|[^\s)]+)(?:\s+[^)\n]+)?\)/g
const markdownDefinition = /^ {0,3}\[[^\]\n]+\]:\s*(<[^>\n]+>|\S+)/g
const resourcePath = /(?<![\w/.-])(?:references|scripts|assets)\/[^\s`<>\[\](){}"']+\.(?:md|txt|jsonl?|ya?ml|py|sh|[cm]?[jt]sx?|csv|tsv|html|css|sql|xml|toml|png|jpe?g|svg|pdf|docx|xlsx|pptx|zip)(?=$|[\s`\],;:#])/gi
const mcpReference = /\bmcp__[A-Za-z0-9_-]+?__[A-Za-z0-9_-]+\b/g
const riskyShell = /\bcurl\b[^\n|]*\|\s*(?:sh|bash)\b|\brm\s+-rf\b/gi
const privateFolders = new Set(['references', 'scripts', 'assets'])
const textExtensions = new Set(['.md', '.py', '.txt', '.sh', '.js', '.ts', '.mjs', '.mts', '.cjs', '.cts'])
const resources = { category: 'resources' } as const
const certainResource = { ...resources, confidence: 'certain' } as const
const presentation = { category: 'presentation' } as const

type Visible = [line: number, text: string]
type Target = [file: string, text: string]
type Heading = { line: number; level: number }

function checkHeading(row: string, line: number, previous: number | undefined, pending: Heading | undefined, findings: Finding[]) {
  const heading = /^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/.exec(row)
  if (!heading) return { previous, pending: row.trim() && !row.trim().startsWith('<!--') ? undefined : pending }
  const level = heading[1].length
  if (previous !== undefined && level > previous + 1) {
    findings.push(finding('STYLE-001', 'REVIEW', 'SKILL.md', line, '标题层级跳跃，核查组织是否清楚。',
      '按内容关系整理；这不是官方固定章节要求。', presentation))
  }
  if (pending && level <= pending.level) {
    findings.push(finding('STYLE-002', 'REVIEW', 'SKILL.md', pending.line, '标题下没有内容就进入同级或更高层章节，核查是否空章节。',
      '补实质内容或删去空标题。', presentation))
  }
  return { previous: level, pending: { line, level } }
}

export function markdownLines(body: string, start: number, findings: Finding[]): Visible[] {
  const visible: Visible[] = []
  let fence: { character: string; length: number; line: number } | undefined
  let previous: number | undefined, pending: Heading | undefined
  for (const [index, row] of splitLines(body).entries()) {
    const line = start + index, marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(row)
    if (fence) {
      if (marker && marker[1][0] === fence.character && marker[1].length >= fence.length && !marker[2].trim()) fence = undefined
      continue
    }
    if (marker) {
      fence = { character: marker[1][0], length: marker[1].length, line }
      pending = undefined
      continue
    }
    visible.push([line, row])
    const heading = checkHeading(row, line, previous, pending, findings)
    previous = heading.previous
    pending = heading.pending
    if (/\b(?:TODO|TBD|FIXME)\b|待补充|待填写/.test(row)) {
      findings.push(finding('STYLE-003', 'REVIEW', 'SKILL.md', line, '发现待填写标记，核查是否未完成指令或有意示例。',
        '交付正文应完整；保留明确标注的模板示例。', presentation))
    }
  }
  if (pending) findings.push(finding('STYLE-002', 'REVIEW', 'SKILL.md', pending.line, '末尾标题没有内容，核查是否空章节。', '补实质内容或删去空标题。', presentation))
  if (fence) findings.push(finding('STYLE-004', 'REVIEW', 'SKILL.md', fence.line, '代码围栏到文件结束仍未显式闭合，后续文字可能被包含在代码中。',
    '核查渲染与原意；Markdown 允许这种写法，不据此判官方格式失败。', presentation))
  return visible
}

function links(row: string): [string, boolean][] {
  const explicit: [string, boolean][] = [...row.matchAll(markdownLink), ...row.matchAll(markdownDefinition)].map(match => [match[1], false])
  const bare: [string, boolean][] = [...row.matchAll(resourcePath)].map(match => [match[0].replace(/[.,:;]+$/, ''),
    /(?:\bcore|其|上游|外部)\s*`?\s*$/.test(row.slice(0, match.index))])
  return [...explicit, ...bare]
}

function linkPath(target: string) {
  const link = target.replace(/^<|>$/g, '')
  if (!link || link.startsWith('#')) return undefined
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(link) || link.startsWith('//')) {
    if (/^https?:\/\//i.test(link) || link.startsWith('//')) new URL(link, 'https://placeholder.invalid')
    return undefined
  }
  const [path] = link.split(/[?#]/, 1)
  try { return decodeURIComponent(path) } catch { return path }
}

function placeholder(path: string) { return /[<>{}*]|\.\.\./.test(path) }

function targetPath(root: string, link: string) {
  try { return canonical(resolve(root, link)) } catch { return undefined }
}

function checkLink(root: string, file: string, line: number, path: string, otherBase: boolean, findings: Finding[]) {
  if (placeholder(path)) {
    findings.push(finding('RES-003', 'REVIEW', file, line, '引用含占位符，需人工区分模板与真实依赖：' + path,
      '确认示例已标注，实际依赖有具体定位。', resources))
    return
  }
  const resolved = targetPath(root, path)
  if (!resolved || !contains(root, resolved)) {
    findings.push(finding('RES-001', 'REVIEW', file, line, '引用位于 Skill 包外，需确认共享依赖及可移植性：' + path,
      '核对外部依赖，不能仅凭包外引用判为缺失。', resources))
  } else if (!status(resolved) && otherBase) {
    findings.push(finding('RES-004', 'REVIEW', file, line, '裸路径说明使用其他基准，不能按本包根确认缺失：' + path,
      '沿明确的共享包或上游来源解析，必要时补完整引用。', resources))
  } else if (!status(resolved)) {
    findings.push(finding('RES-002', 'ERROR', file, line, '明确引用的包内资源不存在：' + path, '修复路径或提供缺失文件。', certainResource))
  }
}

export function checkResources(root: string, visible: Visible[], findings: Finding[]) {
  for (const [line, row] of visible) {
    const seen = new Set<string>()
    for (const [link, otherBase] of links(row)) {
      let path: string | undefined
      try { path = linkPath(link) } catch {
        findings.push(finding('RES-005', 'REVIEW', 'SKILL.md', line, '链接无法由简单 URL 解析器解释。',
          '人工核对链接文本、目标与渲染。', resources))
        continue
      }
      if (!path || seen.has(path)) continue
      seen.add(path)
      checkLink(root, 'SKILL.md', line, path, otherBase, findings)
    }
  }
}

function directoryEntries(root: string) {
  const entries = readdirSync(root, { withFileTypes: true })
  return entries.sort((left, right) => Buffer.compare(Buffer.from(left.name), Buffer.from(right.name)))
}

function* packageEntries(root: string): Generator<{ path: string; link: boolean }> {
  for (const entry of directoryEntries(root)) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue
    const path = resolve(root, entry.name)
    yield { path, link: entry.isSymbolicLink() }
    if (entry.isDirectory()) yield* packageEntries(path)
  }
}

function siblingPrivatePaths(root: string) {
  const parent = dirname(root)
  const siblings = directoryEntries(parent).filter(({ name }) => resolve(parent, name) !== root && status(resolve(parent, name, 'SKILL.md'))?.isFile())
  if (!siblings.length) return undefined
  return new RegExp('(?<![A-Za-z0-9_.-])(?:' + siblings.map(({ name }) => escaped(name)).join('|') + ')/(?:references|scripts|assets)/[^\\s`<>\\])]+', 'g')
}

function checkPackageLink(root: string, file: string, line: number, path: string, label: string, findings: Finding[]) {
  const target = targetPath(dirname(file), path)
  if (!target) return
  if (contains(root, target)) {
    if (!status(target)) findings.push(finding('PKG-003', 'ERROR', label, line, '包内链接资源缺失：' + path,
      '修正相对路径或提供资源。', certainResource))
  } else if (isAbsolute(path) || path.split('/').some(part => privateFolders.has(part))) {
    findings.push(finding('PKG-004', 'ERROR', label, line, '依赖包外私有资源或开发机绝对路径：' + path,
      '将自有方法迁入包内；独立任务只交接兄弟技能公开 SKILL.md 入口。', certainResource))
  } else if (!status(target)) {
    findings.push(finding('PKG-005', 'REVIEW', label, line, '公共外部引用未在本机解析：' + path,
      '核对所属工作区、公开入口和交接合同；不复制公共事实。', certainResource))
  }
}

function checkPackageText(root: string, file: string, label: string, content: string, siblings: RegExp | undefined, findings: Finding[]) {
  for (const match of siblings ? content.matchAll(siblings) : []) {
    findings.push(finding('PKG-004', 'ERROR', label, lineAt(content, match.index), '引用兄弟技能私有资源：' + match[0],
      '独立任务交接公开 SKILL.md；本技能自有方法纳入本包。', certainResource))
  }
  for (const match of content.matchAll(markdownLink)) {
    let path: string | undefined
    try { path = linkPath(match[1]) } catch { continue }
    if (path && !placeholder(path)) checkPackageLink(root, file, lineAt(content, match.index), path, label, findings)
  }
}

export function checkPackage(root: string, findings: Finding[]) {
  try {
    const siblings = siblingPrivatePaths(root)
    let count = 0
    for (const { path } of packageEntries(root)) {
      const label = relative(root, path), target = targetPath(root, label)
      if (!target || !contains(root, target)) {
        findings.push(finding('PKG-001', 'ERROR', label, 1, '资源或符号链接逃逸 Skill 包。',
          '将本技能私有资源纳入包内；公共依赖使用显式引用。', certainResource))
        continue
      }
      if (extname(path).toLowerCase() !== '.md' || !status(target)?.isFile()) continue
      const content = ++count <= maxDeepFiles + 1 ? readText(target) : undefined
      if (content === undefined) {
        findings.push(finding('PKG-002', 'BLOCKED', label, 1, '包资源未完整扫描。', '补查未读资源，不得据此宣称闭合。', certainResource))
        break
      }
      checkPackageText(root, path, label, content, siblings, findings)
    }
  } catch {
    findings.push(finding('PKG-002', 'BLOCKED', 'SKILL.md', 1, '包资源未完整扫描。', '补查未读资源，不得据此宣称闭合。', certainResource))
  }
}

function scanReferenceFolder(root: string, start: string, findings: Finding[], texts: Target[]) {
  let scanned = 0
  for (const { path, link } of packageEntries(start)) {
    if (link || !textExtensions.has(extname(path).toLowerCase()) || !status(path)?.isFile()) continue
    const label = relative(root, path), actual = targetPath(root, label)
    if (!actual || !contains(root, actual)) continue
    const content = readText(actual)
    if (content === undefined) {
      findings.push(finding('SCAN-002', 'BLOCKED', label, 1, '附加文件未完整读取。', '人工补查并说明扫描限制。', resources))
      continue
    }
    scanned++
    if (texts.length >= maxDeepFiles) {
      findings.push(finding('SCAN-001', 'BLOCKED', label, 1, '达到附加文件扫描上限，此候选文件及后续相关文件未检查。', '人工补查相关文件并记录范围。', resources))
      break
    }
    texts.push([label, content])
  }
  return scanned
}

export function scanReferenceTexts(root: string, findings: Finding[]) {
  const texts: Target[] = []
  let scanned = 0
  for (const folder of ['references', 'scripts']) {
    const start = resolve(root, folder), actual = targetPath(root, folder)
    if (!actual || !contains(root, actual) || !status(start)?.isDirectory()) continue
    try { scanned += scanReferenceFolder(root, start, findings, texts) }
    catch { findings.push(finding('SCAN-002', 'BLOCKED', folder, 1, '附加文件未完整读取。', '人工补查并说明扫描限制。', resources)) }
  }
  return { scanned, texts }
}

type ToolHint = [file: string, tool: string, line: number]

function scanToolHints(file: string, text: string, observed: Map<string, ToolHint>) {
  for (const match of text.matchAll(mcpReference)) {
    const key = `${file}\0${match[0]}`
    if (!observed.has(key)) observed.set(key, [file, match[0], lineAt(text, match.index)])
  }
}

export function collectTextHints(targets: Target[], findings: Finding[], scanMcp: boolean) {
  const observed = new Map<string, ToolHint>()
  for (const [file, text] of targets) {
    if (scanMcp) scanToolHints(file, text, observed)
    for (const match of text.matchAll(riskyShell)) {
      findings.push(finding('SCRIPT-001', 'REVIEW', file, lineAt(text, match.index),
        '存在可能产生副作用的 shell 模式，也可能只是反例。', '只读核查语境，不执行目标代码。'))
    }
  }
  for (const [file, tool, line] of [...observed.values()].slice(0, 15)) {
    findings.push(finding('MCP-001', 'REVIEW', file, line, '出现 MCP 工具标识：' + tool, '核对当前工具发现和稳定合同；名称出现不是缺陷。'))
  }
  if (observed.size > 15) findings.push(finding('MCP-002', 'REVIEW', 'SKILL.md', 1, 'MCP 引用线索超过显示上限。', '按任务核查其余引用。'))
}
