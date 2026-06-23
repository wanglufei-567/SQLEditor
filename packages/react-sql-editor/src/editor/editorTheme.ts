import { oneDark } from '@codemirror/theme-one-dark';
import { type Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import type { SqlEditorTheme } from '../types';

export function createEditorHeightTheme(height?: string | number): Extension {
  const resolvedHeight = typeof height === 'number' ? `${height}px` : height;

  return EditorView.theme({
    '&': {
      height: resolvedHeight ?? '360px',
      minHeight: '220px',
    },
    '.cm-scroller': {
      overflow: 'auto',
    },
  });
}

export function createEditorTheme(theme: SqlEditorTheme): Extension {
  if (theme === 'dark') {
    return [
      oneDark,
      EditorView.theme(
        {
          '&': {
            backgroundColor: '#111827',
          },
        },
        { dark: true },
      ),
    ];
  }

  return EditorView.theme(
    {
      '&': {
        backgroundColor: '#ffffff',
        color: '#111827',
      },
      '.cm-gutters': {
        backgroundColor: '#f8fafc',
        color: '#64748b',
        borderRight: '1px solid #e2e8f0',
      },
      '.cm-activeLine': {
        backgroundColor: '#f8fafc',
      },
      '.cm-activeLineGutter': {
        backgroundColor: '#eef2ff',
      },
    },
    { dark: false },
  );
}
