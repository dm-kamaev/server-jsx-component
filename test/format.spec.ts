import format from '../src/transform/format';

describe('[format.ts]', function () {

  it('escapes < and > in title', function () {
    expect(format.title('</title><script>alert(1)</script>'))
      .toEqual('<title>&lt;/title&gt;&lt;script&gt;alert(1)&lt;/script&gt;</title>');
  });

  it('escapes < and > in description and keywords', function () {
    expect(format.description('"><script>alert(1)</script>'))
      .toEqual('<meta name="description" content="\'&gt;&lt;script&gt;alert(1)&lt;/script&gt;">');
    expect(format.keywords('a < b > c'))
      .toEqual('<meta name="keywords" content="a &lt; b &gt; c">');
  });

  it('leaves values raw when escapeMode is false', function () {
    expect(format.title('a & b < c', false)).toEqual('<title>a & b < c</title>');
    expect(format.description('a & b < c', false)).toEqual('<meta name="description" content="a & b < c">');
    expect(format.keywords('a & b < c', false)).toEqual('<meta name="keywords" content="a & b < c">');
  });
});
