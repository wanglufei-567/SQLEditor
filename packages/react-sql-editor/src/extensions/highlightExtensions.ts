import { RangeSetBuilder, type Extension } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view';

type MatchExtensionOptions = {
  keywords?: string[];
  fields?: string[];
};

type TermMatch = {
  from: number;
  to: number;
};

export function createKeywordHighlightExtension(options: { keywords?: string[] }): Extension {
  return createTermHighlightExtension({
    terms: options.keywords ?? [],
    className: 'cm-sql-custom-keyword',
  });
}

export function createFieldHighlightExtension(options: { fields?: string[] }): Extension {
  return createTermHighlightExtension({
    terms: options.fields ?? [],
    className: 'cm-sql-field-highlight',
  });
}

export function createSqlHighlightExtensions(options: MatchExtensionOptions = {}): Extension[] {
  return [
    createKeywordHighlightExtension({ keywords: options.keywords }),
    createFieldHighlightExtension({ fields: options.fields }),
  ];
}

function createTermHighlightExtension(options: { terms: string[]; className: string }): Extension {
  const terms = normalizeTerms(options.terms);
  const mark = Decoration.mark({ class: options.className });

  if (terms.length === 0) {
    return [];
  }

  const pattern = new RegExp(`\\b(?:${terms.map(escapeRegExp).join('|')})\\b`, 'gi');

  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = buildDecorations(view, pattern, mark);
      }

      update(update: ViewUpdate): void {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = buildDecorations(update.view, pattern, mark);
        }
      }
    },
    {
      decorations: (plugin) => plugin.decorations,
    },
  );
}

function buildDecorations(view: EditorView, pattern: RegExp, mark: Decoration): DecorationSet {
  const matches: TermMatch[] = [];

  for (const { from, to } of view.visibleRanges) {
    const text = view.state.doc.sliceString(from, to);
    pattern.lastIndex = 0;

    for (const match of text.matchAll(pattern)) {
      const start = from + (match.index ?? 0);
      matches.push({
        from: start,
        to: start + match[0].length,
      });
    }
  }

  matches.sort((left, right) => left.from - right.from || left.to - right.to);

  const builder = new RangeSetBuilder<Decoration>();
  for (const match of matches) {
    builder.add(match.from, match.to, mark);
  }

  return builder.finish();
}

function normalizeTerms(terms: string[]): string[] {
  return [...new Set(terms.map((term) => term.trim()).filter(Boolean))];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
