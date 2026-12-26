import Link from '../element/Link';
import Script from '../element/Script';
import CssClass from '../element/CssClass';
import { escapeMeta, escapeJsCode } from '../jsx/escape';

export default {
  title(title: string, escapeMode = true) {
    title = title.trim().replace(/\s+/g, ' ');
    return '<title>' + (escapeMode ? escapeMeta(title) : title) + '</title>';
  },
  description(description: string, escapeMode = true) {
    description = description.trim().replace(/\s+/g, ' ');
    return '<meta name="description" content="' + (escapeMode ? escapeMeta(description) : description) + '">';
  },
  keywords(keywords: string, escapeMode = true) {
    keywords = keywords.trim().replace(/\s+/g, ' ');
    return '<meta name="keywords" content="' + (escapeMode ? escapeMeta(keywords) : keywords) + '">';
  },
  style: formatStyle,
  js: formatJs
};


function formatStyle(list: Array<CssClass | Link | string>, escapeMode = true) {
  let res = '';
  const tag = new StateTag('<style>', '</style>');
  list.forEach(el => {
    if (el instanceof CssClass) {
      res += tag.open();
      res += el.getBody();
    } else if (el instanceof Link) {
      res += tag.close();
      res += el.toString(escapeMode);
    } else {
      res += tag.open();
      res += el;
    }
  });

  res += tag.close();

  return res;
}


function formatJs(list: Array<Script | string>, escapeMode = true) {
  let res = '';
  let buf = '';
  let pending = false;
  // escape the concatenated buffer, not each entry: '</scr' + 'pt>' split across two entries would slip past per-entry escaping
  const flush = () => {
    if (pending) {
      res += '<script>' + (escapeMode ? escapeJsCode(buf) : buf) + '</script>';
      buf = '';
      pending = false;
    }
  };
  list.forEach(el => {
    if (el instanceof Script) {
      flush();
      res += el.toString(escapeMode);
    } else if (typeof el === 'string' && el.trim().startsWith('<script>')) {
      flush();
      res += el;
    } else {
      buf += el;
      pending = true;
    }
  });
  flush();

  return res;
}



class StateTag {
  private _isOpenTag: boolean;
  constructor(private readonly openTag: string, private readonly closeTag: string) {
    this._isOpenTag = false;
  }

  open() {
    let str = '';
    if (!this._isOpenTag) {
      this._isOpenTag = true;

      str += this.openTag;
    }
    return str;
  }

  close() {
    let str = '';
    if (this._isOpenTag) {
      this._isOpenTag = false;

      str += this.closeTag;
    }
    return str;
  }
}

