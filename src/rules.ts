import {
  FromKeyParam,
  Modifier,
  ToEvent,
  ToKeyCode,
  ifDevice,
  ifVar,
  map,
  rule,
} from 'karabiner.ts'

/** A single command inside a hyper sublayer. */
type LayerCommand = { to: ToEvent[]; description?: string }
type Sublayer = LayerCommand | Partial<Record<FromKeyParam, LayerCommand>>

const open = (...what: string[]): LayerCommand => ({
  to: what.map((w) => ({ shell_command: `open ${w}` })),
  description: `Open ${what.join(' & ')}`,
})

// Bundle IDs instead of `open -a`: no shell process, and no name matching.
const app = (name: string, bundleIdentifier: string): LayerCommand => ({
  to: [
    {
      software_function: {
        open_application: { bundle_identifier: bundleIdentifier },
      },
    },
  ],
  description: `Open ${name}`,
})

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
  // Focus the app you were in before this one (Karabiner's own app history).
  tab: {
    to: [
      {
        software_function: {
          open_application: { frontmost_application_history_index: 1 },
        },
      },
    ],
    description: 'Focus previous app',
  },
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
    b: app('Brave Browser', 'com.brave.Browser'),
    c: app('Calendar', 'com.apple.iCal'),
    d: {
      to: [{ shell_command: "open -a 'Finder.app' ~/Downloads" }],
      description: 'Open Downloads',
    },
    f: app('Finder', 'com.apple.finder'),
    i: app('Messages', 'com.apple.MobileSMS'),
    m: app('Music', 'com.apple.Music'),
    p: app('Bitwarden', 'com.bitwarden.desktop'),
    r: app('Discord', 'com.hnc.Discord'),
    s: app('Signal', 'org.whispersystems.signal-desktop'),
    t: app('Ghostty', 'com.mitchellh.ghostty'),
    v: app('Visual Studio Code - Insiders', 'com.microsoft.VSCodeInsiders'),
    w: app('WhatsApp', 'net.whatsapp.WhatsApp'),
    y: app('System Settings', 'com.apple.systempreferences'),
    z: app('Zoom', 'us.zoom.xos'),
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

// The default value of a variable is 0, so "no sublayer" needs no setup.
export const LAYER_VAR = 'hyper_sublayer'
const entries = Object.entries(sublayers) as Array<[FromKeyParam, Sublayer]>
const isCommand = (v: Sublayer): v is LayerCommand => 'to' in v

// Only set a description when there is one, so the JSON stays clean.
const describe = <T extends { description(d: string): T }>(b: T, d?: string) =>
  d ? b.description(d) : b

const hyperRules = entries.flatMap(([key, value]) => {
  if (isCommand(value)) {
    return [
      rule(`Hyper Key + ${key}`).manipulators([
        describe(
          map(key, { optional: 'any' })
            .condition(ifVar('hyper', 1), ifVar(LAYER_VAR, 0))
            .to(value.to),
          value.description,
        ),
      ]),
    ]
  }

  return [
    rule(`Hyper Key sublayer "${key}"`).manipulators(
      Object.entries(value as Partial<Record<FromKeyParam, LayerCommand>>).map(
        ([commandKey, command]) =>
          describe(
            map(commandKey as FromKeyParam, { optional: 'any' })
              .condition(ifVar(LAYER_VAR, key))
              .to(command.to),
            command.description,
          ),
      ),
    ),
  ]
})

// Activators go after every command so a command key is not swallowed when
// the key is also a sublayer key (e.g. Hyper+o then b must open Brave).
const layerActivatorRules = entries.flatMap(([key, value]) => {
  if (isCommand(value)) return []

  // Holding the sublayer key enables it; releasing it disables it again.
  // Only one sublayer is active at a time: pressing another sublayer key
  // switches to it.
  return [
    rule(`Hyper Key layer activator "${key}"`).manipulators([
      map(key, { optional: 'any' })
        .condition(ifVar('hyper', 1))
        .toVar(LAYER_VAR, key, 0)
        .description(`Hold Hyper + ${key}`),
    ]),
  ]
})

export const rules = [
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
  ...layerActivatorRules,
]
