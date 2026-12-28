import { createRequire } from 'node:module'
import { basename } from 'node:path'
import type * as YAML from 'yaml'
import { charCount, dsh, escaped, finding, lineAt, reference, spec, type Finding, type Profile } from './inspection-support.mts'

const standardFields = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'])
const dshFields = new Set(['whenToUse', 'disable-model-invocation', 'user-invocable'])
const legacyFields = new Set(['disableModelInvocation', 'modelInvocable', 'userInvocable'])
const switchValues = new Set(['true', 'false', 'yes', 'no', 'on', 'off', '1', '0'])
const uncertainValues = new Set(['true', 'false', 'null', '~', '.nan', '.inf', '+.inf', '-.inf'])
const official = { confidence: 'certain', basis: 'official-spec', source: spec, category: 'metadata' } as const
const runtime = { confidence: 'certain', basis: 'target-runtime', source: dsh, category: 'metadata' } as const
const ownPackage = createRequire(import.meta.url)

type MetadataError = (id: string, key: string, message: string, basis?: string, source?: string) => void

export function loadYaml() {
  try {
    const manifest = ownPackage('./package.json')
    const dependency = ownPackage('./node_modules/yaml/package.json')
    if (dependency.version === manifest.dependencies.yaml) return ownPackage('./node_modules/yaml') as typeof YAML
  } catch { return undefined }
}

function dshFrontmatter(text: string, findings: Finding[]): [string | undefined, string] {
  const open = /^---\r?\n/.exec(text)
  if (!open) {
    findings.push(finding('DSH-005', 'ERROR', 'SKILL.md', 1, '该 DSH 版本要求首行严格为 ---，不会去除 BOM 或分隔符尾空白。',
      '使首行仅包含 ---；LF 与 CRLF 均可。', runtime))
    return [undefined, text]
  }
  const rest = text.slice(open[0].length)
  const close = /(?:^|\n)---(?:\r?\n|\r?$)/.exec(rest)
  if (close) return [rest.slice(0, close.index + Number(close[0].startsWith('\n'))), rest.slice(close.index + close[0].length)]
  findings.push(finding('DSH-005', 'ERROR', 'SKILL.md', 1, '未找到该 DSH 版本要求的独立 --- 结束分隔符。',
    '使用纯 --- 行及 LF 或 CRLF 换行。', runtime))
  return [undefined, text]
}

export function frontmatter(text: string, profile: Profile, findings: Finding[]): [string | undefined, string] {
  if (profile === 'dsh') {
    const result = dshFrontmatter(text, findings)
    if (result[0] !== undefined) return result
    text = text.replace(/^\ufeff/, '').replace(/\r\n|\r/g, '\n')
  }
  const open = /^---[ \t]*(?:\n|$)/.exec(text)
  if (!open) return [undefined, text]
  const rest = text.slice(open[0].length)
  const close = /(?:^|\n)---[ \t]*(?:\n|$)/.exec(rest)
  if (!close) return [undefined, text]
  return [rest.slice(0, close.index + Number(close[0].startsWith('\n'))), rest.slice(close.index + close[0].length)]
}

function fieldLine(text: string, key: string) {
  const match = new RegExp('^' + escaped(key) + '\\s*:', 'm').exec(text)
  return match ? lineAt(text, match.index) + 1 : 2
}

function parsesAsOtherType(value: string) {
  return uncertainValues.has(value.toLowerCase()) || /^[+-]?(?:\d[\d_a-fA-FxXoOeE.+-]*|\.\d[\d_eE.+-]*)$/.test(value)
}

function optionalMetadata(data: Map<unknown, unknown>, error: MetadataError) {
  if (data.has('compatibility')) {
    const value = data.get('compatibility')
    if (typeof value !== 'string' || !value.trim() || charCount(value) > 500) {
      error('META-006', 'compatibility', 'compatibility 若提供，须为 1–500 字符的非空字符串。')
    }
  }
  for (const key of ['license', 'allowed-tools']) {
    if (data.has(key) && typeof data.get(key) !== 'string') error('META-010', key, key + ' 必须是字符串。')
  }
  if (data.has('metadata')) {
    const value = data.get('metadata')
    if (!(value instanceof Map) || [...value].some(([key, entry]) => typeof key !== 'string' || typeof entry !== 'string')) {
      error('META-011', 'metadata', 'metadata 须为字符串键到字符串值的映射，不接受嵌套对象或列表。')
    }
  }
}

function dshStrings(text: string, data: Map<unknown, unknown>, findings: Finding[]) {
  for (const key of ['name', 'description', 'whenToUse']) {
    const value = data.get(key)
    if (typeof value === 'string' && parsesAsOtherType(value)) {
      findings.push(finding('DSH-006', 'BLOCKED', 'SKILL.md', fieldLine(text, key),
        `${key} 的原生标量类型无法由字符串检查确定，可能不符合 DSH 字符串要求。`,
        '用固定目标运行时核验原始 frontmatter 的值与类型；本检查器不推断隐式类型或加载结果。',
        { ...runtime, confidence: 'heuristic' }))
    }
  }
  const trigger = data.get('whenToUse')
  if (data.has('whenToUse') && (typeof trigger !== 'string' || !trigger)) {
    findings.push(finding('DSH-003', 'REVIEW', 'SKILL.md', fieldLine(text, 'whenToUse'), '该 whenToUse 值会被 DSH 忽略，核查是否丢失触发意图。',
      '使用有实际内容的字符串；原生解析另行验证。', { ...runtime, category: 'content' }))
  }
}

