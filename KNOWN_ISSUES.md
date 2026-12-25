# Known issues (found, not fixed — minor)

Found during the 2026-12-23 bug audit of `@ignis-web/server-jsx-component`.
Low severity; each one has a trivial workaround for consumers. Fix when touching
the file for another reason.

| Bug                                                                | File                                                      | Note                                  |
| ------------------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- |
| `convertAttributesToString` mutates the attributes object in place | `src/jsx/render.ts` (`Object.assign(inputAttributes, …)`) | side effect if a vnode is re-rendered |
