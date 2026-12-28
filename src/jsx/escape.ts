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


// HTML <script> is raw text: entities are never decoded there, so escaping code with html entities breaks it.
// Neutralize the tag recognition instead — `<script`/`</script` in any case. Replacing only the `s` keeps valid
// code valid (`0</b/` comparison+regex, regex `/<\/s/`, strings), unlike replacing `<` or `/`.
const regExpForScriptTag = /(<\/|<)(s)(cript)/gi;

export function escapeInlineScriptRawText(code: string): string {
  return code.replace(regExpForScriptTag, (_match, open: string, s: string) =>
    open + (s === 's' ? '\\u0073' : '\\u0053') + 'cript');
}

const regExpForJsValue = /[<>&\u2028\u2029]/g;

/**
 * Serialize a JSON-compatible value as a complete JavaScript expression (including quotes)
 * safe to paste into code: quote/`</script>`-breakout impossible, U+2028/29 escaped.
 * Usage: `init(${serializeJsValue(data)})` — do not add quotes around it.
 * Throws on cyclic or non-JSON values (JSON.stringify contract).
 */
export function serializeJsValue(value: unknown): string {
  return (JSON.stringify(value) as string).replace(regExpForJsValue, (c: string) =>
    '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

export function noEscape(input: string | JSX.Element) {
  return new NoEscape(input);
}

export class NoEscape {
  constructor(public readonly data: string | JSX.Element) {}
}