function dshSwitches(text: string, data: Map<unknown, unknown>, findings: Finding[], error: MetadataError) {
  for (const key of ['disable-model-invocation', 'user-invocable']) {
    if (!data.has(key)) continue
    const value = data.get(key)
    if (typeof value === 'string' && switchValues.has(value.toLowerCase())) continue
    if (typeof value === 'string' && parsesAsOtherType(value)) {
      findings.push(finding('DSH-006', 'BLOCKED', 'SKILL.md', fieldLine(text, key),
        `${key} 使用可能被原生解析为其他类型的标量，不能依据字符串检查判为非法开关。`,
        '用固定目标运行时核验原始值；DSH 接受原生数字 0/1，其他表示须按实际类型判断。',
        { ...runtime, confidence: 'heuristic' }))
    } else error('DSH-004', key, '调用开关值不在该 DSH 版本支持范围内。', 'target-runtime', dsh)
  }
}

function requiredMetadata(root: string, text: string, profile: Profile, data: Map<unknown, unknown>, findings: Finding[], error: MetadataError) {
  const raw = data.get('name')
  const name = typeof raw === 'string' ? raw.normalize('NFKC') : ''
  const validName = /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(name) && name === name.toLowerCase() && charCount(name) <= 64
  if (!validName) error('META-002', 'name', 'name 必须为 1–64 字符的小写字母、数字及单连字符名称。')
  else if (basename(root).normalize('NFKC') !== name) error('META-003', 'name', 'name 与 Skill 目录名不匹配。')
  if (profile === 'dsh' && typeof raw === 'string' && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(raw)) {
    error('DSH-002', 'name', '该 DSH 版本名称仅接受 ASCII kebab-case；不使用通用名称规范化结果。', 'target-runtime', dsh)
  }
  const desc = data.get('description')
  if (typeof desc !== 'string' || !desc.trim() || charCount(desc) > 1024) error('META-004', 'description', 'description 必须是非空字符串，最多 1024 字符。')
  else if (charCount(desc) < 45) {
    findings.push(finding('META-005', 'REVIEW', 'SKILL.md', fieldLine(text, 'description'),
      'description 较短，需核查用途与触发条件是否明确；长度本身不是违规。', '用正负任务检验触发边界。',
      { basis: 'official-guidance', source: spec, category: 'content' }))
  }
}

function parseYaml(parser: typeof YAML, text: string) {
  const document = parser.parseDocument(text, { schema: 'failsafe', merge: false, uniqueKeys: true, prettyErrors: false })
  const issue = document.errors[0] ?? document.warnings[0]
  if (issue) return { problem: issue.code, line: lineAt(text, issue.pos[0]) + 1 }
  let problemLine: number | undefined
  parser.visit(document, (_key, node) => {
    if (!parser.isNode(node)) return
    if (parser.isAlias(node) || ('flow' in node && node.flow) || ('anchor' in node && node.anchor) || ('tag' in node && node.tag)) {
      problemLine = lineAt(text, node.range?.[0] ?? 0) + 1
      return parser.visit.BREAK
    }
  })
  if (problemLine) return { problem: '参考格式未支持的集合或标记', line: problemLine }
  return { data: document.toJS({ mapAsMap: true, maxAliasCount: 0 }) as unknown }
}

export function validateMetadata(root: string, text: string, profile: Profile, findings: Finding[], parser: typeof YAML | undefined) {
  const error: MetadataError = (id, key, message, basis = official.basis, source = official.source) => {
    findings.push(finding(id, 'ERROR', 'SKILL.md', fieldLine(text, key), message,
      '按所列来源修正字段；需要运行时扩展时明确选用相应 profile。', { ...official, basis, source }))
  }
  if (!parser) {
    findings.push(finding('DEPENDENCY-001', 'BLOCKED', 'SKILL.md', 1, '缺少锁定的 YAML 解析器，未进行 YAML 与字段校验。',
      '准备本包声明的依赖后重试；检查器不自动安装。', { confidence: 'certain', category: 'metadata' }))
    return []
  }
  let parsed: ReturnType<typeof parseYaml>
  try { parsed = parseYaml(parser, text) } catch { parsed = { problem: '无法安全读取 YAML', line: 2 } }
  if (parsed.problem) {
    findings.push(finding('META-007', profile === 'dsh' ? 'BLOCKED' : 'ERROR', 'SKILL.md', parsed.line,
      `官方参考格式的标量检查无法接受此 frontmatter（${parsed.problem}）。`,
      '核对 YAML 语法和参考解析器支持范围；DSH 加载结果须由原生环境另行验证。',
      { ...official, basis: 'official-reference', source: reference }))
    return []
  }
  const data = parsed.data
  if (!(data instanceof Map)) {
    error('META-008', '', 'frontmatter 必须是字段映射。')
    return []
  }
  for (const key of [...data.keys()].map(String).sort()) {
    if (standardFields.has(key) || (profile === 'dsh' && dshFields.has(key))) continue
    if (profile === 'dsh' && legacyFields.has(key)) error('DSH-001', key, 'DSH 不支持旧式调用控制字段：' + key, 'target-runtime', dsh)
    else error('META-009', key, '字段不在所选 profile 的允许范围：' + key, 'official-reference', reference)
  }
  requiredMetadata(root, text, profile, data, findings, error)
  optionalMetadata(data, error)
  if (profile !== 'dsh') return []
  dshStrings(text, data, findings)
  dshSwitches(text, data, findings, error)
  return [...dshFields].filter(key => data.has(key)).sort()
}
