import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { businessScope, checkBusiness, expand } from './inspection-mcp.mts'
import { frontmatter, loadYaml, validateMetadata } from './inspection-metadata.mts'
import { checkPackage, checkResources, collectTextHints, markdownLines, scanReferenceTexts } from './inspection-resources.mts'
import { canonical, contains, finding, readText, spec, splitLines, status, type Category, type Finding, type Profile } from './inspection-support.mts'

const official = { confidence: 'certain', basis: 'official-spec', source: spec, category: 'metadata' } as const
const blocking = new Set(['FAIL', 'BLOCKED'])
const note = '静态结果不构成完整审查通过。正文信息、工整性、示例与实际运行须逐项取证；未运行 skills-ref、目标代码或网络请求。资源检查仅覆盖简单 Markdown 链接和常见文件后缀裸路径，不涵盖完整 Markdown、代码示例、URL 与锚点。'
const parser = 'yaml@2.9.1 (reference-style string scalars; independent checks)'
type InspectOptions = { profile?: Profile; includeReferences?: boolean; checkMcp?: boolean; businessCheckout?: string }

function outcome(findings: Finding[], category?: Category) {
  const matches = category ? findings.filter(item => item.category === category) : findings
  if (matches.some(item => item.level === 'ERROR')) return 'FAIL'
  if (matches.some(item => item.level === 'BLOCKED')) return 'BLOCKED'
  return 'PASS'
}

function report(root: string, profile: Profile, findings: Finding[], total: number, extensions: string[], checkMcp: boolean, hasScope: boolean) {
  const resources = outcome(findings, 'resources'), overall = outcome(findings)
  return { target: root, profile, files_read: total, findings, overall_status: overall === 'PASS' ? 'REVIEW_REQUIRED' : overall,
    runtime_extensions: extensions, parser, coverage: { metadata: outcome(findings, 'metadata'),
      resources: resources === 'PASS' ? 'PARTIAL' : resources,
      business_mcp: checkMcp ? outcome(findings, 'business-mcp') : hasScope ? 'NOT_RUN' : 'NOT_APPLICABLE',
      content: outcome(findings, 'content') === 'FAIL' ? 'FAIL' : 'NOT_REVIEWED',
      presentation: findings.some(item => item.category === 'presentation') ? 'REVIEW_REQUIRED' : 'NOT_REVIEWED',
      runtime: 'NOT_RUN', official_validator: 'NOT_RUN' }, note }
}

function readEntry(root: string, profile: Profile, findings: Finding[]) {
  const path = resolve(root, 'SKILL.md')
  if (!status(root)?.isDirectory() || !status(path)?.isFile()) {
    findings.push(finding('STRUCT-001', 'ERROR', 'SKILL.md', 1, '目标不是包含 SKILL.md 的有效目录。', '传入 Skill 文件夹路径。', official))
    return
  }
  const actual = canonical(path)
  if (!contains(root, actual)) {
    findings.push(finding('PKG-001', 'ERROR', 'SKILL.md', 1, '资源或符号链接逃逸 Skill 包。',
      '使 SKILL.md 位于本 Skill 包内。', { confidence: 'certain', category: 'resources' }))
    return
  }
  const text = readText(actual, profile === 'dsh')
  if (text === undefined) findings.push(finding('STRUCT-002', 'BLOCKED', 'SKILL.md', 1, '无法读取 UTF-8 文件，或超过本检查器扫描上限。',
    '核对编码或改用能完整读取的审查方式。', { confidence: 'certain', category: 'metadata' }))
  return text
}

