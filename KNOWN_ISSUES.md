# Known issues: escaping

Cons / real gaps (verified by execution, not just theory):

- [fixed] Non-string attribute values bypass escaping (same bug class as Preact's CVE) — values (incl. `CssClass` names) are now stringified before escaping
- [fixed] Attribute names unvalidated → spread injection — serializer now rejects names with whitespace/controls/`" ' > / =` (WHATWG rules) via `ServerJSXComponentError`, in both escape modes
- Inline-JS strings in `headJs()`/`js()` raw by default; and `escape` there uses HTML entities in a raw-text context, producing invalid JS (`'` outside strings)
- `escapeMeta` turns `"` into `'`, silently mutating titles
- No unit tests for `escape()`/`escapeAttributes()`/`escapeMeta()` at all
