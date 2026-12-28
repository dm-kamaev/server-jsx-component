# AGENTS.md

Single-package npm library: server-side JSX → HTML renderer (no React). Entry: `src/index.ts`;
rendering core in `src/jsx/render.ts`, escaping in `src/jsx/escape.ts`. `README.md` is the API
reference; `KNOWN_ISSUES.md` tracks open escape gaps; `ideas/` holds design notes (one file per
idea: live CSS container, escape options object, client JS handlers).

## Commands (Makefile is the source of truth; npm scripts just delegate to it)

- `make test` / `make lint` (`npx eslint src test`) / `make ts_check` (`npx tsc --noEmit`)
- Single test file: `npx jest test/foo.spec.ts` (ts-jest; `.ts`/`.tsx` specs under `test/`)
- `make ci` = lint → ts_check → test_coverage → build — this is what `.github/workflows` runs
- `make publish` = clean → test_badge → lint → ts_check → build → `npm publish`; `make test_badge`
  regenerates `coverage/badge-statements.svg`, which is committed (gitignore keeps only that file
  under `coverage/`)
- Examples `src/example/*.tsx` run with `npx tsx` and are kept in sync with the current API

Verification ritual in this repo's commits: run jest (note N/N), eslint, and `tsc --noEmit`, and
record results in the commit message.

## JSX

`tsconfig.json` sets `jsx: react` + `jsxFactory: h`. Every file containing JSX — including new
test files — must have `const h = getJsxFactory();` in scope, or the output silently references an
undefined `h`. Use `const h = getJsxFactory();` exactly as `src/example/example_1.tsx` does.

## css() positional replay (easy to break)

Every instance of a component class must call `this.css()` the same number of times, in the same
order. The first instance's rules are collected; later instances replay them positionally
(`IgnisComp.setCss` / `_orderCss` in `src/IgnisComp.ts`). A conditional call — `if (...) this.css(...)`
on only some instances — throws `ServerJSXComponentError` ("css() was called more times than ...").
Fix the call count; make only the *use* of the returned `CssClass` conditional (pattern: `BookYear`
in the tests). For function components, `IgnisComp.setDataForFuncComponent({ css() { ... } })`
collects only `this.css()` calls — the return value of the `css` option is ignored.

## Escape / XSS

- Escape is opt-in: `render.toObject|toHtmlPage|toTurboHtml(node, { escape: true })` — an options
  object, not a positional boolean.
- Attribute-name validation and non-string attribute value stringification run in *both* escape
  modes by design (security, not escaping) and throw `ServerJSXComponentError` on invalid names.
- Before touching `src/jsx/escape.ts` read `KNOWN_ISSUES.md`: js code in `headJs()`/`js()` is never
  HTML-escaped (join-time `<script`/`</script` neutralization instead), `escapeMeta` rewrites `"` → `'`,
  and `escape()`/`escapeAttributes()` still have no unit specs.

## Casts

Do not add `as any` to make TypeScript accept code until you have checked that the cast
is actually required — verify first. Example from this repo: `JSX.IntrinsicElements` is
`[key: string]: any` (`src/jsx.type.ts`), so arbitrary attribute keys — including hostile
ones in tests like `{ 'x" onclick="alert(1)': 'v' }` — already type-check with no cast.

A needless `as any` hides real type errors and defeats the typechecker in the one place
that is supposed to prove the fix. If a value is genuinely rejected, prefer widening or
fixing the type over casting.
