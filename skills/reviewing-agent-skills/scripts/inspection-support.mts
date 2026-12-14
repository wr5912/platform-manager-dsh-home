import { closeSync, constants, fstatSync, lstatSync, openSync, readlinkSync, readSync, realpathSync, statSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

export const spec = 'https://github.com/agentskills/agentskills/blob/69ef37e9424c0a7ea9dd2293b559e43ec8176379/docs/specification.mdx'
export const reference = 'https://github.com/agentskills/agentskills/tree/69ef37e9424c0a7ea9dd2293b559e43ec8176379/skills-ref'
export const dsh = 'https://github.com/deepseek-ai/deepseek-harness/blob/bb6cdc38265d7e445b9ae6e18ff025cc918a9b87/packages/skill/skill-filesystem/src/index.ts'
export const maxDeepFiles = 200
const maxTextBytes = 500_000
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })

export type Profile = 'agent-skills' | 'dsh'
export type Level = 'ERROR' | 'BLOCKED' | 'REVIEW'
export type Category = 'content' | 'metadata' | 'presentation' | 'resources' | 'business-mcp'
export type Finding = { id: string; level: Level; file: string; line: number; confidence: string; message: string;
  suggested_review: string; basis: string; source_url: string; category: Category }
type FindingOptions = { confidence?: 'certain' | 'heuristic'; basis?: string; source?: string; category?: Category }

export function finding(id: string, level: Level, file: string, line: number, message: string, action: string, options: FindingOptions = {}): Finding {
  return { id, level, confidence: options.confidence ?? 'heuristic', file, line, message, suggested_review: action,
    basis: options.basis ?? 'local-quality', source_url: options.source ?? 'references/format-and-structure.md',
    category: options.category ?? 'content' }
}

export function splitLines(text: string) {
  if (!text) return []
  const lines = text.split(/\r\n|[\n\r\v\f\u001c-\u001e\u0085\u2028\u2029]/u)
  if (lines.at(-1) === '') lines.pop()
  return lines
}

export function lineAt(text: string, offset: number) { return text.slice(0, offset).split('\n').length }
export function escaped(text: string) { return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }
export function charCount(text: string) { return Array.from(text).length }

export function contains(root: string, path: string) {
  const fromRoot = relative(root, path)
  return !isAbsolute(fromRoot) && fromRoot !== '..' && !fromRoot.startsWith('..' + sep)
}

function resolvePath(path: string, hops: number): string {
  const absolute = resolve(path)
  if (hops > 40) throw new Error('路径存在循环符号链接')
  try { return realpathSync(absolute) } catch (error) {
    if (!['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error
  }
  const parent = dirname(absolute)
  if (parent === absolute) return absolute
  const info = lstatSync(absolute, { throwIfNoEntry: false })
  if (info?.isSymbolicLink()) return resolvePath(resolve(parent, readlinkSync(absolute)), hops + 1)
  return join(resolvePath(parent, hops), basename(absolute))
}

export function canonical(path: string) { return resolvePath(path, 0) }

export function status(path: string) {
  try { return statSync(path, { throwIfNoEntry: false }) } catch { return undefined }
}

function readUtf8(fd: number) {
  const metadata = fstatSync(fd)
  if (!metadata.isFile() || metadata.size > maxTextBytes) return undefined
  const bytes = Buffer.allocUnsafe(metadata.size + 1)
  let size = 0
  while (size < bytes.length) {
    const count = readSync(fd, bytes, size, bytes.length - size, size)
    if (!count) break
    size += count
  }
  return size === metadata.size ? utf8.decode(bytes.subarray(0, size)) : undefined
}

export function readText(path: string, preserveBom = false) {
  try {
    const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
    try {
      const text = readUtf8(fd)
      return preserveBom ? text : text?.replace(/^\ufeff/, '').replace(/\r\n|\r/g, '\n')
    } finally { closeSync(fd) }
  } catch { return undefined }
}
