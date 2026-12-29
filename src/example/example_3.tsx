
import { getJsxFactory, render, JSX, IgnisHtmlPage } from '../index';

const h = getJsxFactory();

// Manual-check page: every value below contains a double quote.
// Expected with escape: true — `"` in <title>/<meta> becomes &quot; (parsers decode it back to "),
// never rewritten to a single quote.
class HtmlPage extends IgnisHtmlPage<any> {
  title() {
    return 'He said "hi" & <em>emph</em> \'single\' quotes';
  }

  description() {
    return 'A description with "double quotes", ampersand & and <tags>.';
  }

  keywords() {
    return '"quoted", jsx, escaping';
  }

  render(_props: any, children: any[]) {
    return (
      <main>
        <h1>escape: true — double quotes must survive as &quot;</h1>
        <p title={'He said "hi"'}>Inspect this paragraph: title attribute should read He said "hi"</p>
        <p>View source: &lt;title&gt; must contain &quot;hi&quot;, not 'hi'.</p>
        {children}
      </main>
    );
  }
}

const page: JSX.ElementPage = (
  <HtmlPage>
    <footer>Open DevTools → Elements → head: title/meta values are decoded back to "</footer>
  </HtmlPage>
);

const html = render.toHtmlPage(page, { escape: true });
console.log(html);
