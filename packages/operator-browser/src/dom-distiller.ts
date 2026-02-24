import type { DOMElement, DOMSnapshot } from './types.js';

const INTERACTIVE_TAGS = new Set([
  'a', 'button', 'input', 'select', 'textarea', 'details', 'summary',
  'label', 'option', 'fieldset', 'legend',
]);

const INTERACTIVE_ROLES = new Set([
  'button', 'link', 'textbox', 'checkbox', 'radio', 'combobox', 'listbox',
  'menuitem', 'tab', 'switch', 'searchbox', 'option', 'slider',
]);

export class DOMDistiller {
  distill(rawElements: RawElement[]): DOMElement[] {
    let idCounter = 0;
    const distilled: DOMElement[] = [];

    for (const el of rawElements) {
      const interactive = this.isInteractive(el);
      if (!interactive && !this.hasUsefulText(el)) continue;

      distilled.push({
        id: ++idCounter,
        tag: el.tag,
        role: el.role || undefined,
        text: this.truncate(el.text, 100),
        attributes: this.filterAttributes(el.attributes),
        rect: el.rect,
        interactive,
      });
    }

    return distilled;
  }

  toPromptFormat(elements: DOMElement[]): string {
    return elements
      .filter((el) => el.interactive)
      .map((el) => {
        const attrs = Object.entries(el.attributes)
          .map(([k, v]) => `${k}="${v}"`)
          .join(' ');
        return `[${el.id}] <${el.tag}${attrs ? ' ' + attrs : ''}> ${el.text}`;
      })
      .join('\n');
  }

  private isInteractive(el: RawElement): boolean {
    if (INTERACTIVE_TAGS.has(el.tag)) return true;
    if (el.role && INTERACTIVE_ROLES.has(el.role)) return true;
    if (el.attributes.onclick || el.attributes.tabindex) return true;
    if (el.attributes.contenteditable === 'true') return true;
    return false;
  }

  private hasUsefulText(el: RawElement): boolean {
    return el.text.trim().length > 0 && ['h1', 'h2', 'h3', 'h4', 'p', 'span', 'div', 'li', 'td', 'th'].includes(el.tag);
  }

  private filterAttributes(attrs: Record<string, string>): Record<string, string> {
    const keep = ['href', 'type', 'name', 'placeholder', 'value', 'aria-label', 'title', 'alt', 'id', 'class'];
    const result: Record<string, string> = {};
    for (const key of keep) {
      if (attrs[key]) result[key] = attrs[key];
    }
    return result;
  }

  private truncate(text: string, max: number): string {
    const clean = text.replace(/\s+/g, ' ').trim();
    return clean.length > max ? clean.slice(0, max) + '...' : clean;
  }
}

export interface RawElement {
  tag: string;
  role?: string;
  text: string;
  attributes: Record<string, string>;
  rect: { x: number; y: number; width: number; height: number };
}
