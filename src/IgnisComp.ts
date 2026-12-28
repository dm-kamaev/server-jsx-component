import * as crypto from 'node:crypto';
import Script from './element/Script'
import Link from './element/Link';
import CssClass, { CssNode } from './element/CssClass';
import CssLink from './element/CssLink';
import tpl from './tpl';
import { JSX, Js, Css } from './jsx.type';

import generator, { IGenCssIdentifier } from './generator';
import { escape, noEscape, serializeJsValue } from './jsx/escape';
import { ServerJSXComponentError } from './errors';

// interface methods for function component
interface IInstance<TSharedData extends Record<string, any> = Record<string, any>> {
  css: {
    (css: string): CssClass;
    (css: Link): Link;
    (css: CssNode): CssClass;
    (className: string, css: CssNode): CssClass;
  },
  cssLink: (href: string) => CssLink;
  link: (href: string) => Link;
  script: (src: string) => Script;
  escape: typeof escape;
  noEscape: typeof noEscape;
  serializeJsValue: typeof serializeJsValue;
  tpl: typeof tpl;
  getSharedData: () => TSharedData[]
}

const _idByCtor = new WeakMap<object, string>();

export default class IgnisComp<Props, Children = any[], SharedData extends Record<string, any> = Record<string, any>> implements JSX.IComponent<Props, Children> {
  readonly id: string;
  readonly tpl: typeof tpl = tpl;
  readonly escape = escape;
  readonly noEscape = noEscape;
  readonly serializeJsValue = serializeJsValue;
  private readonly _settings: { generatorClassName: IGenCssIdentifier['next']; generatorId: IGenCssIdentifier['next'] };
  private _css: Array<Css> = [];
  private _sharedData: SharedData = {} as SharedData;
  private _listSharedData: Array<SharedData> = [] as SharedData[];

  private _useExternalCss: boolean = false;
  private _orderCss = 0;


  public setCss(css: Array<Css>) {
    this._useExternalCss = true;
    this._css = css;
    this._orderCss = 0;
    return this;
  }

  static setDataForFuncComponent<TSharedData extends Record<string, any> = Record<string, any>>(
    fnComponent: {
      (...arg): JSX.Element,
      _css?: Array<Css>,
      _js?: (sharedData: Array<TSharedData>) => Array<Js>;
      _headJs?: (sharedData: Array<TSharedData>) => Array<Js>;
      _sharedData?: TSharedData
    },
    data: { css?: (this: IInstance<TSharedData>) => void, js?: (this: IInstance<TSharedData>) => Array<Js>; headJs?: (this: IInstance<TSharedData>) => Array<Js>; sharedData?: TSharedData }
  ): void {
    const comp = new IgnisComp({}, []);
    const methods = {
      css: comp.css.bind(comp),
      cssLink: comp.cssLink.bind(comp),
      link: comp.link.bind(comp),
      script: comp.script.bind(comp),
      escape: comp.escape.bind(comp),
      noEscape: comp.noEscape.bind(comp),
      serializeJsValue: comp.serializeJsValue.bind(comp),
      tpl: comp.tpl,
      getSharedData: () => [],
    };

    // fnComponent._css = undefined;
    if (!fnComponent._css && data.css) {
      data.css.bind(methods)();
      fnComponent._css = comp.$getCompCss();
    } else if (fnComponent._css && data.css) {
      comp.setCss(fnComponent._css);
      data.css.bind(methods)();
      fnComponent._css = comp.$getCompCss();
    }

    fnComponent._sharedData = data.sharedData || undefined;
    if (data.js) {
      const getJs = data.js;
      fnComponent._js = (sharedData: TSharedData[]) => {
        return getJs.bind({ ...methods, getSharedData: () => sharedData })();
      };
    }

    if (data.headJs) {
      const getHeadJs = data.headJs;
      fnComponent._headJs = (sharedData: TSharedData[]) => {
        return getHeadJs.bind({ ...methods, getSharedData: () => sharedData, })();
      };
    }
  }

  static cleanFuncComponent(fnComponent: { (...arg): JSX.Element, _css?: Array<Css>, _js?: (sharedData: Array<any>) => Array<Js>; _headJs?: (sharedData: Array<any>) => Array<Js>; _sharedData?: Record<string, any> }) {
    fnComponent._css = undefined;
    fnComponent._sharedData = undefined;
    fnComponent._js = undefined;
    fnComponent._headJs = undefined;
  }

  static setIdForFuncComponent(fnComponent: { (...arg): JSX.Element, _id?: string }) {
    if (fnComponent._id) {
      return fnComponent._id;
    }
    return fnComponent._id = crypto.randomUUID()+':'+(fnComponent.name || '');
  }

