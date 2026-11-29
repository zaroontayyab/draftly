/**
 * Convert plain text into a minimal TipTap JSON document.
 * Blank lines become separate paragraphs. Leading heading markers (#, ##, ###)
 * are converted into heading nodes (.md import).
 */
type TipTapTextNode = { type: string; text: string };

interface TipTapBlock {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  content?: TipTapBlock[];
}

export function textToTipTapDocument(text: string, isMarkdown: boolean): { type: string; content: TipTapBlock[] } {
  const blocks: TipTapBlock[] = [];
  const lines = text.split(/\r?\n/);

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    if (isMarkdown) {
      const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
      if (headingMatch) {
        blocks.push({
          type: 'heading',
          attrs: { level: headingMatch[1].length },
          content: [{ type: 'text', text: headingMatch[2] }],
        });
        i++;
        continue;
      }
    }

    if (line.trim() === '') {
      i++;
      continue;
    }

    // Collect consecutive non-empty lines into a single paragraph.
    const paragraphLines: string[] = [];
    while (i < lines.length && lines[i].trim() !== '') {
      paragraphLines.push(lines[i]);
      i++;
    }
    blocks.push({
      type: 'paragraph',
      content: paragraphLines.map((t) => ({ type: 'text', text: t })),
    });
  }

  if (blocks.length === 0) {
    blocks.push({ type: 'paragraph', content: [{ type: 'text', text: '' }] });
  }

  return { type: 'doc', content: blocks };
}
