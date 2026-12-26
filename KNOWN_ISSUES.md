# Known issues: escaping

Cons / real gaps (verified by execution, not just theory):

- [fixed] Non-string attribute values bypass escaping (same bug class as Preact's CVE) — values (incl. `CssClass` names) are now stringified before escaping
- [fixed] Attribute names unvalidated → spread injection — serializer now rejects names with whitespace/controls/`" ' > / =` (WHATWG rules) via `ServerJSXComponentError`, in both escape modes
- [fixed] Inline-JS strings in `headJs()`/`js()` raw by default; `escape` there used HTML entities in a raw-text context, producing invalid JS — `{ escape: true }` now covers inline js (neutralizes `</` -> `\u003c/`), and `this.escape` emits js escapes instead of html entities
- `escapeMeta` turns `"` into `'`, silently mutating titles
- No unit tests for `escape()`/`escapeAttributes()`/`escapeMeta()` at all
