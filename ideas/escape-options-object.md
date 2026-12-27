# Escape: options object instead of positional boolean

Status: done.

`render.toObject|toHtmlPage|toTurboHtml(node, { escape: true })` takes an options
object (see `README.md` / `AGENTS.md`); the old positional boolean
(`render.toObject(<div>…</div>, true)`) was the original proposal and has been
superseded by that API.
