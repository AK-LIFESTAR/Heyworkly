import { describe, it, expect } from 'vitest';
import { DOMDistiller, type RawElement } from '../dom-distiller.js';

describe('DOMDistiller', () => {
  const distiller = new DOMDistiller();

  const sampleElements: RawElement[] = [
    { tag: 'a', text: 'Sign In', attributes: { href: '/login' }, rect: { x: 10, y: 10, width: 80, height: 30 } },
    { tag: 'button', text: 'Submit', attributes: { type: 'submit' }, rect: { x: 100, y: 200, width: 120, height: 40 } },
    { tag: 'input', text: '', attributes: { type: 'email', placeholder: 'Email address', name: 'email' }, rect: { x: 10, y: 100, width: 300, height: 40 } },
    { tag: 'div', text: '', attributes: { class: 'spacer' }, rect: { x: 0, y: 0, width: 100, height: 10 } },
    { tag: 'p', text: 'Welcome to our platform', attributes: {}, rect: { x: 10, y: 50, width: 400, height: 20 } },
    { tag: 'select', text: '', attributes: { name: 'country' }, rect: { x: 10, y: 150, width: 200, height: 40 } },
    { tag: 'textarea', text: '', attributes: { placeholder: 'Your message' }, rect: { x: 10, y: 250, width: 400, height: 100 } },
  ];

  it('should distill raw DOM to labeled elements', () => {
    const elements = distiller.distill(sampleElements);
    expect(elements.length).toBeGreaterThan(0);
    expect(elements.length).toBeLessThan(sampleElements.length);
    expect(elements.every((e) => e.id > 0)).toBe(true);
  });

  it('should mark interactive elements correctly', () => {
    const elements = distiller.distill(sampleElements);
    const interactive = elements.filter((e) => e.interactive);
    expect(interactive.length).toBeGreaterThanOrEqual(5);
    expect(interactive.some((e) => e.tag === 'a')).toBe(true);
    expect(interactive.some((e) => e.tag === 'button')).toBe(true);
    expect(interactive.some((e) => e.tag === 'input')).toBe(true);
  });

  it('should filter out non-useful elements', () => {
    const elements = distiller.distill(sampleElements);
    const spacer = elements.find((e) => e.tag === 'div' && !e.interactive);
    expect(spacer).toBeUndefined();
  });

  it('should generate LLM-friendly prompt format', () => {
    const elements = distiller.distill(sampleElements);
    const prompt = distiller.toPromptFormat(elements);
    expect(prompt).toContain('[1]');
    expect(prompt).toContain('<a');
    expect(prompt).toContain('Sign In');
    expect(prompt).toContain('<button');
    expect(prompt).toContain('<input');
  });

  it('should truncate long text', () => {
    const longEl: RawElement[] = [
      { tag: 'p', text: 'A'.repeat(200), attributes: {}, rect: { x: 0, y: 0, width: 100, height: 20 } },
    ];
    const elements = distiller.distill(longEl);
    expect(elements[0].text.length).toBeLessThanOrEqual(103);
  });

  it('should keep useful attributes only', () => {
    const elements = distiller.distill(sampleElements);
    const link = elements.find((e) => e.tag === 'a');
    expect(link?.attributes.href).toBe('/login');
    const input = elements.find((e) => e.tag === 'input');
    expect(input?.attributes.placeholder).toBe('Email address');
  });
});
