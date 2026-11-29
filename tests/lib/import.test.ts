import { describe, expect, it } from 'vitest';
import { textToTipTapDocument } from '@/lib/documents/import';

describe('textToTipTapDocument', () => {
  it('wraps plain text in a paragraph', () => {
    const doc = textToTipTapDocument('Hello world', false);
    expect(doc.type).toBe('doc');
    expect(doc.content).toHaveLength(1);
    expect(doc.content[0].type).toBe('paragraph');
    expect(doc.content[0].content![0].text).toBe('Hello world');
  });

  it('splits blank lines into paragraphs', () => {
    const doc = textToTipTapDocument('First\n\nSecond', false);
    expect(doc.content).toHaveLength(2);
    expect(doc.content[0].type).toBe('paragraph');
    expect(doc.content[1].type).toBe('paragraph');
  });
  it('converts markdown headings', () => {
    const doc = textToTipTapDocument('# Title\n\n## Subtitle\n\nBody', true);
    const headings = doc.content.filter((n: any) => n.type === 'heading');
    expect(headings).toHaveLength(2);
    expect(headings[0].attrs!.level).toBe(1);
    expect(headings[1].attrs!.level).toBe(2);
    const paragraphs = doc.content.filter((n: any) => n.type === 'paragraph');
    expect(paragraphs[0].content![0].text).toBe('Body');
  });

  it('returns a non-empty document for empty input', () => {
    const doc = textToTipTapDocument('', false);
    expect(doc.content).toHaveLength(1);
  });
});
