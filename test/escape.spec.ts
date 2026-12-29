import { escape, escapeAttributes, escapeInlineScriptRawText, noEscape, serializeJsValue, NoEscape } from '../src/jsx/escape';
import CssClass from '../src/element/CssClass';

describe('[escape.ts]', function () {

  it('escape() replaces &, <, >, ", \' with entities', function () {
    expect(escape('a & b < c > d " e \' f'))
      .toEqual('a &amp; b &lt; c &gt; d &quot; e &#39; f');
    expect(escape('plain text')).toEqual('plain text');
  });

  it('escape() passes through falsy, non-string and NoEscape values', function () {
    expect(escape(null)).toBeNull();
    expect(escape(undefined)).toBeUndefined();
    expect(escape('')).toEqual('');
    expect(escape(42)).toEqual(42);
    expect(escape({ a: 1 })).toEqual({ a: 1 });
    const raw = noEscape('<b>bold</b>');
    expect(escape(raw)).toBe(raw);
    expect(escape(raw)).toBeInstanceOf(NoEscape);
  });

  it('escapeAttributes() passes through falsy and primitive values unchanged', function () {
    expect(escapeAttributes(null)).toBeNull();
    expect(escapeAttributes({ a: null, b: undefined, c: true, d: false, e: 0, f: 42, g: 10n }))
      .toEqual({ a: null, b: undefined, c: true, d: false, e: 0, f: 42, g: 10n });
  });

  it('escapeAttributes() escapes string values', function () {
    expect(escapeAttributes({ title: 'a "b" <i>&</i>\'' }))
      .toEqual({ title: 'a &quot;b&quot; &lt;i&gt;&amp;&lt;/i&gt;&#39;' });
  });

  it('escapeAttributes() unwraps NoEscape to its raw data', function () {
    expect(escapeAttributes({ html: noEscape('<b>raw</b>') })).toEqual({ html: '<b>raw</b>' });
  });

  it('escapeAttributes() escapes CssClass names', function () {
    expect(escapeAttributes({ cls: new CssClass('a<b"c', {}) }))
      .toEqual({ cls: 'a&lt;b&quot;c' });
  });

  it('escapeAttributes() stringifies exotic values before escaping', function () {
    expect(escapeAttributes({ list: ['<a>', '"x"'] })).toEqual({ list: '&lt;a&gt;,&quot;x&quot;' });
    expect(escapeAttributes({ d: new Date(0) })).toEqual({ d: new Date(0).toString() });
    const hostile = { toString: () => '"><script>alert(1)</script>' };
    expect(escapeAttributes({ x: hostile }))
      .toEqual({ x: '&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;' });
  });

  it('neutralizes </script and <script in raw text', function () {
    expect(escapeInlineScriptRawText('</script><script>x'))
      .toEqual('</\\u0073cript><\\u0073cript>x');
    expect(escapeInlineScriptRawText('</SCRIPT>')).toEqual('</\\u0053cript>');
  });

  it('leaves valid code untouched', function () {
    expect(escapeInlineScriptRawText('return 0</b/.test("b")'))
      .toEqual('return 0</b/.test("b")');
    expect(escapeInlineScriptRawText('re = /<\\/s/')).toEqual('re = /<\\/s/');
  });

  it('serializeJsValue returns a complete quoted expression', function () {
    expect(serializeJsValue("';alert(1)//")).toEqual("\"';alert(1)//\"");
    expect(serializeJsValue('</script><script>alert(1)'))
      .toEqual('"\\u003c/script\\u003e\\u003cscript\\u003ealert(1)"');
  });

  it('serializeJsValue escapes U+2028/29 and round-trips', function () {
    expect(serializeJsValue('a\u2028b\u2029c')).toEqual('"a\\u2028b\\u2029c"');
    const value = { a: 'x"y', b: [1, null, true], s: '</script>' };
    expect(JSON.parse(serializeJsValue(value))).toEqual(value);
  });
});
