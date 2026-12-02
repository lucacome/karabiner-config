# AGENTS.md

This repo generates a personal Karabiner-Elements config. One user, one Mac, no server. `src/rules.ts` is the only source of truth; `~/.config/karabiner/karabiner.json` is generated output and must not be edited by hand.

## Layout

- `src/rules.ts` — every key mapping. Edit here.
- `src/index.ts` — 4 lines: `writeToProfile('Default', rules)`.
- `src/rules.test.ts` — `node:test` checks for layer gating, duplicate keys, shell command format and app targets.
- `README.md` — the human key reference. Update its tables when keys change.

## Commands

```sh
npm test          # must pass
npm run typecheck # must pass
npm run build     # DESTRUCTIVE, see below
npm run dev       # DESTRUCTIVE, rewrites on every save
```

CI (`.github/workflows/ci.yml`) runs `npm test` and `npm run typecheck` on pushes to `main` and on pull requests.

`npm run build` replaces the `complex_modifications` of the **Default** profile in the live `~/.config/karabiner/karabiner.json`, and Karabiner reloads it instantly. Do not run it unless the user asks. There is no dry-run flag.

To inspect the generated JSON safely, write it into a throwaway home:

```sh
tmp=$(mktemp -d) && mkdir -p "$tmp/.config/karabiner"
echo '{"profiles":[{"name":"Default","complex_modifications":{"rules":[]}}]}' > "$tmp/.config/karabiner/karabiner.json"
HOME="$tmp" npx tsx src/index.ts
```

## Editing keys

All keys live in the `sublayers` object in `src/rules.ts`:

- `open('https://...')` — open a URL or Raycast deeplink.
- `app('Name', 'com.example.app')` — launch an app by bundle identifier. It emits `software_function.open_application`, not a shell command.
- `press('key', modifiers?)` — send a key.
- `window('top-half')` — Raycast window command.
- `{ to: [...], description: '...' }` — anything else, e.g. `frontmost_application_history_index: 1` for the previous app.

A top-level entry is a one-shot Hyper + key. An object entry is a layer: the key activates it while held and its children are the commands. Don't hand-write conditions; `hyperRules` gates each command on the layer variable `hyper_sublayer`.

Guidelines:

- One key per command inside a layer. The tests fail on duplicates.
- Use the helpers instead of raw `shell_command`; shell commands must start with `open ` and have single spaces (tested).
- Keep `description` values short: they show up in the Karabiner UI.
- Add tests only for new invariants. Do not add a test framework or dependencies; `node:test` plus the existing `tsx` is enough.
- Keep the README tables in sync with the code.
- Match the existing style: 2 spaces, single quotes, no semicolons, trailing commas.

## Gotchas

- A profile literally named `Default` must exist, otherwise the script exits 1 with a warning and writes nothing.
- Importing `src/index.ts` writes the live config. Tests import `src/rules.ts`, never the entry point.
- The Unicode rule descriptions (⌃⌥⇧⌘) are intentional, but keep new ones ASCII unless needed.
