import React from 'react';

interface StructuredMarkdownProps {
  content: string;
  className?: string;
}

export const StructuredMarkdown: React.FC<StructuredMarkdownProps> = ({ content, className = '' }) => {
  if (!content) return null;

  // Split into paragraphs / blocks
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let currentList: { type: 'ul' | 'ol'; items: string[] } | null = null;
  let codeBlock: { lang: string; lines: string[] } | null = null;

  const flushList = () => {
    if (!currentList) return;
    if (currentList.type === 'ul') {
      elements.push(
        <ul key={`ul-${elements.length}`} className="my-2 space-y-1.5 pl-2 list-none">
          {currentList.items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2 text-stone-800 leading-relaxed">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ul>
      );
    } else {
      elements.push(
        <ol key={`ol-${elements.length}`} className="my-2 space-y-1.5 pl-2 list-none counter-reset">
          {currentList.items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-stone-800 leading-relaxed">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ol>
      );
    }
    currentList = null;
  };

  const flushCodeBlock = () => {
    if (!codeBlock) return;
    elements.push(
      <div key={`code-${elements.length}`} className="my-3 rounded-xl bg-stone-900 text-emerald-300 p-3.5 text-xs font-mono overflow-x-auto shadow-inner border border-stone-800">
        <pre>{codeBlock.lines.join('\n')}</pre>
      </div>
    );
    codeBlock = null;
  };

  const renderInline = (text: string): React.ReactNode => {
    // Parse bold, italics, inline code, and parenthetical English highlights
    const parts: React.ReactNode[] = [];
    let remaining = text;
    let keyIdx = 0;

    // Regex for inline styles: **bold**, `code`, *italic*
    const inlineRegex = /(\*\*.*?\*\*|`.*?`|\*.*?\*)/g;
    const splitParts = remaining.split(inlineRegex);

    for (const part of splitParts) {
      if (!part) continue;

      if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
        parts.push(
          <strong key={keyIdx++} className="font-bold text-stone-900 bg-emerald-50/60 px-1 py-0.5 rounded text-inherit">
            {part.slice(2, -2)}
          </strong>
        );
      } else if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
        parts.push(
          <code key={keyIdx++} className="px-1.5 py-0.5 rounded bg-stone-100 text-emerald-800 font-mono text-xs border border-stone-200">
            {part.slice(1, -1)}
          </code>
        );
      } else if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
        parts.push(
          <em key={keyIdx++} className="italic text-stone-700">
            {part.slice(1, -1)}
          </em>
        );
      } else {
        parts.push(<span key={keyIdx++}>{part}</span>);
      }
    }

    return parts;
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // Check code blocks
    if (trimmed.startsWith('```')) {
      if (codeBlock) {
        flushCodeBlock();
      } else {
        flushList();
        codeBlock = { lang: trimmed.slice(3).trim(), lines: [] };
      }
      continue;
    }

    if (codeBlock) {
      codeBlock.lines.push(rawLine);
      continue;
    }

    // Check lists
    const ulMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    const olMatch = trimmed.match(/^(\d+)[.)]\s+(.+)$/);

    if (ulMatch) {
      if (currentList && currentList.type !== 'ul') flushList();
      if (!currentList) currentList = { type: 'ul', items: [] };
      currentList.items.push(ulMatch[1]);
      continue;
    } else if (olMatch) {
      if (currentList && currentList.type !== 'ol') flushList();
      if (!currentList) currentList = { type: 'ol', items: [] };
      currentList.items.push(olMatch[2]);
      continue;
    } else {
      flushList();
    }

    // Empty lines
    if (!trimmed) {
      continue;
    }

    // Headers
    if (trimmed.startsWith('#### ')) {
      elements.push(
        <h4 key={`h4-${elements.length}`} className="text-sm font-bold text-stone-900 mt-3 mb-1 uppercase tracking-wider text-emerald-900">
          {renderInline(trimmed.slice(5))}
        </h4>
      );
      continue;
    }
    if (trimmed.startsWith('### ')) {
      elements.push(
        <div key={`h3-${elements.length}`} className="mt-4 mb-2 pb-1 border-b border-stone-200/70">
          <h3 className="text-base font-bold text-emerald-950 flex items-center gap-1.5">
            {renderInline(trimmed.slice(4))}
          </h3>
        </div>
      );
      continue;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(
        <div key={`h2-${elements.length}`} className="mt-5 mb-2.5 pb-1.5 border-b-2 border-emerald-600/30">
          <h2 className="text-lg font-bold text-emerald-900 tracking-tight">
            {renderInline(trimmed.slice(3))}
          </h2>
        </div>
      );
      continue;
    }
    if (trimmed.startsWith('# ')) {
      elements.push(
        <div key={`h1-${elements.length}`} className="mt-4 mb-3 pb-2 border-b-2 border-emerald-700">
          <h1 className="text-xl font-extrabold text-stone-900">
            {renderInline(trimmed.slice(2))}
          </h1>
        </div>
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      elements.push(
        <blockquote key={`quote-${elements.length}`} className="my-2.5 pl-3.5 border-l-3 border-emerald-500 bg-emerald-50/50 py-1.5 pr-2 rounded-r-lg italic text-stone-700 text-sm">
          {renderInline(trimmed.slice(2))}
        </blockquote>
      );
      continue;
    }

    // Horizontal divider
    if (trimmed === '---' || trimmed === '***') {
      elements.push(
        <hr key={`hr-${elements.length}`} className="my-4 border-stone-200" />
      );
      continue;
    }

    // Normal paragraph
    elements.push(
      <p key={`p-${elements.length}`} className="my-1.5 leading-relaxed text-stone-800 text-sm sm:text-base">
        {renderInline(trimmed)}
      </p>
    );
  }

  flushList();
  flushCodeBlock();

  return <div className={`structured-markdown space-y-1 ${className}`}>{elements}</div>;
};
