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
});
