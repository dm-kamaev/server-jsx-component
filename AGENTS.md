# AGENTS.md

## Casts

Do not add `as any` to make TypeScript accept code until you have checked that the cast
is actually required — verify first. Example from this repo: `JSX.IntrinsicElements` is
`[key: string]: any` (`src/jsx.type.ts`), so arbitrary attribute keys — including hostile
ones in tests like `{ 'x" onclick="alert(1)': 'v' }` — already type-check with no cast.

A needless `as any` hides real type errors and defeats the typechecker in the one place
that is supposed to prove the fix. If a value is genuinely rejected, prefer widening or
fixing the type over casting.
