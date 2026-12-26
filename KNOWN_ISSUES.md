# Known issues: escaping

Cons / real gaps (verified by execution, not just theory):

- [fixed] Non-string attribute values bypass escaping (same bug class as Preact's CVE) — values (incl. `CssClass` names) are now stringified before escaping
- Attribute names unvalidated → spread injection `x" onclick="alert(1)`
- Inline-JS strings in `headJs()`/`js()` raw by default; and `escape` there uses HTML entities in a raw-text context, producing invalid JS (`'` outside strings)
- `escapeMeta` turns `"` into `'`, silently mutating titles
- No unit tests for `escape()`/`escapeAttributes()`/`escapeMeta()` at all
