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
});
