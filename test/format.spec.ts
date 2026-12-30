import format from '../src/transform/format';

describe('[format.ts]', function () {

  it('escapes < and > in title', function () {
    expect(format.title('</title><script>alert(1)</script>'))
      .toEqual('<title>&lt;/title&gt;&lt;script&gt;alert(1)&lt;/script&gt;</title>');
  });

  it('escapes < and > in description and keywords', function () {
    expect(format.description('"><script>alert(1)</script>'))
      .toEqual('<meta name="description" content="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;">');
    expect(format.keywords('a < b > c'))
      .toEqual('<meta name="keywords" content="a &lt; b &gt; c">');
  });

  it('keeps double quotes as &quot; instead of rewriting them to single quotes', function () {
    expect(format.title('He said "hi"')).toEqual('<title>He said &quot;hi&quot;</title>');
    expect(format.description('He said "hi"'))
      .toEqual('<meta name="description" content="He said &quot;hi&quot;">');
    expect(format.keywords('"a", "b"'))
      .toEqual('<meta name="keywords" content="&quot;a&quot;, &quot;b&quot;">');
  });

  it('leaves values raw when escapeMode is false', function () {
    expect(format.title('a & b < c', false)).toEqual('<title>a & b < c</title>');
    expect(format.description('a & b < c', false)).toEqual('<meta name="description" content="a & b < c">');
    expect(format.keywords('a & b < c', false)).toEqual('<meta name="keywords" content="a & b < c">');
  });

  it('neutralizes script-tag breakouts in joined js buffer', function () {
    expect(format.js(['alert(1)</script><script>alert(2)']))
      .toEqual('<script>alert(1)</\\u0073cript><\\u0073cript>alert(2)</script>');
  });

  it('neutralizes a breakout split across js entries', function () {
    expect(format.js(['log("</scr', 'ipt>")']))
      .toEqual('<script>log("</\\u0073cript>")</script>');
  });

  it('neutralizes uppercase </SCRIPT> case-insensitively', function () {
    expect(format.js(['x</SCRIPT>y'])).toEqual('<script>x</\\u0053cript>y</script>');
  });

  it('keeps js raw when escapeMode is false', function () {
    expect(format.js(['a</script>b'], false)).toEqual('<script>a</script>b</script>');
  });

  it('passes full <script> entries through verbatim', function () {
    expect(format.js(['<script>alert(1)</script>'])).toEqual('<script>alert(1)</script>');
  });

  it('neutralized js is still valid js', function () {
    const code = format.js(['const s = "a</script>b"; return s === "a</script>b";'])
      .replace(/^<script>/, '').replace(/<\/script>$/, '');
    expect(new Function(code)()).toBe(true);
  });

  it('leaves comparison and regex code untouched', function () {
    expect(format.js(['return 0</b/.test("b")']))
      .toEqual('<script>return 0</b/.test("b")</script>');
  });

  it('neutralizes style-tag breakouts in css', function () {
    expect(format.style(['.x{content:"</style><script>alert(1)</script>"}']))
      .toEqual('<style>.x{content:"\\3c /style><script>alert(1)</script>"}</style>');
    expect(format.style(['.x{background:url("</STYLE>")}']))
      .toEqual('<style>.x{background:url("\\3c /STYLE>")}</style>');
  });

  it('keeps css raw when escapeMode is false', function () {
    expect(format.style(['a</style>b'], false)).toEqual('<style>a</style>b</style>');
  });
});
