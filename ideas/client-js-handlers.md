# Client JS handlers — `$`-methods serialized to the frontend

Status: proposed. Sketch in `src/example/example_1.tsx` (currently throws —
`$onClick` executes as server code); README TODO "Add support handlers
onClick/onChange and etc".

## Goal

A component method prefixed with `$` is **client-side JavaScript**, shipped to
the browser instead of executed on the server:

```tsx
class Author extends IgnisComp<{ id: number; name: string }> {
  // constraints: no outer variables (imports, module constants), no `this`
  $onClick({ id }: { id: number }, e: Event, { document, setTimeout }: Window) {
    const el = document.getElementById('#' + id);
    setTimeout(() => { if (el) el.innerHTML = `<div>Rerender</div>`; }, 2000);
  }

  render() {
    return (
      <div id={this.props.id} {...this.on.click(this.$onClick({ id: this.props.id }))}>
        …
      </div>
    );
  }
}
```

Signature `(props, event, window-globals)`. The call in `render()` must **not
run the body** — it returns a descriptor `{key, props}`.

## API shape (decided)

- Registration: `{...this.on.click(this.$method({ id }), opts)}` — `on.*`
  namespace (lowercase, consistent with `this.css`), bare DOM event names,
  `keyof HTMLElementEventMap` typing for autocomplete. Modifiers via `opts`:
  `once | capture | passive | preventDefault | stopPropagation`.
  `onClick={descriptor}` is rejected with a render error (typo safety, single
  path).
- Emitted HTML: `data-on-click='{"id":1}'` — 1:1 with `addEventListener(name)`,
  no case-mapping in the delegation runtime. Props JSON must satisfy
  `type Serializable`.
- Spreading costs one extra small alloc + shallow merge per handler — noise in
  the render profile; not a reason to prefer `onClick=`.

## Interception (dev)

In `IgnisComp` construction, scan the **subclass own** prototype for `$`-methods
(framework internals `$getSharedData`/`$getCompCss`/… live on `IgnisComp`
itself, so they are not hit), capture `Function.prototype.toString` once per
class (WeakMap pattern like `_idByCtor`), shadow the method so the call returns
the descriptor. TS types are already erased at transpile time — captured source
is plain JS. Only the function text ships, so the no-`this`/no-outer-vars
constraints are structurally guaranteed.

## Production: CLI scan → in-memory map

1. CLI scans the **built output** (`dist/` — the exact bytes the server loads,
   so keys match `toString` output by construction; never source `.tsx`).
   Transpiles/validates each `$`-method; key = short content **hash** of the
   shipped code.
2. App boot: load `handlers.js` into memory — a single structure,
   `Record<hash, { code, src }>` (`src` = `file#Class.$method` provenance for
   error messages only). **No position array**: positions shift when methods
   are added and HTML/artifacts cache independently → stale-cache runs the
   wrong handler. Content hashes are fail-safe (miss = loud error), stable
   across builds, and dedup identical bodies. A per-page subset is selected at
   render time, so HTML + code ship together — no artifact skew.
3. Request: descriptor keys accumulate in a per-page `Set` (dedup); at the
   existing `_js` emission point look up codes and emit one `<script>`: registry
   `{hash: fn}` + a small delegation runtime that reads `data-on-*`, parses
   props, calls `fn(props, e, window)`. Missing key = render error.

Dev fallback: map miss → runtime `toString` extraction with a loud warning
(system works without the CLI; `tsx` examples have no `dist/`).

## Safety checks (eslint plugin in-package)

`src/eslint/` exported as `@ignis-web/server-jsx-component/eslint`
(`plugins: {ignis: …}`); shared core in `src/client/checks.ts`, reused by the
scan backstop. Rule targets `$`-methods (name pattern) in `IgnisComp`
subclasses and enforces: no `this`/`super`, no free identifiers
(`scope.through` empty — `document`/`setTimeout` arrive as params via the 3rd
arg, so no globals whitelist), no runtime-emitting TS (enums, namespaces,
decorators, parameter properties). Erased-only syntax (`as`, `<>`, generics,
annotations) is fine.

## Targets

App tsconfig ES2024 is fine (server = Node). Pin the **handler** transpile
target to `es2020` in the scan CLI independently — `target: ES2024` implies
`lib: ES2024`, which type-checks built-ins (`Promise.withResolvers`,
`Set.prototype.intersection`, `Array.prototype.toSorted`) that need ~2023–2024
browsers. Extraction needs only ≥ES2015 class-method syntax (any modern target
keeps it; ES5 downleveling would break it).

## Hazards

- Inline `<script>` bodies: `</script>` breakout (`KNOWN_ISSUES.md` — the
  `escapeJsCode` fix was once reverted); neutralize `</` in shipped code.
- Minified server bundles change `toString` text — scanning `dist/` after
  minification keeps keys exact.
- `$` prefix collides with framework-internal `$*` methods — exclusion by
  "user subclass own prototype" is load-bearing.
- `eval`/`new Function` inside a client method evade scope analysis — ban
  explicitly in the rule if needed.
