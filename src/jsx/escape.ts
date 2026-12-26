import { JSX, ArrayElement } from '../jsx.type';
import { ServerJSXComponentError } from '../errors';
import CssClass from '../element/CssClass';

// shared by escape() and escapeMeta() — defined once so the two tables can't drift
const sharedEscapes: { [name: string]: string } = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
};

const replacementText: { [name: string]: string } = {
  ...sharedEscapes,
  '"': '&quot;',
  '\'': '&#39;',
};
// type ArrayElement<T extends readonly unknown[]> = T extends Array<infer Element> ? Element : never;


const stringForRegexp = Object.keys(replacementText).join('|');
const regExpForEscape = new RegExp(`(${stringForRegexp})`, 'g');

export function escape(child: ArrayElement<JSX.Children>): ArrayElement<JSX.Children> {
  // console.log({ inputTarget: child });
  if (!child) {
    return child;
  }

  if (child instanceof NoEscape) {
    return child;
  }

  if (typeof child !== 'string') {
    return child;
  }
  // let result = child;

  return child.replace(regExpForEscape, function ($1) {
    const output = replacementText[$1];
    if (!output) {
      throw new ServerJSXComponentError(`[turbo-html]: Not found symbol for element ${$1}, input string ${child}`);
    }
    return output;
  });

  // Object.entries(replacementText).forEach(([ symbol, replace ]) => {
  //   result = result.replace(new RegExp(symbol, 'g'), replace);
  // });

  // return result;
}

export function escapeAttributes(attributes: JSX.Attribute): JSX.Attribute {
  if (!attributes) {
    return attributes;
  }

  const attr: JSX.Attribute = {};
  Object.entries(attributes).forEach(([name, value]) => {
    if (value instanceof NoEscape) {
      attr[name] = value.data;
    } else if (value === null || value === undefined || typeof value === 'boolean' || typeof value === 'number' || typeof value === 'bigint') {
      attr[name] = value;
    } else if (value instanceof CssClass) {
      attr[name] = escape(value.getName());
    } else {
      // shortcut: stringify before escaping so a hostile toString() cannot break out of the attribute — stringify anything exotic (array, Date) the way the serializer would
      attr[name] = escape(String(value));
    }
  });
  return attr;
}

// title/meta values: `"` becomes `'` on purpose — the displayed description reads "He said 'hi'" instead of showing HTML quote entities (also keeps `content="..."` unbroken)
const replacementMeta: { [name: string]: string } = {
  ...sharedEscapes,
  '"': '\'',
};

const regExpForEscapeMeta = new RegExp(`(${Object.keys(replacementMeta).join('|')})`, 'g');

export function escapeMeta(value: string): string {
  return value.replace(regExpForEscapeMeta, $1 => replacementMeta[$1]);
}

// js string-literal context (this.escape): html entities are wrong here — <script> is raw text
// and never decodes them, so escape to js escapes instead; a quoted value cannot break out of
// its string and cannot close the <script> element
const replacementJsString: { [name: string]: string } = {
  '\\': '\\\\',
  '\'': '\\\'',
  '"': '\\"',
  '`': '\\`',
  '$': '\\$',
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\n': '\\n',
  '\r': '\\r',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
};

// double the backslash key so it escapes itself inside the character class
const jsStringChars = Object.keys(replacementJsString).join('').replace('\\', '\\\\');
const regExpForEscapeJsString = new RegExp(`[${jsStringChars}]`, 'g');

export function escapeJsString(value: string): string {
  return value.replace(regExpForEscapeJsString, $1 => replacementJsString[$1]);
}

// whole js code blocks: only neutralize </script> breakout, never touch quotes — code must stay valid js.
// \u003c (not <\/) so regex literals like split(/</) keep their meaning; regex/strings/comments all accept it.
// shortcut: a< /b/ typed as a</b/ without spaces breaks, and <!-- tokenizer states are unhandled — escape those too if ever hit
export function escapeJsCode(code: string): string {
  return code.replace(/<\//g, '\\u003c/');
}


export function noEscape(input: string | JSX.Element) {
  return new NoEscape(input);
}

export class NoEscape {
  constructor(public readonly data: string | JSX.Element) {}
}