import Minify from '../src/transform/Minify';

describe('[Minify]', () => {
  it('strips css comments containing * and /', () => {
    const minify = new Minify(true);
    expect(minify.style('.a{color:red}/* keep * and / here */.b{color:blue}')).toBe('.a{color:red}.b{color:blue}');
  });

  it('does not touch style when minify is off', () => {
    const minify = new Minify(false);
    expect(minify.style('.a { color: red; }')).toBe('.a { color: red; }');
  });

  it('minifies html outside preformatted and raw-text elements', () => {
    const minify = new Minify(true);
    const html = '<div>\n  <p> a   b </p>\n  <pre class="x"><code>a  b\nc</code></pre>\n  <textarea> x  y\nz </textarea>\n  <script>var x = 1; // comment\nvar y = 2;</script>\n  <style>.a {\n color: red;\n}</style>\n</div>';
    expect(minify.html(html)).toBe('<div> <p> a b </p> <pre class="x"><code>a  b\nc</code></pre> <textarea> x  y\nz </textarea> <script>var x = 1; // comment\nvar y = 2;</script> <style>.a {\n color: red;\n}</style> </div>');
  });

  it('preserves raw blocks case-insensitively', () => {
    const minify = new Minify(true);
    expect(minify.html('<div>a  b <PRE data-x=">"> x  y </PRE> c  d</div>'))
      .toBe('<div>a b <PRE data-x=">"> x  y </PRE> c d</div>');
  });

  it('does not touch html when minify is off', () => {
    const minify = new Minify(false);
    const html = '<div>\n  <pre>a  b</pre>\n</div>';
    expect(minify.html(html)).toBe(html);
  });
});
