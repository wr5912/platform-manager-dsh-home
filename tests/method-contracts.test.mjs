import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const home = fileURLToPath(new URL('..', import.meta.url))
const workspace = dirname(home.replace(/\/$/, ''))
const program = resolve(process.env.HARNESS_PROGRAM_ROOT ?? join(workspace, 'harness-engineering-platform'))
const business = resolve(process.env.HARNESS_BUSINESS_AGENTS_ROOT ?? join(workspace, 'manager-workspace/business-agents'))
const publicContractModule = pathToFileURL(join(program, 'packages/host/hep-assistant-tools/src/tool-contracts.ts')).href
const actions = /`((?:business|edit|cases|assets|eval|runs|datasets|research|documents|tasks|migrations|fusion|features|compute-variants|versions|decision|feedback)\/[a-z][a-z/-]*)(?=[\s`{])/g
const expectedActions = [
  'business/detail', 'edit/read', 'edit/preview', 'edit/apply', 'eval/preview', 'runs/compare',
  'compute-variants/list', 'compute-variants/resolve', 'compute-variants/status', 'compute-variants/finalize',
  'feedback/candidate-preview', 'feedback/selected-trace', 'feedback/draft-save',
]

function loadPublicContracts() {
  const script = `
    const api = await import(${JSON.stringify(publicContractModule)});
    console.log(JSON.stringify(Object.fromEntries(api.assistantActions.agents.map(action =>
      [action, api.assistantActionContract('agents', action)]))));
  `
  const result = spawnSync(process.execPath, ['--experimental-transform-types', '--input-type=module', '-e', script],
    { env: { PATH: '/usr/bin:/bin', LANG: 'C.UTF-8' }, encoding: 'utf8', timeout: 30_000 })
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr + result.stdout)
  return JSON.parse(result.stdout)
}

const publicContracts = loadPublicContracts()

test('管理方法示例只调用现行公开动作，并保留完整入口覆盖', () => {
  const methods = ['AGENTS.md', 'README.md', ...globSync('skills/**/*.md', {
    cwd: home, exclude: ['**/.upstream/**', '**/runs/**', '**/node_modules/**'],
  }), ...globSync('docs/**/*.md', { cwd: home })]
  const checked = new Set(), unavailable = []
  for (const path of methods) {
    for (const [, action] of readFileSync(join(home, path), 'utf8').matchAll(actions)) {
      checked.add(action)
      if (!Object.hasOwn(publicContracts, action)) unavailable.push(`${path}: ${action}`)
    }
  }
  assert.deepEqual(unavailable, [], '当前方法引导调用非公开或退休动作')
  assert.deepEqual(expectedActions.filter(action => !checked.has(action)), [], '管理方法缺少必需公开入口')
})

for (const [action, fields] of [
  ['compute-variants/resolve', ['source_id']],
  ['compute-variants/status', ['request_id']],
  ['compute-variants/finalize', ['request_id', 'expected_candidate_sha256']],
]) {
  test(`${action} 的输入来自原生公开合同`, () => {
    const properties = publicContracts[action].input_schema.properties
    for (const field of fields) assert.equal(properties[field].type, 'string')
  })
}

for (const action of ['business/detail', 'business/read']) {
  test(`${action} 的公开 Schema 可指定固定业务来源`, () => {
    const properties = publicContracts[action].input_schema.properties
    assert.equal(properties.source.type, 'string', `${action} 必须能公开选择当前或固定业务来源`)
    assert.ok(Object.hasOwn(properties, 'agent_id'))
  })
}

function write(root, path, text) {
  const file = join(root, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text)
}

function releaseRegistration(ids) {
  const active = ids.length ? ids.map(id => `  - ${id}\n`).join('') : ' []\n'
  return `schema_version: 1\nkind: BusinessAgentReleaseManifest\nsource_contract: business:<agent-id>@<commit>\nactive_agent_ids:${ids.length ? '\n' : ''}${active}`
}

