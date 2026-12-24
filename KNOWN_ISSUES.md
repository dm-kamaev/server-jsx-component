# Known issues (found, not fixed — minor)

Found during the 2026-12-23 bug audit of `@ignis-web/server-jsx-component`.
Low severity; each one has a trivial workaround for consumers. Fix when touching
the file for another reason.

| Bug | File | Note |
|-----|------|------|
| `title` / `description` / `keywords` escape `&` and `"` but not `<` / `>` | `src/transform/format.ts:4-18` | minor injection into `<head>` meta |
| `Link.toString` interpolates `href` / attrs unescaped | `src/element/Link.ts:41` | attacker-controlled href would need to be rendered |
| `convertAttributesToString` mutates the attributes object in place | `src/jsx/render.ts` (`Object.assign(inputAttributes, …)`) | side effect if a vnode is re-rendered |

Skipped from the audit: `src/example/` was not audited.
