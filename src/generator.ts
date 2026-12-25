
import GenCssIdentifier from '@ignis-web/gen-css-identifier';

const options = { notStartsWith: '0123456789' };
// shortcut: names come from a process-global counter — the same tree renders different names on every call and in every process, so output is not cacheable; upgrade to content-hashed class names when stable output is needed
const genClassName = new GenCssIdentifier('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', options).except(['ga']);
const genId = new GenCssIdentifier('ZYXWVUTSRQPONMLKJIHGFEDCBAzyxwvutsrqponmlkjihgfedcba0123456789', options).except(['ga']);

export interface IGenCssIdentifier { next(): string };

export default {
  forClass(): IGenCssIdentifier {
    return genClassName;
  },
  forId(): IGenCssIdentifier {
    return genId;
  }
};