# Ideas

## Idea C: Live CSS container — make conditional `css()` calls work

### Problem

Every instance of a component class must call `css()` the same number of times,
in the same order. The first instance's rules are collected; later instances
"replay" them positionally (`IgnisComp.setCss` / `_orderCss`). A conditional call
(e.g. `if (props.extra) this.css(...)` on only some instances) breaks this: a
later instance reads past the collected array and throws
`ServerJSXComponentError` (before that fix it silently dropped the `class`
attribute).

The README already documents this constraint ("You shouldn't create css inside
block if/else… It will not work!"). The blessed pattern is a fixed call count
with conditional _use_ of the returned objects — see `BookYear` in the tests.

### Why it's hard now

Two structural reasons:

1. **Positional replay** (`_css[_orderCss++]`) can only hand back rules the
   collector already minted — a new conditional rule has no slot.
2. **The output pipeline snapshots.** `traverseToObject` accumulates CSS with
   `css = css.concat(_css)` at post-order unwind (`src/jsx/render.ts`), so a rule
   appended to the shared array by a _later sibling_ instance is dropped — the
   parent's `concat` already copied the array. The loss is tree-shape-dependent
   (`<A1/><A2/>` loses it, some nested cases keep it), so "just append on
   overflow" is silently wrong rather than a safe fallback.

### Proposal

Replace the per-frame `concat` accumulation with **one live CSS container per
render**. Rules are appended to the container as instances mint them; the final
`<style>` drains it once. Dedup by rule body (or keep per-class but let the
container grow) and keep class-name stability via a body → generated-name map.

- A conditional extra rule gets a fresh name, is appended, and ships with its
  `<style>` rule — no throw, no missing style.
- `setCss`/`_orderCss` positional replay becomes unnecessary (or a fast path
  when the call count matches).

### Cost

- Rewrites the CSS accumulation in `render.ts` (live container instead of
  per-frame `concat`) and likely the `setCss`/`_orderCss` mechanism.
- Churns tests that pin **literal generated names** (`class="a"`, `"b"`,
  `"f"`/`"e"` in `BookYear`) and exact css ordering, because minting order
  changes.
- Forces a dedup-semantics decision: per-component-class vs per-rule-body.

## References

- https://github.com/cyokodog/vnode-parser (migrated from the old `todo.md`)

Support object as second parameter instead of boolean
const result = render.toObject(<div>{cond && <p>x</p>}{null}{undefined}{true}<span>y</span></div>, true);