function inspectText(root: string, text: string, profile: Profile, findings: Finding[]) {
  const [metadata, body] = frontmatter(text, profile, findings)
  let extensions: string[] = []
  if (metadata === undefined) findings.push(finding('META-001', 'ERROR', 'SKILL.md', 1, '缺少由独立 --- 行分隔的 YAML frontmatter。',
    '添加标准 frontmatter。', official))
  else extensions = validateMetadata(root, metadata, profile, findings, loadYaml())

  const totalLines = splitLines(text).length, firstLine = totalLines - splitLines(body).length + 1
  if (totalLines > 500) findings.push(finding('CONTEXT-001', 'REVIEW', 'SKILL.md', 1,
    'SKILL.md 总行数超过建议的 500 行，核查渐进披露。', '按需拆分参考资料，保留必要入口。',
    { basis: 'official-guidance', source: spec, category: 'presentation' }))
  if (!body.trim()) findings.push(finding('STRUCT-003', 'ERROR', 'SKILL.md', firstLine, '没有正文指令，无法按该 Skill 执行任务。',
    '补充足以完成任务的方法和结果要求。', { confidence: 'certain', category: 'content' }))
  checkResources(root, markdownLines(body, firstLine, findings), findings)
  return extensions
}

export function inspect(target: string, { profile = 'agent-skills', includeReferences = false, checkMcp = false, businessCheckout }: InspectOptions = {}) {
  if (profile !== 'agent-skills' && profile !== 'dsh') throw new Error(`unknown profile: ${profile}`)
  const root = canonical(expand(target)), scope = businessScope(root), findings = checkMcp ? checkBusiness(scope, businessCheckout) : []
  const text = readEntry(root, profile, findings)
  if (text === undefined) return report(root, profile, findings, 0, [], checkMcp, Boolean(scope))

  const extensions = inspectText(root, text, profile, findings)
  let total = 1
  const targets: [string, string][] = [['SKILL.md', text]]
  if (includeReferences) {
    const references = scanReferenceTexts(root, findings)
    total += references.scanned
    targets.push(...references.texts)
    checkPackage(root, findings)
  }
  collectTextHints(targets, findings, !checkMcp || !scope)
  return report(root, profile, findings, total, extensions, checkMcp, Boolean(scope))
}

const usage = '用法：node inspect-skill.mts SKILL_DIR [--format text|json] [--profile agent-skills|dsh] [--include-references] [--check-mcp] [--business-checkout <可信业务仓根>] [--fail-on-error]'

function textReport(result: ReturnType<typeof inspect>) {
  const lines = [`Skill: ${result.target}`, `Profile: ${result.profile}`, `Status: ${result.overall_status}`,
    'Coverage: ' + JSON.stringify(result.coverage)]
  for (const item of result.findings) {
    lines.push(`[${item.level}] ${item.id} ${item.file}:${item.line} (${item.basis}) - ${item.message}`, '  -> ' + item.suggested_review)
  }
  lines.push('Note: ' + result.note)
  return lines.join('\n')
}

export function main(args = process.argv.slice(2)) {
  const { positionals, values } = parseArgs({ args, allowPositionals: true, options: { format: { type: 'string', default: 'text' },
    profile: { type: 'string', default: 'agent-skills' }, 'include-references': { type: 'boolean' }, 'check-mcp': { type: 'boolean' },
    'business-checkout': { type: 'string' }, 'fail-on-error': { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } })
  if (values.help) {
    process.stdout.write(`${usage}\n`)
    return 0
  }
  if (positionals.length !== 1 || !['text', 'json'].includes(values.format) || (values.profile !== 'agent-skills' && values.profile !== 'dsh')) {
    throw new Error('缺少目标目录，或选项格式无效。')
  }
  const result = inspect(positionals[0], { profile: values.profile, includeReferences: values['include-references'],
    checkMcp: values['check-mcp'], businessCheckout: values['business-checkout'] })
  process.stdout.write((values.format === 'json' ? JSON.stringify(result, null, 2) : textReport(result)) + '\n')
  return blocking.has(result.coverage.business_mcp) || (values['fail-on-error'] && blocking.has(result.overall_status)) ? 2 : 0
}

if (import.meta.main) {
  try { process.exitCode = main() } catch (error) {
    process.stderr.write(`${usage}\n${error instanceof Error ? error.message : '检查未完成'}\n`)
    process.exitCode = 2
  }
}
