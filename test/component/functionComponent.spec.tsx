import { getJsxFactory, IgnisComp, render, JSX, Script, noEscape, CssClass, ServerJSXComponentError } from '../../src/index';

describe('[IgnisComp: functional component]', function () {
  const h = getJsxFactory();
  const JsCode = function (props: { escape?: boolean }, children: any[]): JSX.Element {
    return <fragment escape={props.escape || false}>{children}</fragment>;
  };

  const FormatDate = (props: { date: Date; style: string }) => {
    IgnisComp.setDataForFuncComponent<{ id: number }>(FormatDate, {
      css: function () {
        this.css('.time{color: green}');
      },
      sharedData: { id: Date.now() },
      headJs() {
        return [this.script('http://cool-timepicker.js'), `console.log('Ids of TimePicker ${JSON.stringify(this.getSharedData())}');`];
      },
      js() {
        return [
          // `console.log("This js code before sharedData = ${JSON.stringify(this.getSharedData())} </body>")`,
          <JsCode>console.log('TimePicker init {JSON.stringify(this.getSharedData())}');</JsCode>,
        ];
      },
    });
    const { date, style } = props;
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const dateStr = `${year}-${month}-${day}`;
    return (
      <time datetime={dateStr} style={style}>
        {dateStr}
      </time>
    );
  };

  beforeAll(() => {
    Script.createOnloadName = () => 'onload';
    Date.now = () => 1696432990412;
  });

  it('functional component without escape', async function () {
    const object = render.toObject(<FormatDate date={new Date('2023-09-23 01:00:00')} style={'color:<>red'}></FormatDate>, { escape: false });

    expect(object.html).toBe('<time datetime="2023-9-23" style="color:<>red">2023-9-23</time>');
    expect(object.css).toMatchObject(['.time{color: green}']);

    expect(object.headJs).toHaveLength(2);
    expect(object.headJs[0]).toBeInstanceOf(Script);
    expect(object.headJs[1]).toBe(`console.log('Ids of TimePicker [{"id":1696432990412}]');`);

    expect(object.js).toMatchObject([`console.log('TimePicker init [{"id":1696432990412}]');`]);
  });

  it('functional component with escape', async function () {
    const object = render.toObject(<FormatDate date={new Date('2023-09-23 01:00:00')} style={'"<script>alert(1);</script>"'}></FormatDate>, { escape: true });

    expect(object.html).toBe('<time datetime="2023-9-23" style="&quot;&lt;script&gt;alert(1);&lt;/script&gt;&quot;">2023-9-23</time>');
    expect(object.css).toMatchObject(['.time{color: green}']);

    expect(object.headJs).toHaveLength(2);
    expect(object.headJs[0]).toBeInstanceOf(Script);
    expect(object.headJs[1]).toBe(`console.log('Ids of TimePicker [{"id":1696432990412}]');`);

    expect(object.js).toMatchObject([`console.log('TimePicker init [{"id":1696432990412}]');`]);
  });

  it('component root returning boolean/null renders as empty (p.show && <p/> idiom)', function () {
    const Badge = (props: { show?: boolean; title?: string }) => props.show && <p>{props.title}</p>;
    const Nothing = () => null as any;

    expect(render.toObject(<Badge show={false} />, { escape: true }).html).toBe('');
    expect(render.toObject(<Badge show={undefined} />, { escape: true }).html).toBe('');
    expect(render.toObject(<Badge show={true} title={'a<b'} />, { escape: true }).html).toBe('<p>a&lt;b</p>');
    expect(
      render.toObject(
        <div>
          <Badge show={false} />
          <span>y</span>
        </div>,
        { escape: true },
      ).html,
    ).toBe('<div><span>y</span></div>');
    expect(render.toObject(<Nothing />, { escape: true }).html).toBe('');
  });

  it('boolean/nullish attribute values are omitted; data-*/aria- keep "false"', function () {
    const html = (el: JSX.Element) => render.toObject(el, { escape: true }).html;

    expect(html(<input type="checkbox" checked={false} />)).toBe('<input type="checkbox"></input>');
    expect(html(<input type="checkbox" checked={null} title={undefined} />)).toBe('<input type="checkbox"></input>');
    expect(html(<input type="checkbox" checked={true} />)).toBe('<input type="checkbox" checked="true"></input>');
    expect(html(<div data-x={false} aria-hidden={false} id={0} />)).toBe('<div data-x="false" aria-hidden="false" id="0"></div>');
  });

  it('non-string attribute values are stringified and escaped', function () {
    const html = (el: JSX.Element) => render.toObject(el, { escape: true }).html;
    const evil = { toString: () => '"><script>alert(1)</script>' };

    expect(html(<p data-x={evil} />)).toBe('<p data-x="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;"></p>');
    expect(html(<p data-x={['a<b']} />)).toBe('<p data-x="a&lt;b"></p>');
    expect(html(<div class={new CssClass('a"><i>x', {})} />)).toBe('<div class="a&quot;&gt;&lt;i&gt;x"></div>');
  });

  it('invalid attribute names throw instead of injecting', function () {
    const attrs = { 'x" onclick="alert(1)': 'v' };

    expect(() => render.toObject(<p {...attrs} />, { escape: true })).toThrow(ServerJSXComponentError);
    expect(() => render.toObject(<p {...attrs} />, { escape: false })).toThrow(ServerJSXComponentError);
    expect(() => render.toObject(<p {...({ '': 'v' } as any)} />, { escape: true })).toThrow(ServerJSXComponentError);
    expect(render.toObject(<div data-x="1" xml:lang="en" />, { escape: true }).html).toBe('<div data-x="1" xml:lang="en"></div>');
  });

  it('noEscape() in children renders raw', function () {
    expect(render.toObject(<p>{noEscape('<b>raw</b>')}</p>, { escape: true }).html).toBe('<p><b>raw</b></p>');
  });

  it('function component exposes escape/noEscape/tpl on this', function () {
    const Comp = (props: { id: number }) => {
      IgnisComp.setDataForFuncComponent(Comp, {
        headJs() {
          return [this.escape('<body>')];
        },
        js() {
          expect(this.noEscape).toBeInstanceOf(Function);
          expect(this.tpl.class({ x: true })).toEqual({ class: 'x' });
          return ['ok'];
        },
      });
      return <div>{props.id}</div>;
    };

    const object = render.toObject(<Comp id={1} />, { escape: true });
    expect(object.headJs).toEqual(['&lt;body&gt;']);
    expect(object.js).toEqual(['ok']);
  });

  it('a thrown render cleans function-component state', function () {
    const Comp = (props: { fail?: boolean }) => {
      IgnisComp.setDataForFuncComponent(Comp, {
        css() {
          this.css({ color: 'red' });
        },
      });
      if (props.fail) throw new Error('boom');
      return <div>ok</div>;
    };

    expect(() => render.toObject(<Comp fail />, { escape: true })).toThrow('boom');
    expect((Comp as any)._css).toBeUndefined();
    expect(render.toObject(<Comp />, { escape: true }).html).toBe('<div>ok</div>');
  });
});
