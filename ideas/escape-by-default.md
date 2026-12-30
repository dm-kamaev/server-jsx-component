# Escape by default

Status: done.

## Problem

Escape is opt-in: `render.toObject|toHtmlPage|toTurboHtml(node, { escape: true })`.
Omitting `escape` (or passing nothing) renders raw HTML —
`src/jsx/render.ts:19,162,233` read `options.escape` falsy and skip escaping for
text children (`render.ts:123`), attributes (`render.ts:326-328`), inline JS
(`render.ts:267-270`) and page meta/js/style (`render.ts:207-217,244-245`).
README.md and AGENTS.md document this as intended ("escape is disabled by default"),
but it is the classic unsafe-by-default footgun: a new caller who forgets the option
gets XSS.

## Proposal

Make escape the default; keep `escape: false` as the explicit opt-out. One-line
change per entry point: `options.escape ?? true` in the three signatures above.
Everything downstream already keys off the single `escapeMode` boolean, and the
lower layers (`src/transform/format.ts`, `src/element/Script.ts`, `src/element/Link.ts`)
already default `escapeMode = true` — today those defaults never fire because the
top-level flag is always passed explicitly.

Escape hatches stay as-is: `noEscape()` / `NoEscape` (`src/jsx/escape.ts:110-116`),
the `noEscape` attribute (`render.ts:123,309`), and manual `escape()`.

Since **1.0.0 is not yet published**, this is not a breaking major — it can land
before the first release instead of forcing a 2.0.0.

## Prerequisites (all done before the flip)

1. **Unit specs for `escape()` / `escapeAttributes()`** — added in `test/escape.spec.ts`
   (commit `d309b0b`).
2. **`escapeMeta` `"` → `'` rewrite** — `escapeMeta` deleted; `escape()` emits `&quot;`
   (commit `4f87df7`).
3. **Default-pinning tests** — `test/escapeDefault.spec.tsx`: omitted option ⇒ escaped,
   `escape: false` still raw, `noEscape` still works.

## Cost

- ~12 README statements + AGENTS.md:39-45 flip from "opt-in" to "default on";
  stale "second argument for turn on escape mode" comments in `src/example/*.tsx`.
- Raw-HTML idioms that omit the option start escaping: tpl `.else('<p>…</p>')`
  (README.md:796, pinned raw in `test/tpl.spec.tsx:91`), `data-el-data={JSON.stringify(...)}`
  (`test/page.spec.tsx:248`), `<script>` JSX children (README.md:592 needs `noEscape`).
  All current test/example call sites pass explicit `escape: true|false`, so none break
  mechanically — only omitted-option callers are affected.
- Trusted-raw paths stay dangerous even with escape on and should be called out
  as such in the docs: `toObject().js` fragments are unneutralized (`render.ts:267-269`,
  README.md:543/605) and a full `<script>` string entry passes verbatim
  (`format.spec.ts:41-43`).
