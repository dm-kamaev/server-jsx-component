import Script from '../src/element/Script';

describe('[Script.ts]', function () {

  it('escapes src attribute', function () {
    expect(new Script('/a.js" onerror="alert(1)').toString())
      .toEqual('<script src="/a.js&quot; onerror=&quot;alert(1)"></script>');
  });

  it('leaves src raw when escapeMode is false', function () {
    expect(new Script('/a.js?x=1&y=2').toString(false))
      .toEqual('<script src="/a.js?x=1&y=2"></script>');
  });

  it('neutralizes script tags in code() when escapeMode is true', function () {
    expect(new Script('').code('a</script><script>alert(1)').toString())
      .toEqual('<script>a</\\u0073cript><\\u0073cript>alert(1)</script>');
  });

  it('neutralizes script tags in onload callback', function () {
    const html = new Script('').onload('a</script><script>alert(1)').toString();
    expect(html).toContain('a</\\u0073cript><\\u0073cript>alert(1)');
    expect(html).not.toContain('a</script>');
  });

  it('keeps code raw when escapeMode is false', function () {
    expect(new Script('').code('a</script>b').toString(false))
      .toEqual('<script>a</script>b</script>');
  });
});
