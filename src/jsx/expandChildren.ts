import { JSX } from '../jsx.type';
import tpl from '../tpl';

export default function expandChildren(children: JSX.Children): JSX.Children {
  let output: JSX.Children = [];
  children.forEach((el) => {
    if (el === null || el === undefined || typeof el === 'boolean') {
      return;
    } else if (el instanceof tpl.SwitchCase || el instanceof tpl.IfElseIfElse) {
      const result = el.get();
      if (result !== null && result !== undefined && typeof result !== 'boolean') {
        output.push(result);
      }
    } else if (el instanceof Array) {
      output = output.concat(expandChildren(el));
    } else {
      output.push(el);
    }
  });

  return output;
}


