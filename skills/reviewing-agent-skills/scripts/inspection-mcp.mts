import { spawnSync } from 'node:child_process'
import { homedir } from 'node:os'
import { basename, dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { canonical, finding, status, type Finding, type Level } from './inspection-support.mts'

const checkerPath = 'tools/check-harness-mcp.mts'
const levels = [['errors', 'ERROR'], ['warnings', 'REVIEW'], ['services', 'REVIEW'], ['namespaces', 'REVIEW']] as const
const ignoredRoots = new Set(['docs', 'tests', 'variants'])
const settings = { confidence: 'certain', category: 'business-mcp' } as const
type BusinessScope = { root: string; agent: string }
type FindingRow = { path: string; line: number; identifier: string; message: string }

export function expand(path: string) { return path.startsWith('~/') ? resolve(homedir(), path.slice(2)) : path }

function businessRepository(root: string) {
  const git = status(resolve(root, '.git'))
  return (git?.isDirectory() || git?.isFile()) && status(resolve(root, 'manifest.yaml'))?.isFile()
}

export function businessScope(skill: string): BusinessScope | undefined {
  for (let folder = dirname(skill); folder !== dirname(folder); folder = dirname(folder)) {
    if (ignoredRoots.has(relative(folder, skill).split('/')[0]) || !status(resolve(folder, 'harness.yaml'))?.isFile()) continue
    const agent = basename(dirname(folder)) === 'variants' ? dirname(dirname(folder)) : folder
    const parent = dirname(agent), root = dirname(parent)
    if (basename(parent) === 'agents' && businessRepository(root)) return { root, agent: basename(agent) }
  }
}

function defaultCheckout() {
  const workspace = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../manager-workspace')
  return status(resolve(workspace, '.manager-workspace'))?.isFile() ? resolve(workspace, 'business-agents') : undefined
}

function outcome(value: unknown, exit: number) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('MCP 输出不是对象')
  const report = value as Record<string, unknown>
  const rows = (key: string) => {
    const entries = report[key] ?? []
    if (!Array.isArray(entries)) throw new Error('无效 MCP 报告字段')
    return entries.map(entry => {
      if (!entry || typeof entry.path !== 'string' || !Number.isInteger(entry.line)
        || typeof entry.identifier !== 'string' || typeof entry.message !== 'string') throw new Error('无效 MCP 报告发现')
      return entry as FindingRow
    })
  }
  if (!Array.isArray(report.errors) || Boolean(report.errors.length) !== Boolean(exit)) throw new Error('MCP 报告与退出码不符')
  return levels.flatMap(([key, level]) => rows(key).map(row => mcpFinding(row, level)))
}

function mcpFinding(row: FindingRow, level: Level) {
  return finding('MCP-003', level, row.path, row.line, `${row.identifier} ${row.message}`, '核对业务 Harness 的 MCP 接线和工具引用。',
    { ...settings, source: checkerPath })
}

export function checkBusiness(scope: BusinessScope | undefined, checkout: string | undefined): Finding[] {
  if (!scope) return [finding('MCP-004', 'BLOCKED', 'SKILL.md', 1, '无法确定目标 Skill 所属的业务 Harness。',
    `在可信业务仓中对实际 Harness 运行 ${checkerPath}。`, settings)]
  try {
    const source = checkout ?? defaultCheckout()
    if (!source) throw new Error('缺少受信业务仓')
    const root = canonical(expand(source)), checker = resolve(root, checkerPath)
    if (!businessRepository(root) || !status(checker)?.isFile() || canonical(checker) !== checker) throw new Error('缺少受信业务仓检查器')
    const result = spawnSync(process.execPath, [checker, '--root', scope.root, '--agent', scope.agent, '--json'], {
      cwd: root, encoding: 'utf8', timeout: 60_000, maxBuffer: 16 * 1024 * 1024,
      env: { LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', PATH: '/usr/bin:/bin' },
    })
    if (result.error || (result.status !== 0 && result.status !== 1)) throw new Error('MCP 检查器未完成')
    return outcome(JSON.parse(result.stdout), result.status)
  } catch {
    return [finding('MCP-004', 'BLOCKED', 'SKILL.md', 1, '无法取得业务仓 MCP 命名检查结果。',
      '核对受信的业务仓、解释器依赖和检查器版本，必要时指定 --business-checkout。', { ...settings, source: checkerPath })]
  }
}
