import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, cpSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, relative, resolve, sep } from 'node:path'
import test, { type TestContext } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const home = fileURLToPath(new URL('../../../../', import.meta.url))
const program = resolve(process.env.HARNESS_PROGRAM_ROOT ?? join(home, '../harness-engineering-platform'))
const { verifyTrainingVendor } = await import(pathToFileURL(join(program, 'packages/host/hep-compute-variants/contracts/training-plan.ts')).href)
const vendorPath = 'skills/kev-training/references/.upstream/kev-finetune'
const vendor = join(home, vendorPath)

function temporaryDirectory(t: TestContext) {
  const directory = mkdtempSync(join(tmpdir(), 'hep-kev-vendor-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  return directory
}

test('固定 Kev 参考的全部文件、版本与许可证匹配上游清单', () => {
  const identities = verifyTrainingVendor(home)
  const manifest = JSON.parse(readFileSync(join(vendor, 'UPSTREAM.json'), 'utf8'))
  const expected = new Set<string>(manifest.upstream_files.map((entry: { path: string }) => entry.path))
  for (const path of manifest.local_additions) expected.add(path)
  const actual = readdirSync(vendor, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => relative(vendor, join(entry.parentPath, entry.name)))
    .filter(path => !path.split(sep).includes('__pycache__'))

  assert.deepEqual(Object.keys(identities), ['kev-finetune'])
  assert.deepEqual(new Set(actual), expected)
  assert.equal(manifest.upstream_files.length, manifest.verification.original_file_count)
  const license = readFileSync(join(vendor, manifest.license.local_path))
  assert.equal(createHash('sha256').update(license).digest('hex'), manifest.license.sha256)
})

test('固定 Kev 参考字节变化时，真实准备校验拒绝继续', t => {
  const directory = temporaryDirectory(t)
  const copied = join(directory, vendorPath)
  cpSync(vendor, copied, { recursive: true, filter: path => basename(path) !== '__pycache__' })
  appendFileSync(join(copied, 'README.md'), '\n合成测试改动\n')
  assert.throws(() => verifyTrainingVendor(directory), /vendor_file_changed: kev-finetune\/README\.md/)
})

for (const filename of ['convert_data.py', 'generate_data.py', 'extract_workload.py', 'plan_size.py', 'split_data.py']) {
  test(`固定上游 ${filename} 从其他目录运行只读帮助`, t => {
    const cwd = temporaryDirectory(t)
    const python = process.env.HEP_PYTHON ?? 'python3'
    const result = spawnSync(python, ['-B', join(vendor, 'scripts', filename), '--help'], {
      cwd, encoding: 'utf8', timeout: 15_000,
      env: { PATH: process.env.PATH ?? '/usr/bin:/bin', LANG: 'C.UTF-8' },
    })
    assert.ifError(result.error)
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /usage:/i)
    assert.deepEqual(readdirSync(cwd), [])
  })
}
