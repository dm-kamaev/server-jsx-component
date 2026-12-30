import Script from '../element/Script';
import CssClass from '../element/CssClass';
import Minify from '../transform/Minify';
import format from '../transform/format';

import { JSX, Css, Js, ContextRender } from '../jsx.type';

import { escape, escapeAttributes, escapeInlineScriptRawText, NoEscape } from './escape';
import { ServerJSXComponentError } from '../errors';
import { ID_IF_ELSEIF_ELSE, ID_SWITCH_CASE } from '../tpl';

const fragmentName = 'fragment' as const;

// WHATWG attribute-name rules: no whitespace, controls, or `" ' > / =` — those end/name-break the attribute in the parser
const validAttrName = /^[^\s"'>/=\u0000-\u001F\u007F]+$/;

export function toObject(
  vnode: JSX.Element,
  options: { escape?: boolean } = {},
  context: ContextRender = {},
) {
  const escapeMode = options.escape ?? true;

  const { css, html, getHeadJs, getJs, domId } = traverseToObject(vnode, escapeMode, context);

  const headJs = getHeadJs.map(el => {
    return el.get(context[el.id].sharedData || []).map(convertJsInlineToString(context, escapeMode));
  }).flat();

  const js = getJs.map(el => {
    return el.get(context[el.id].sharedData || []).map(convertJsInlineToString(context, escapeMode));
  }).flat();

  return { css, html, headJs, js, domId };
};


function traverseToObject(
  inputVnode: JSX.Element,
  escapeMode: boolean,
  context: ContextRender = {},
): {
    css: Array<Css>,
    html: string;
    getHeadJs: Array<{
      id: string;
      get: (sharedData: any[]) => Array<Js>;
    }>,
    getJs: Array<{
      id: string;
      get: (sharedData: any[]) => Array<Js>;
    }>,
    domId?: string
 } {
  let css: Array<Css> = [];
  let getJs: Array<{ id: string; get: (sharedData: any[]) => Array<Js> }> = [];
  let getHeadJs: Array<{ id: string; get: (sharedData: any[]) => Array<Js> }> = [];

  const vnode1: JSX.Element = inputVnode;

  if (vnode1 === null || vnode1 === undefined || typeof vnode1 === 'boolean') {
    return { css, html: '', getHeadJs, getJs };
  }
  if (typeof vnode1 !== 'object') {
    return { css, html: vnode1, getHeadJs, getJs };
  }
  const vnode =  vnode1._build?.(context) || vnode1;
  const { elementName, attributes, children: _children } = vnode;

  const id = vnode._id;

  if (id && !context[id]) {
    if (vnode._css) {
      css = vnode._css;
    }

    if (vnode._headJs) {
      getHeadJs.push({ id, get: vnode._headJs });
    }

    if (vnode._js) {
      getJs.push({ id, get: vnode._js });
    }

    context[id] = { css, sharedData: [] };
  }

  const sharedData = vnode._sharedData;
  if (sharedData && id) {
    context[id].sharedData.push(sharedData);
  }

  if (vnode._build && !elementName) {
    const { css: _css, html, getHeadJs: _getHeadJs, getJs: _getJs } = traverseToObject(vnode, escapeMode, context);
    if (_css.length) {
      css = css.concat(_css);
    }
    if (_getHeadJs.length) {
      getHeadJs = getHeadJs.concat(_getHeadJs);
    }
    if (_getJs.length) {
      getJs = getJs.concat(_getJs);
    }
    return { css, html, getHeadJs, getJs };
  }

  const children = escapeMode && !attributes?.noEscape ? ((_children || []).map(item => escape(item))) : _children;
  const htmlChildren: string = children ? children.map(vnode => {
    if (vnode === null || vnode === undefined || typeof vnode === 'boolean') {
      return '';
    }
    if (typeof vnode !== 'object') {
      if (vnode === ' ') {
        vnode = vnode.trim();
      }
      return vnode;
    }
    if (vnode instanceof NoEscape) {
      if (typeof vnode.data === 'string') {
        return vnode.data;
      }
      vnode = vnode.data;
    }
    const { css: _css, html, getHeadJs: _getHeadJs, getJs: _getJs } = traverseToObject(vnode, escapeMode, context);
    if (_css.length) {
      css = css.concat(_css);
    }
    if (_getHeadJs.length) {
      getHeadJs = getHeadJs.concat(_getHeadJs);
    }
    if (_getJs.length) {
      getJs = getJs.concat(_getJs);
    }
    return html;
  }).join('') : '';

  // serialize attributes
  const attribtesAsString = convertAttributesToString(attributes, escapeMode);
  const html = !elementName ? '' : elementName === fragmentName ? htmlChildren : `<${elementName}${attribtesAsString}>${htmlChildren}</${elementName}>`;

  return { css, html, getHeadJs, getJs, domId: attributes?.id };
};


export function toHtmlPage(input: JSX.ElementPage, options: { escape?: boolean } = {}) {
  const escapeMode = options.escape ?? true;
  const context = {};
  const vnode = input._build(context);
  const pageAttributes = vnode._pageAttributes;

  let listHeadJs: Array<string | Script> = (vnode._headJs?.([vnode._sharedData]).map(convertJsInlineToString(context, escapeMode)) || []);
  let listJs: Array<string | Script> = (vnode._js?.([vnode._sharedData]).map(convertJsInlineToString(context, escapeMode)) || []);
  let listStyle: Array<Css> = vnode._css ? vnode._css : [];

  // The page's own css/js/headJs were already read above. Strip them from the vnode
  // so toObject does not emit them again — a plain-element page root (no nested _build)
  // otherwise re-registers them and every page-level rule/js appears twice.
  const body = {
    ...vnode,
    _id: undefined,
    _css: undefined,
    _js: undefined,
    _headJs: undefined,
    _sharedData: undefined,
  };

  const el = toObject(body, { escape: escapeMode }, context);

  listStyle = listStyle.concat(el.css);
  listJs = listJs.concat(el.js);
  listHeadJs = listHeadJs.concat(el.headJs);

  const headJs = format.js(listHeadJs, escapeMode);
  const js = format.js(listJs, escapeMode);
  const style = format.style(listStyle, escapeMode);
  const minify = new Minify(vnode._minify ?? false);
  return (
    '<!DOCTYPE html>' +
    `${vnode._htmlTag}` +
    '<head>' +
      `${minify.html(format.title(pageAttributes?.title || vnode._title, escapeMode))}` +
      `${minify.html(format.description(pageAttributes?.description || vnode._description, escapeMode))}` +
      `${minify.html(format.keywords(pageAttributes?.keywords || vnode._keywords, escapeMode))}` +

    `${(vnode._head || []).join('')}` +

    `${minify.style(style)}` +
    `${headJs}` +
    '</head>' +
    '<body>' +
    `${minify.html(el.html)}` +
    `${js}` +
    '</body>' +
    '</html>'
  );
};


export function toTurboHtml(vnode: JSX.Element, options: { targetElId?: string | number; escape?: boolean, minify?: boolean } = {}) {
  const escapeMode = options.escape ?? true;
  const { html, css: listStyle, headJs: listHeadJs, js: listJs, domId } = toObject(vnode, { escape: escapeMode });

  let id = options.targetElId;
  if (!id) {
    id = domId;
    if (!id) {
      throw new ServerJSXComponentError('Not found targetElId: not passed and not found in root component. You should pass targetElId or set id for root component');
    }
  }

  const js = format.js(listHeadJs.concat(listJs), escapeMode);
  const css = format.style(listStyle, escapeMode);
  const minify = new Minify(options.minify ?? false);

  return { id: id+'', html: minify.html(html), css: minify.style(css), js };
}


function convertJsInlineToString(context: ContextRender, escapeMode: boolean) {
  return function (input: Js) {
    if (input === null || input === undefined || typeof input === 'boolean') {
      return '';
    }
    if (typeof input !== 'object') {
      return String(input);
    }
    if (input instanceof Script) {
      return input;
    }
    const el = input._build?.(context) || input;
    const code = `${(el.children || []).map(item => item instanceof NoEscape ? item.data : item).join('')}`;
    // per-element `escape` is the local opt-in when the global escape option is off;
    // with escape on, formatJs neutralizes the whole joined <script> block once (join-time catches split breakouts)
    if (escapeMode || !el.attributes?.escape) {
      return code;
    }
    return escapeInlineScriptRawText(code);
  };
}


function convertAttributesToString(inputAttributes: JSX.Attribute | undefined, escapeMode: boolean) {
  if (!inputAttributes) {
    return '';
  }
  const result: string[] = [];

  const ignoreFields: Set<string> = new Set();

  // merge on a copy: the vnode's attributes must stay untouched, it may be re-rendered
  if (inputAttributes[ID_IF_ELSEIF_ELSE] || inputAttributes[ID_SWITCH_CASE]) {
    inputAttributes = { ...inputAttributes };
  }
  if (inputAttributes[ID_IF_ELSEIF_ELSE]) {
    ignoreFields.add('_condition').add('_ifCb').add('_listElseIf').add('_elseCb');
    Object.assign(inputAttributes, inputAttributes[ID_IF_ELSEIF_ELSE].get());
  }
  if (inputAttributes[ID_SWITCH_CASE]) {
    ignoreFields.add('_val').add('_list').add('_defaultTask');
    Object.assign(inputAttributes, inputAttributes[ID_SWITCH_CASE].get());
  }

  const attributes: JSX.Attribute = {};
  Object.entries(inputAttributes).forEach(([name, value]) => {
    if (!ignoreFields.has(name)) {
      attributes[name] = value;
    }
  });

  Object.entries(escapeAttr(attributes, escapeMode)).forEach(([key, value]) => {
    if (!validAttrName.test(key)) {
      throw new ServerJSXComponentError(`Invalid attribute name: ${JSON.stringify(key)}`);
    }
    if (value instanceof CssClass) {
      result.push(`${key}="${value.getName()}"`);
    } else if (key === 'noEscape') {
      return;
    } else {
      value = value instanceof NoEscape ? value.data : value;
      if (value === null || value === undefined) {
        return;
      }
      // shortcut: omits false for enumerated attrs (draggable/spellcheck) where "false" is a keyword — add a whitelist when needed
      if (value === false && !key.startsWith('data-') && !key.startsWith('aria-')) {
        return;
      }
      result.push(`${key}="${value}"`);
    }
  });
  return result.length ? ' ' + result.join(' ') : '';
}

function escapeAttr(attr: NonNullable<JSX.Attribute>, escape: boolean) {
  return escape ? escapeAttributes(attr) as NonNullable<JSX.Attribute> : attr;
}




