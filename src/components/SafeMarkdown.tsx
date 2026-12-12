import React from 'react';

interface SafeMarkdownProps {
  content: string;
  className?: string;
  activeSpeechText?: string | null;
}

function normalizeForMatch(value: string): string {
  return value
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function blockContainsActiveSpeech(rawBlock: string, activeSpeechText?: string | null): boolean {
  if (!activeSpeechText) return false;
  const needle = normalizeForMatch(activeSpeechText);
  if (needle.length < 8) return false;
  const hay = normalizeForMatch(rawBlock);
  return hay.includes(needle) || needle.includes(hay);
}

/**
 * Renders a safe inline subset of Markdown (**bold**, *italic*, `code`) purely as
 * React elements — never uses dangerouslySetInnerHTML.
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${partIdx++}`} className="font-semibold text-[#15131B]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${partIdx++}`}
          className="rounded bg-[#F3F1EC] px-1.5 py-0.5 font-mono text-[0.86em] text-[#15131B]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={`${keyPrefix}-i-${partIdx++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  return /^\|?[\s:-]+(\|[\s:-]+)+\|?$/.test(trimmed);
}

function parseTableCells(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map((cell) => cell.trim());
}

/**
 * Safe, zero-dependency Markdown renderer for CoinEdu lessons and articles.
 * Supports headings (#, ##, ###), unordered lists (- / *), ordered lists (1.),
 * Markdown tables, horizontal rules, and paragraphs with bold/italic/code inline styling.
 */
export const SafeMarkdown: React.FC<SafeMarkdownProps> = ({
  content,
  className = '',
  activeSpeechText = null,
}) => {
  const lines = (content || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];

  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${blockKey++}`} className="my-6 border-[#E6E3DC]" />);
      i++;
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = headingMatch[2].trim();
      const k = `h-${blockKey++}`;
      const spokenHighlight = blockContainsActiveSpeech(headingText, activeSpeechText)
        ? 'rounded-lg bg-[#F5F3FF] px-2.5 py-1 ring-1 ring-[#6D28D9]/30 transition-colors'
        : '';
      if (level === 1) {
        blocks.push(
          <h2
            key={k}
            className={`mt-7 mb-2.5 font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#15131B] ${spokenHighlight}`}
          >
            {renderInline(headingText, k)}
          </h2>
        );
      } else if (level === 2) {
        blocks.push(
          <h3
            key={k}
            className={`mt-6 mb-2 font-display text-lg font-semibold tracking-tight text-[#15131B] ${spokenHighlight}`}
          >
            {renderInline(headingText, k)}
          </h3>
        );
      } else {
        blocks.push(
          <h4
            key={k}
            className={`mt-4 mb-1.5 text-[15px] font-semibold text-[#15131B] ${spokenHighlight}`}
          >
            {renderInline(headingText, k)}
          </h4>
        );
      }
      i++;
      continue;
    }

    // Markdown table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableCells(lines[i]);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        rows.push(parseTableCells(lines[i]));
        i++;
      }
      const k = `tbl-${blockKey++}`;
      blocks.push(
        <div key={k} className="my-5 overflow-x-auto rounded-lg border border-[#E6E3DC]">
          <table className="min-w-full divide-y divide-[#E6E3DC] text-left text-[13px]">
            <thead className="bg-[#FAF9F6]">
              <tr>
                {headers.map((header, colIdx) => (
                  <th
                    key={`${k}-th-${colIdx}`}
                    className="px-4 py-2.5 font-semibold text-[#15131B]"
                  >
                    {renderInline(header, `${k}-th-${colIdx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EDE6] bg-white">
              {rows.map((row, rowIdx) => (
                <tr key={`${k}-tr-${rowIdx}`}>
                  {headers.map((_, colIdx) => (
                    <td
                      key={`${k}-td-${rowIdx}-${colIdx}`}
                      className="px-4 py-2.5 text-[#474454]"
                    >
                      {renderInline(row[colIdx] || '', `${k}-td-${rowIdx}-${colIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      const k = `ul-${blockKey++}`;
      blocks.push(
        <ul
          key={k}
          className="my-3 list-disc space-y-2 pl-5 text-[15.5px] leading-[1.75] text-[#2B2836]"
        >
          {items.map((item, idx) => {
            const hl = blockContainsActiveSpeech(item, activeSpeechText)
              ? 'rounded bg-[#F5F3FF] px-1.5 py-0.5 ring-1 ring-[#6D28D9]/30 transition-colors'
              : '';
            return (
              <li key={`${k}-li-${idx}`} className={hl}>
                {renderInline(item, `${k}-li-${idx}`)}
              </li>
            );
          })}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      const k = `ol-${blockKey++}`;
      blocks.push(
        <ol
          key={k}
          className="my-3 list-decimal space-y-2 pl-5 text-[15.5px] leading-[1.75] text-[#2B2836]"
        >
          {items.map((item, idx) => {
            const hl = blockContainsActiveSpeech(item, activeSpeechText)
              ? 'rounded bg-[#F5F3FF] px-1.5 py-0.5 ring-1 ring-[#6D28D9]/30 transition-colors'
              : '';
            return (
              <li key={`${k}-li-${idx}`} className={hl}>
                {renderInline(item, `${k}-li-${idx}`)}
              </li>
            );
          })}
        </ol>
      );
      continue;
    }

    // Paragraph (combine contiguous regular lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !(lines[i].includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    const paraJoined = paraLines.join(' ');
    const k = `p-${blockKey++}`;
    const hl = blockContainsActiveSpeech(paraJoined, activeSpeechText)
      ? 'rounded-lg bg-[#F5F3FF] px-2.5 py-1.5 ring-1 ring-[#6D28D9]/30 transition-colors'
      : '';
    blocks.push(
      <p key={k} className={`text-[15.5px] leading-[1.75] text-[#2B2836] ${hl}`}>
        {renderInline(paraJoined, k)}
      </p>
    );
  }

  return <div className={`space-y-4 ${className}`}>{blocks}</div>;
};