  static buildDataForRender(fnComponent: { (...arg): JSX.Element, _id: string; _css?: () => Array<Css>, _js?: (sharedData: Array<any>) => Array<Js>; _headJs?: (sharedData: Array<any>) => Array<Js>; _sharedData?: Record<string, any> }) {
    return {
      _id: fnComponent._id,
      _css: fnComponent._css,
      _js: fnComponent._js,
      _headJs: fnComponent._headJs,
      _sharedData: fnComponent._sharedData,
    };
  }

  constructor(public readonly props: Props, public children: Children, inputSettings?: { generatorClassName?: IGenCssIdentifier; generatorId?: IGenCssIdentifier }) {
    const ctor = new.target ?? this.constructor;
    let id = _idByCtor.get(ctor);
    if (!id) {
      id = crypto.randomUUID() + ':' + (ctor.name || '');
      _idByCtor.set(ctor, id);
    }
    this.id = id;

    const settings = {
      generatorClassName: inputSettings?.generatorClassName || generator.forClass(),
      generatorId: inputSettings?.generatorId || generator.forId(),
    };

    this._settings = {
      generatorClassName: () => settings.generatorClassName.next(),
      generatorId: () => settings.generatorId.next(),
    };
  }

  protected cssLink(href: string) {
    return new CssLink(href);
  }

  protected link(href: string) {
    return new Link(href);
  }

  protected script(src: string) {
    return new Script(src);
  }

  protected css(css: string): CssClass;
  protected css(css: Link): Link;
  protected css(css: CssNode): CssClass;
  protected css(className: string, css: CssNode): CssClass;
  protected css(...arg) {
    if (this._useExternalCss) {
      if (this._orderCss >= this._css.length) {
        throw new ServerJSXComponentError(
          `Component ${this.id}: css() was called more times than the ${this._css.length} rule(s) collected from an earlier instance of the same class; every instance of a class must call css() the same number of times`
        );
      }
      return this._css[this._orderCss++];
    }
    let obj: string | Link | CssClass;
    const hasOneParam = arg.length === 1;
    const param1 = arg[0];
    const param2 = arg[1];
    if ((hasOneParam && typeof param1 === 'string') || (hasOneParam && param1 instanceof Link)) {
      obj = param1;
    } else if (hasOneParam && param1 instanceof Object) {
      const class_name = this._settings.generatorClassName();
      obj = new CssClass(class_name, param1);
    } else if (arg.length === 2 && typeof param1 === 'string' && param2 instanceof Object) {
      const class_name = param1.replace(/^\./, '');
      obj = new CssClass(class_name, arg[1]);
    } else {
      throw new ServerJSXComponentError(`Invalid arguments: ${arg.join(', ')}`);
    }

    this._css.push(obj);
    return obj;
  }

  protected headJs(): Array<Js> {
    return [];
  }

  protected js(): Array<Js> {
    return [];
  }

  protected setSharedData<K extends keyof SharedData & string>(sharedData: SharedData): SharedData;
  // protected setSharedData<K extends keyof SharedData & string>(key: K, value: SharedData[K]) {
  protected setSharedData<K extends keyof SharedData & string>(key: K, value: SharedData[K]): SharedData[K];
  protected setSharedData(...arg) {
    // this._sharedData[key] = value;
    // return this._sharedData[key];
    const keyOrWholeObj = arg[0];
    const value = arg[1];
    if (arg.length === 1 && keyOrWholeObj) {
      const obj = keyOrWholeObj as SharedData;
      return this._sharedData = obj;
    } else {
      const key = keyOrWholeObj as keyof SharedData;
      this._sharedData[key] = value;
      return this._sharedData[key];
    }
  }

  protected $getSharedData() {
    return this._sharedData;
  }

  protected getListSharedData() {
    return this._listSharedData;
  }

  protected $setListSharedData(sharedData: Array<SharedData>) {
    this._listSharedData = sharedData;
  }

  protected $cleanSharedData() {
    this._listSharedData = [];
  }

  protected createId() {
    return this._settings.generatorId();
  }

  protected createClassName() {
    return this._settings.generatorClassName();
  }

  private _getCompCss() {
    return this._css;
  }

  // for functional component
  $getCompCss() {
    return this._getCompCss();
  }

  render(_props: Props, _children: Children): JSX.Element {
    throw new Error(`Method "render" is not implemented`);
  }

  buildDataForRender() {
    return {
      _id: this.id,
      _css: this._getCompCss(),
      _js: (sharedData: SharedData[]) => {
        this.$setListSharedData(sharedData);
        const js = this.js();
        this.$cleanSharedData();
        return js;
      },
      _headJs: (sharedData: SharedData[]) => {
        this.$setListSharedData(sharedData);
        const headJs = this.headJs();
        this.$cleanSharedData();
        return headJs;
      },
      _sharedData: this.$getSharedData(),
    };
  }
}


