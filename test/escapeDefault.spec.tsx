import { getJsxFactory, IgnisHtmlPage, noEscape, render, JSX } from '../src/index';

describe('[escape by default]', function () {
  const h = getJsxFactory();

  it('toObject escapes children and attributes when escape option is omitted', function () {
    const obj = render.toObject(<p title={'a"b'}>{'<b>x</b>'}</p>);
    expect(obj.html).toBe('<p title="a&quot;b">&lt;b&gt;x&lt;/b&gt;</p>');
    expect(obj.html).toBe(render.toObject(<p title={'a"b'}>{'<b>x</b>'}</p>, { escape: true }).html);
  });

  it('escape: false still renders raw', function () {
    const obj = render.toObject(<p title={'a"b'}>{'<b>x</b>'}</p>, { escape: false });
    expect(obj.html).toBe('<p title="a"b"><b>x</b></p>');
  });

  it('noEscape hatch works with the default', function () {
    const obj = render.toObject(<p>{noEscape('<b>x</b>')}</p>);
    expect(obj.html).toBe('<p><b>x</b></p>');
  });

  it('toHtmlPage escapes title/meta/js when escape option is omitted', function () {
    class Page extends IgnisHtmlPage<{}, any[]> {
      title() {
        return 'He said "hi"';
      }
      description() {
        return 'a & b < c';
      }
      js() {
        return ['console.log("</body>");'];
      }
      render() {
        return <p>{'<i>x</i>'}</p>;
      }
    }

    const html = render.toHtmlPage(<Page />);
    const escaped = render.toHtmlPage(<Page />, { escape: true });
    expect(html).toBe(escaped);
    expect(html).toContain('<title>He said &quot;hi&quot;</title>');
    expect(html).toContain('<meta name="description" content="a &amp; b &lt; c">');
    expect(html).toContain('<p>&lt;i&gt;x&lt;/i&gt;</p>');
    expect(html).toContain('console.log("</body>");');
  });

  it('toTurboHtml escapes when escape option is omitted', function () {
    const page = <p>{'<b>x</b>'}</p>;
    const obj = render.toTurboHtml(page, { targetElId: 't' });
    const escaped = render.toTurboHtml(page, { targetElId: 't', escape: true });
    expect(obj).toEqual(escaped);
    expect(obj.html).toBe('<p>&lt;b&gt;x&lt;/b&gt;</p>');
  });
});
