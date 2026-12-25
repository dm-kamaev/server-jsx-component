

import { Link } from '../src/index';

describe('[Link.ts]', function () {

  it('<link>', async function () {
    const link = new Link('/static/oxygen-fontfacekit/stylesheet.css').rel('stylesheet').charset('utf-8').media('print').sizes('114x114').type('text/css').toString();
    expect(link).toEqual('<link charset="utf-8" rel="stylesheet" media="print" sizes="114x114" type="text/css" href="/static/oxygen-fontfacekit/stylesheet.css"/>')
  });

  it('escapes href and attribute values', async function () {
    const link = new Link('/a?b=1&c=2"><script>').rel('stylesheet" onload="x').toString();
    expect(link).toEqual('<link rel="stylesheet&quot; onload=&quot;x" href="/a?b=1&amp;c=2&quot;&gt;&lt;script&gt;"/>');
  });

  it('leaves values raw when escapeMode is false', async function () {
    const link = new Link('/a?b=1&c=2">').toString(false);
    expect(link).toEqual('<link href="/a?b=1&c=2">"/>');
  });
});
