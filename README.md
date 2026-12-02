# karabiner-config

My [Karabiner-Elements](https://karabiner-elements.pqrs.org/) configuration, written in TypeScript with [karabiner.ts](https://github.com/evan-liu/karabiner.ts).

Caps Lock is a hyper key (⌃⌥⇧⌘). Tap it alone and you get Escape. Hold it together with a layer key and the keyboard becomes a shortcut pad for apps, windows, music and Raycast.

Below, **Hyper** means "hold Caps Lock". **Hyper + B + C** means "hold Caps Lock, hold B, press C". The layer key has to stay held; releasing it ends the layer. Pressing another layer key while one is held switches to that layer.

## How it works

- **Caps Lock** is ⌃⌥⇧⌘ while held, Escape when tapped alone.
- **Fn** on the built-in keyboard becomes Control (so Fn shortcuts are gone on the laptop keyboard).
- Every layer key is hold-to-activate. Releasing it returns to normal typing, so a layer never gets stuck.
- Commands work with any other modifiers held: Hyper + B + Shift + C still opens Claude.

## All keys

### No layer

| Keys | Action |
| --- | --- |
| Hyper + Tab | Focus the previous app |
| Hyper + Space | New Notion todo (Raycast) |
| Hyper + A | Ctrl + A (tmux prefix) |

### Hyper + B — Browse

| Keys | Action |
| --- | --- |
| Hyper + B + C | Open claude.ai |
| Hyper + B + G | Open GitHub notifications |
| Hyper + B + M | Open 9to5Mac |
| Hyper + B + P | Save bookmark to Karakeep, "Projects" list |
| Hyper + B + R | Open Reddit |
| Hyper + B + Y | Open YouTube |

### Hyper + O — Open apps

| Keys | Action |
| --- | --- |
| Hyper + O + B | Brave Browser |
| Hyper + O + C | Calendar |
| Hyper + O + D | Finder at `~/Downloads` |
| Hyper + O + F | Finder |
| Hyper + O + I | Messages |
| Hyper + O + M | Music |
| Hyper + O + P | Bitwarden |
| Hyper + O + R | Discord |
| Hyper + O + S | Signal |
| Hyper + O + T | Ghostty |
| Hyper + O + V | Visual Studio Code - Insiders |
| Hyper + O + W | WhatsApp |
| Hyper + O + Y | System Settings |
| Hyper + O + Z | Zoom |

### Hyper + W — Window

Uses Raycast window management.

| Keys | Action |
| --- | --- |
| Hyper + W + K | Top half |
| Hyper + W + J | Bottom half |
| Hyper + W + H | Left half |
| Hyper + W + L | Right half |
| Hyper + W + F | Maximize |
| Hyper + W + C | Almost maximize |

### Hyper + S — System

| Keys | Action |
| --- | --- |
| Hyper + S + U | Volume up |
| Hyper + S + J | Volume down |
| Hyper + S + I | Brightness up |
| Hyper + S + K | Brightness down |
| Hyper + S + L | Lock screen (⌃⌘Q) |
| Hyper + S + P | Play / pause |
| Hyper + S + ; | Next track |
| Hyper + S + E | Home Assistant lights (Raycast) |
| Hyper + S + D | Toggle Do Not Disturb (Raycast) |
| Hyper + S + C | Open camera (Raycast) |

### Hyper + V — Move

`hjkl` move the cursor like Vim because V is under the left hand (M is taken by Music).

| Keys | Action |
| --- | --- |
| Hyper + V + H | Left arrow |
| Hyper + V + J | Down arrow |
| Hyper + V + K | Up arrow |
| Hyper + V + L | Right arrow |
| Hyper + V + M | ⌘⇧K, Homerow magic move |
| Hyper + V + S | ⌘⇧J, Homerow scroll mode |
| Hyper + V + D | ⇧⌥D |
| Hyper + V + U | Page down |
| Hyper + V + I | Page up |

### Hyper + C — Music

| Keys | Action |
| --- | --- |
| Hyper + C + P | Play / pause |
| Hyper + C + N | Next track |
| Hyper + C + B | Previous track |

### Hyper + R — Raycast

| Keys | Action |
| --- | --- |
| Hyper + R + C | Color picker |
| Hyper + R + N | Dismiss notifications |
| Hyper + R + E | Search emoji and symbols |
| Hyper + R + H | Clipboard history |

## Use it

Requires macOS, Node, and Karabiner-Elements with a profile named `Default`.

```sh
npm install
npm run build   # writes the rules into ~/.config/karabiner/karabiner.json
```

If your profile has a different name, change it in `src/index.ts`. This **replaces** the complex modifications of that profile, so do not keep hand-written rules in the same profile.

## Edit it

All keys live in the `sublayers` object in `src/rules.ts`. A key can be:

- `open('https://...')` — open a URL or Raycast deeplink;
- `app('Brave Browser', 'com.brave.Browser')` — launch an app by bundle identifier (find it in EventViewer → Frontmost Application);
- `press('left_arrow')` — send a key, optionally with modifiers, e.g. `press('q', ['right_control', 'right_command'])`;
- `window('top-half')` — a Raycast window command;
- a full `{ to: [...], description: '...' }` object for anything else.

A top-level entry like `a: press('a', ['left_control'])` becomes a one-shot Hyper + A. An object entry like `o: { ... }` becomes a layer: the key itself activates it and its children are the commands.

The tests check that no key appears twice inside a layer, that every command is gated on its own layer, that shell commands are well formed, and that every `open_application` targets a bundle ID or an app-history index. Keep the tables above in sync when you add a key.

```sh
npm test        # layer gating, duplicate keys, shell commands and app targets
npm run typecheck
npm run dev     # regenerate on save
```
