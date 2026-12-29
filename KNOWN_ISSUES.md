# Known issues: escaping

Cons / real gaps (verified by execution, not just theory):

- [fixed] Non-string attribute values bypass escaping (same bug class as Preact's CVE) — values (incl. `CssClass` names) are now stringified before escaping
- [fixed] Attribute names unvalidated → spread injection — serializer now rejects names with whitespace/controls/`" ' > / =` (WHATWG rules) via `ServerJSXComponentError`, in both escape modes
- [fixed] Inline-JS strings in `headJs()`/`js()` raw by default; and `escape` there uses HTML entities in a raw-text context — js code is now never HTML-escaped; `<script`/`</script` is neutralized once at join time (`s` → `\u0073`), the per-element `escape` attr opts in when the global escape option is off, and `serializeJsValue` serializes untrusted data
- [fixed] title/meta values rewrote `"` into `'`, silently mutating titles/descriptions — `escapeMeta` is gone; `escape()` emits `&quot;`, which parsers decode back to `"`
- [fixed] No unit tests for `escape()`/`escapeAttributes()` — now covered directly in `test/escape.spec.ts` (alongside `escapeInlineScriptRawText`/`serializeJsValue`)
