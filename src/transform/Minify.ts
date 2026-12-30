
export default class Minify {
  constructor(private _is_minify: boolean) {}

  style(css: string) {
    if (this._is_minify) {
      return css.replace(/\/\*[\s\S]*?\*\//g, '') // коментарии вида /**/
        .replace(/\s+/g, ' ')
        .replace(/\s+{\s+/g, '{')
        .replace(/\s+}\s+/g, '}')
        .replace(/;\s+/g, ';')
        .replace(/:\s+/g, ':')
        .replace(/{\s+/g, '{')
        .replace(/\s+}/g, '}')
        .replace(/\s+\./g, '.')
        .trim();
    } else {
      return css;
    }
  }

  html(html: string) {
    if (!this._is_minify) {
      return html;
    }
    const rawBlocks: string[] = [];
    const stashed = html.replace(
      /<(pre|textarea|script|style)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>/gi,
      block => `<\u0000${rawBlocks.push(block) - 1}\u0000>`,
    );
    return stashed.replace(/\s+/g, ' ') // нельзя слитно ибо аттрибуты тэгов должны иметь пробелы
      .replace(/>\s+</g, '><')
      .replace(/>\s+/g, '>')
      .replace(/\s+</g, '<')
      .trim()
      .replace(/<\u0000(\d+)\u0000>/g, (_, index) => rawBlocks[Number(index)]);
  }
};

