import { EditorState, type Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createFieldHighlightExtension,
  createKeywordHighlightExtension,
} from '../../src/extensions/highlightExtensions';

const views: EditorView[] = [];

function mountEditor(doc: string, extensions: Extension) {
  const parent = document.createElement('div');
  document.body.append(parent);
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions,
    }),
  });
  views.push(view);
  return parent;
}

afterEach(() => {
  while (views.length > 0) {
    views.pop()?.destroy();
  }
  document.body.innerHTML = '';
});

describe('highlight extensions', () => {
  it('marks custom keywords with the SQL keyword class', () => {
    const parent = mountEditor('select revenue from orders', [
      createKeywordHighlightExtension({ keywords: ['revenue'] }),
    ]);

    expect(parent.querySelector('.cm-sql-custom-keyword')).not.toBeNull();
  });

  it('marks configured fields with the field background class', () => {
    const parent = mountEditor('select user_id from orders', [
      createFieldHighlightExtension({ fields: ['user_id'] }),
    ]);

    expect(parent.querySelector('.cm-sql-field-highlight')).not.toBeNull();
  });
});
