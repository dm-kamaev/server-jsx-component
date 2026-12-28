import { escapeInlineScriptRawText, serializeJsValue } from '../src/jsx/escape';

describe('[escape.ts]', function () {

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