function createBusinessFixture(root) {
  const contract = 'contract/asset-contract.v3.schema.json'
  write(root, contract, readFileSync(join(business, contract), 'utf8'))
  const agent = join(root, 'agents/method-fixture')
  write(agent, 'harness.yaml', `schema_version: "3.0"
agent:
  id: method-fixture
loadable_assets:
  home: dsh-home
  profile: web
  preset_id: method-fixture
credential_environment_keys: []
`)
  const profile = join(agent, 'dsh-home/profiles/web')
  const bundle = join(profile, 'harness-bundle')
  const name = 'method-fixture-harness'
  write(agent, 'dsh-home/AGENTS.md', '# 固定业务角色\n')
  write(profile, 'package.json', JSON.stringify({
    dependencies: { [name]: 'link:./harness-bundle' },
    dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', name] } },
  }))
  write(profile, 'cordis.patch.yml', '[]\n')
  write(bundle, 'package.json', JSON.stringify({ name, dsh: { bundle: { patch: './cordis.patch.yml' } } }))
  write(bundle, 'cordis.patch.yml', "- name: '@deepseek-ai/dsh-agent-preset'\n  config: {id: method-fixture}\n")
  write(bundle, 'presets/method-fixture/agent.cordis.yml', '[]\n')
  write(agent, 'evaluation.md', '# 业务用例\n\n#### U-READ-001 固定资料查询\n\n**用户输入**\n\n> 读取固定示例\n\n**预期**\n\n依据实际资料回答。\n')
  write(root, 'manifest.yaml', `schema_version: 1
agents:
  - agent_id: method-fixture
    path: agents/method-fixture
    status: active
    evaluation_path: agents/method-fixture/evaluation.md
`)
  write(root, 'release-manifest.yaml', releaseRegistration(['method-fixture']))
}

function fixtureEnvironment(root, data, agentRepository) {
  const homeDir = join(root, 'host-home'), manager = join(root, 'manager-home')
  mkdirSync(homeDir)
  mkdirSync(manager)
  return { HOME: homeDir, PATH: process.env.PATH ?? '/usr/bin:/bin', LANG: 'C.UTF-8', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
    HARNESS_PROGRAM_ROOT: program, HARNESS_ASSET_ROOT: data, HARNESS_BUSINESS_AGENTS_ROOT: agentRepository,
    HARNESS_MANAGER_DSH_HOME: manager, HEP_NODE: process.execPath, HEP_PROGRAM_ROOT: program, HEP_ASSET_ROOT: data,
    ...(process.env.HEP_DSH ? { HEP_DSH: process.env.HEP_DSH } : {}) }
}

function freezeGitSource(repo, env) {
  for (const args of [['init', '-b', 'main'], ['config', 'user.name', 'Method fixture'],
    ['config', 'user.email', 'fixture@example.invalid'], ['add', '.'], ['-c', 'commit.gpgSign=false', 'commit', '-m', '固定原生业务来源'],
    ['tag', 'method/v1']]) {
    const result = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], { cwd: repo, env, encoding: 'utf8', timeout: 10_000 })
    assert.ifError(result.error)
    assert.equal(result.status, 0, result.stderr)
  }
}

function agentAction(data, env, action, input, exit = 0) {
  const entry = join(program, 'apps/cli/hep.mts')
  const completed = spawnSync(process.execPath, [entry, 'agent', action, '--asset-root', data, '--input', '-', '--json'],
    { env, input: JSON.stringify(input), encoding: 'utf8', timeout: 20_000 })
  assert.ifError(completed.error)
  assert.equal(completed.status, exit, completed.stderr + completed.stdout)
  const result = JSON.parse(completed.stdout)
  assert.equal(result.ok, exit === 0, completed.stdout)
  return exit === 0 ? result.value : result.error
}

function temporaryFixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'zz-test-manager-method-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const data = join(root, 'data'), fixture = join(root, 'business')
  createBusinessFixture(fixture)
  return { root, data, fixture }
}

test('管理助手从授权主题按需读取业务智能体工程审查原则', t => {
  const { root, data, fixture } = temporaryFixture(t)
  const env = fixtureEnvironment(root, data, fixture)
  const topic = 'agent-review'
  const path = 'docs/harness-research/agent-review.md'
  const content = readFileSync(join(home, path), 'utf8')
  write(env.HARNESS_MANAGER_DSH_HOME, path, content)
  write(data, 'workspace.json', '{"schemaVersion":1,"id":"workspace-method-fixture"}')
  const result = agentAction(data, env, 'research/read-reference', { topic })
  assert.equal(result.topic, topic)
  assert.equal(result.path, path)
  assert.equal(result.sha256, createHash('sha256').update(content).digest('hex'))
  assert.deepEqual([...result.content.matchAll(/^### P(\d\d) /gm)].map(match => Number(match[1])),
    Array.from({ length: 12 }, (_, index) => index + 1))
  assert.match(result.content, /文档必要性与退役/)
  for (const skill of ['workspace-management', 'agent-maintenance', 'dsh-business-plugin-development']) {
    assert.match(readFileSync(join(home, 'skills', skill, 'SKILL.md'), 'utf8'),
      /research\/read-reference \{topic:"agent-review"\}/, skill)
  }
})

test('公开业务校验识别有效注册并拒绝遗漏活跃 Agent 的发布清单', t => {
  const { fixture } = temporaryFixture(t)
  function validate(root) {
    const result = spawnSync(process.env.HEP_PYTHON ?? '/usr/bin/python3', [
      '-B', join(business, 'tools/check_agents.py'), '--root', root,
    ], { encoding: 'utf8', timeout: 20_000 })
    assert.ifError(result.error)
    assert.ok(result.stdout, result.stderr)
    return JSON.parse(result.stdout)
  }
  const initial = validate(fixture)
  assert.equal(initial.valid, true, JSON.stringify(initial.errors))
  write(fixture, 'release-manifest.yaml', releaseRegistration([]))
  assert.equal(validate(fixture).valid, false)
  write(fixture, 'release-manifest.yaml', releaseRegistration(['method-fixture']))
  assert.equal(validate(fixture).valid, true)
})

test('原生业务预览不写入，应用成功且固定来源保持只读', t => {
  const { root, data, fixture } = temporaryFixture(t)
  const env = fixtureEnvironment(root, data, fixture)
  freezeGitSource(fixture, env)
  write(data, 'workspace.json', '{"schemaVersion":1,"id":"workspace-method-fixture"}')
  write(data, 'config/repositories.json', JSON.stringify({ schemaVersion: 1, repositories: [{ id: 'business-agents', path: fixture }] }))
  const call = (action, input, exit) => agentAction(data, env, action, input, exit)
  const source = 'business:method-fixture'
  const detail = call('business/detail', { source })
  assert.equal(detail.id, 'method-fixture')
  const path = 'dsh-home/AGENTS.md'
  const prior = call('edit/read', { experiment_id: source, path })
  const content = '# 更新后的固定业务角色\n'
  const input = { experiment_id: source, edits: [{ path, content, expected_sha256: prior.sha256 }] }
  call('edit/preview', input)
  assert.equal(readFileSync(join(detail.path, path), 'utf8'), prior.content)
  call('edit/apply', input)
  assert.equal(call('edit/read', { experiment_id: source, path }).content, content)
  const fixed = source + '@method%2Fv1'
  assert.equal(call('business/read', { source: fixed, path }).content, prior.content)
  assert.equal(call('edit/apply', { ...input, experiment_id: fixed }, 1).code, 'read_only')
  assert.equal(readFileSync(join(detail.path, path), 'utf8'), content)
})
