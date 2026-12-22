import { Fragment } from 'react';
import { MODEL_LINKS } from '../content';

const BY_LENGTH = [...MODEL_LINKS].sort((a, b) => b.label.length - a.label.length);
const BY_LABEL = new Map(MODEL_LINKS.map((link) => [link.label, link]));

function escape(label: string) {
  return label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Longest labels first so "OpenAI-compatible" is one link, not "OpenAI" plus a tail.
// Whole-word boundaries keep a future "OllamaX"-style name from being spliced.
const PATTERN = new RegExp(`((?<![A-Za-z0-9])(?:${BY_LENGTH.map((link) => escape(link.label)).join('|')})(?![A-Za-z0-9]))`, 'g');

/**
 * Renders a sentence with every known model or provider name turned into a real
 * external link. The visible words stay exactly as written in `content.ts`.
 */
export function LinkedText({ text }: { text: string }) {
  const parts = text.split(PATTERN);
  return (
    <>
      {parts.map((part, index) => {
        const link = BY_LABEL.get(part);
        if (!link) return <Fragment key={index}>{part}</Fragment>;
        return (
          <a
            key={index}
            className="text-link"
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {part}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        );
      })}
    </>
  );
}
