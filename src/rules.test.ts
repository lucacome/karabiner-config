import * as assert from 'node:assert/strict'
import { test } from 'node:test'
import { LAYER_VAR, rules } from './rules'

const built = rules.map((r) => r.build())
const layerRules = built.filter((r) => r.description.startsWith('Hyper Key sublayer'))
const activatorRules = built.filter((r) =>
  r.description.startsWith('Hyper Key layer activator'),
)
const layerKey = (description: string) => description.split('"')[1]

type Basic = Extract<(typeof built)[number]['manipulators'][number], { type: 'basic' }>
const basics = (rule: (typeof built)[number]): Basic[] =>
  rule.manipulators.filter((m): m is Basic => m.type === 'basic')
const keyOf = (m: Basic) => ('key_code' in m.from ? m.from.key_code : undefined)

const shellCommands = built.flatMap((r) =>
  basics(r).flatMap((m) =>
    (m.to ?? []).flatMap((e) => ('shell_command' in e ? [e.shell_command] : [])),
  ),
)

const openApplications = built.flatMap((r) =>
  basics(r).flatMap((m) =>
    (m.to ?? []).flatMap((e) =>
      'software_function' in e && 'open_application' in e.software_function
        ? [e.software_function.open_application]
        : [],
    ),
  ),
)

test('every sublayer key holds the layer variable and clears it on release', () => {
  assert.ok(activatorRules.length > 0)
  for (const r of activatorRules) {
    const [toggle] = basics(r)
    const setVar = (toggle.to ?? [])
      .flatMap((e) => ('set_variable' in e ? [e.set_variable] : []))
      .at(0)
    assert.equal(setVar?.name, LAYER_VAR)
    assert.equal(setVar?.value, layerKey(r.description))
    assert.equal(setVar?.key_up_value, 0)
  }
})

test('every sublayer command requires its own layer', () => {
  for (const r of layerRules) {
    const key = layerKey(r.description)
    const commands = basics(r)
    assert.ok(commands.length > 0)
    for (const m of commands) {
      const gated = (m.conditions ?? []).some(
        (c) => c.type === 'variable_if' && c.name === LAYER_VAR && c.value === key,
      )
      assert.ok(gated, `${key} + ${keyOf(m)} is not gated on layer ${key}`)
    }
  }
})

test('no key is bound twice inside the same layer', () => {
  for (const r of layerRules) {
    const keys = basics(r).map(keyOf)
    assert.equal(new Set(keys).size, keys.length, `duplicate key in ${r.description}`)
  }
})

test('layer activators are evaluated after every sublayer command', () => {
  const firstActivator = built.indexOf(activatorRules[0])
  const lastCommand = built.indexOf(layerRules[layerRules.length - 1])
  assert.ok(firstActivator > lastCommand)
})

test('shell commands are single-spaced and start with open', () => {
  assert.ok(shellCommands.length > 0)
  for (const command of shellCommands) {
    assert.match(command, /^open /)
    assert.doesNotMatch(command, / {2}/)
  }
})

test('apps use open_application with a bundle id or a history index', () => {
  assert.ok(openApplications.length >= 13)
  for (const app of openApplications) {
    if ('bundle_identifier' in app) {
      assert.match(app.bundle_identifier, /^[\w.-]+$/)
    } else if ('frontmost_application_history_index' in app) {
      assert.ok(app.frontmost_application_history_index >= 1)
    } else {
      assert.fail(`open_application without a target: ${JSON.stringify(app)}`)
    }
  }
})
