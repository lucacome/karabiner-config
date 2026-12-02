import {
  FromKeyParam,
  Modifier,
  ToEvent,
  ToKeyCode,
  ifDevice,
  ifVar,
  map,
  rule,
  writeToProfile,
} from 'karabiner.ts'

/** A single command inside a hyper sublayer. */
type LayerCommand = { to: ToEvent[]; description?: string }
type Sublayer = LayerCommand | Partial<Record<FromKeyParam, LayerCommand>>

const open = (...what: string[]): LayerCommand => ({
  to: what.map((w) => ({ shell_command: `open ${w}` })),
  description: `Open ${what.join(' & ')}`,
})

const app = (name: string): LayerCommand => open(`-a '${name}.app'`)

const window = (name: string): LayerCommand => ({
  to: [
    {
      shell_command: `open -g raycast://extensions/raycast/window-management/${name}`,
    },
  ],
  description: `Window: ${name}`,
})

const press = (key_code: ToKeyCode, modifiers?: Modifier[]): LayerCommand => ({
  to: [{ key_code, modifiers }],
})

const sublayers = {
  spacebar: open('raycast://extensions/stellate/mxstbr-commands/create-notion-todo'),
  // ctrl + a for tmux prefix
  a: press('a', ['left_control']),
  // b = "B"rowse
  b: {
    c: open('https://claude.ai'),
    g: open('https://github.com/notifications'),
    m: open('https://9to5mac.com/'),
    p: open('raycast://extensions/luolei/karakeep/createBookmark?List=Projects'),
    r: open('https://reddit.com'),
    y: open('https://www.youtube.com'),
  },
  // o = "Open" applications
  o: {
    b: app('Brave Browser'),
    c: app('Calendar'),
    d: open(" -a 'Finder.app' ~/Downloads"),
    f: app('Finder'),
    i: app('Messages'),
    m: app('Music'),
    p: app('Bitwarden'),
    r: app('Discord'),
    s: app('Signal'),
    t: app('Ghostty'),
    v: app('Visual Studio Code - Insiders'),
    w: app('Whatsapp'),
    y: app('System Settings'),
    z: app('zoom.us'),
  },
  // w = "Window"
  w: {
    k: window('top-half'),
    j: window('bottom-half'),
    h: window('left-half'),
    l: window('right-half'),
    f: window('maximize'),
    c: window('almost-maximize'),
  },
  // s = "System"
  s: {
    u: press('volume_increment'),
    j: press('volume_decrement'),
    i: press('display_brightness_increment'),
    k: press('display_brightness_decrement'),
    l: press('q', ['right_control', 'right_command']),
    p: press('play_or_pause'),
    semicolon: press('fastforward'),
    e: open('raycast://extensions/tonka3000/homeassistant/lights'),
    // "D"o not disturb toggle
    d: open('raycast://extensions/yakitrak/do-not-disturb/toggle?launchType=background'),
    c: open('raycast://extensions/raycast/system/open-camera'),
  },
  // v = "moVe" which isn't "m" because we want it to be on the left hand
  // so that hjkl work like they do in vim
  v: {
    h: press('left_arrow'),
    j: press('down_arrow'),
    k: press('up_arrow'),
    l: press('right_arrow'),
    // Magicmove via homerow.app
    m: press('k', ['right_shift', 'right_command']),
    // Scroll mode via homerow.app
    s: press('j', ['right_shift', 'right_command']),
    d: press('d', ['right_shift', 'right_option']),
    u: press('page_down'),
    i: press('page_up'),
  },
  // c = Musi*c* which isn't "m" because we want it to be on the left hand
  c: {
    p: press('play_or_pause'),
    n: press('fastforward'),
    b: press('rewind'),
  },
  // r = "Raycast"
  r: {
    c: open('raycast://extensions/thomas/color-picker/pick-color'),
    n: open('raycast://script-commands/dismiss-notifications'),
    e: open('raycast://extensions/raycast/emoji-symbols/search-emoji-symbols'),
    h: open('raycast://extensions/raycast/clipboard-history/clipboard-history'),
  },
} satisfies Partial<Record<FromKeyParam, Sublayer>>

// The default value of a variable is 0, so filtering on 0 works on startup.
const layerVar = (key: FromKeyParam) => `hyper_sublayer_${key}`
const entries = Object.entries(sublayers) as Array<[FromKeyParam, Sublayer]>
const allLayerVars = entries.map(([key]) => layerVar(key))
const isCommand = (v: Sublayer): v is LayerCommand => 'to' in v

// Only set a description when there is one, so the JSON stays clean.
const describe = <T extends { description(d: string): T }>(b: T, d?: string) =>
  d ? b.description(d) : b

const hyperRules = entries.map(([key, value]) => {
  if (isCommand(value)) {
    return rule(`Hyper Key + ${key}`).manipulators([
      describe(
        map(key, { optional: 'any' })
          .condition(ifVar('hyper', 1), ...allLayerVars.map((v) => ifVar(v, 0)))
          .to(value.to),
        value.description,
      ),
    ])
  }

  const v = layerVar(key)
  return rule(`Hyper Key sublayer "${key}"`).manipulators([
    // Holding the sublayer key enables it; releasing it disables it again.
    // Only one sublayer is active at a time, so keys inside a sublayer can
    // still be sublayer keys themselves (e.g. Hyper + O > M).
    map(key, { optional: 'any' })
      .condition(
        ...allLayerVars.filter((o) => o !== v).map((o) => ifVar(o, 0)),
        ifVar('hyper', 1),
      )
      .toVar(v, 1, 0)
      .description(`Toggle Hyper sublayer ${key}`),
    ...Object.entries(value as Partial<Record<FromKeyParam, LayerCommand>>).map(
      ([commandKey, command]) =>
        describe(
          map(commandKey as FromKeyParam, { optional: 'any' })
            .condition(ifVar(v, 1))
            .to(command.to),
          command.description,
        ),
    ),
  ])
})

writeToProfile('Default', [
  rule('Fn -> Control (Built-in Keyboard)').condition(ifDevice({ is_built_in_keyboard: true })).manipulators([
    map('fn').to('left_control'),
  ]),
  rule('Hyper Key (⌃⌥⇧⌘)').manipulators([
    map('caps_lock', { optional: 'any' })
      .toVar('hyper', 1, 0)
      .toIfAlone('escape')
      .description('Caps Lock -> Hyper Key'),
  ]),
  ...hyperRules,
])
