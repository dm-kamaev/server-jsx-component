# Known issues (found, not fixed — minor)

Found during the 2026-12-23 bug audit of `@ignis-web/server-jsx-component`.
Low severity; each one has a trivial workaround for consumers. Fix when touching
the file for another reason.

| Bug | File | Note |
|-----|------|------|
| `input.match(…)` may return `null` → destructuring throws `TypeError` instead of the intended `Invalid media range` error | `src/mediaRange.ts:59,65` | only on malformed input |
| `title` / `description` / `keywords` escape `&` and `"` but not `<` / `>` | `src/transform/format.ts:4-18` | minor injection into `<head>` meta |
| `Link.toString` interpolates `href` / attrs unescaped | `src/element/Link.ts:41` | attacker-controlled href would need to be rendered |
| `convertAttributesToString` mutates the attributes object in place | `src/jsx/render.ts` (`Object.assign(inputAttributes, …)`) | side effect if a vnode is re-rendered |
| `Script.createOnloadName` = `Math.floor(Date.now() + COUNTER++)` | `src/element/Script.ts:8` | weak uniqueness, not a real collision risk at render volume |
| `npm test` = `jest --watchAll` hangs in non-interactive shells | `Makefile:5` + `package.json` | CI uses `make ci` → unaffected |

Skipped from the audit: `src/example/` was not audited.
