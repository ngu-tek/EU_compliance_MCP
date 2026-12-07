import { describe, it, expect } from 'vitest';
import { parseSections, suffixRepeatedNumbers } from '../../scripts/ai-act-guidance-common.js';

describe('parseSections', () => {
  it('accepts a trailing dot after a dotted number', () => {
    const sections = parseSections('1.10. Firms should determine the frequency of reviews.\nmore text');
    expect(sections.map((s) => s.sectionNumber)).toEqual(['1.10']);
  });

  it('skips table of contents lines', () => {
    const text = '1.1 NEXT STEPS ________________ 3\n1.1 Next steps\nThe guidelines apply from 2027.';
    const sections = parseSections(text);
    expect(sections).toHaveLength(1);
    expect(sections[0].content).not.toContain('____');
  });
});

describe('suffixRepeatedNumbers', () => {
  it('keeps every section and suffixes repeats', () => {
    const sec = (n: string) => ({ sectionNumber: n, title: n, content: n, parentSection: null });
    const result = suffixRepeatedNumbers([sec('1'), sec('2'), sec('1'), sec('1')]);
    expect(result.map((s) => s.sectionNumber)).toEqual(['1', '2', '1#2', '1#3']);
  });
});
