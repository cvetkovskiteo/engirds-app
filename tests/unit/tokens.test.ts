import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cssTokens } from '@/lib/tokens';

function parseCssTokens(): Record<string, string> {
  const css = readFileSync('styles/tokens.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const out: Record<string, string> = {};
  for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) out[m[1]] = m[2].replace(/\s+/g, ' ').trim();
  return out;
}

describe('design tokens', () => {
  it('styles/tokens.css and lib/tokens.ts define the same tokens with the same values', () => {
    const css = parseCssTokens();
    expect(Object.keys(css).sort()).toEqual(Object.keys(cssTokens).sort());
    for (const [name, value] of Object.entries(cssTokens)) expect(css[name], name).toBe(value);
  });

  it('keeps the spec colours', () => {
    expect(cssTokens['--navy-900']).toBe('#050B1A');
    expect(cssTokens['--cyan-400']).toBe('#22D3EE');
    expect(cssTokens['--success']).toBe('#39FF88');
    expect(cssTokens['--warning']).toBe('#FF5A6E');
    expect(cssTokens['--glass-bg']).toBe('rgba(11, 30, 63, 0.45)');
  });
});
