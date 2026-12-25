# Known issues (found, not fixed — minor)

Found during the 2026-12-23 bug audit of `@ignis-web/server-jsx-component`.
Low severity; each one has a trivial workaround for consumers. Fix when touching
the file for another reason.

None currently. Fixed 2026-12-25: `convertAttributesToString` mutated the vnode's
attributes object in place (`src/jsx/render.ts`) — re-rendering the same vnode
leaked attributes from the previous branch. Now merges into a shallow copy; see
're-render of the same vnode does not leak attributes' in `test/tpl.spec.tsx`.
