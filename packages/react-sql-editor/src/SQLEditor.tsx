import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { EditorState, Annotation, Compartment, type Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { lintGutter } from '@codemirror/lint';
import { SUPPORTED_DIALECTS, getDialectConfig } from './dialects/dialects';
import { createBaseExtensions } from './editor/baseExtensions';
import { createEditorHeightTheme, createEditorTheme } from './editor/editorTheme';
import { createFieldHighlightExtension, createKeywordHighlightExtension } from './extensions/highlightExtensions';
import { createSqlLanguageExtension } from './extensions/sqlLanguage';
import { formatSql } from './format/formatSql';
import { createSqlLinter } from './lint/createSqlLinter';
import { collectSqlDiagnostics } from './lint/sqlDiagnostics';
import type { LintSqlOptions } from './lint/sqlLintEngine';
import type { SqlDialect, SqlEditorTheme, SqlFormatOptions, SqlHighlightOptions } from './types';

export type SQLEditorProps = {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  dialect?: SqlDialect;
  onDialectChange?: (dialect: SqlDialect) => void;
  height?: string | number;
  theme?: SqlEditorTheme;
  toolbar?: boolean;
  formatOptions?: Omit<SqlFormatOptions, 'dialect'>;
  highlight?: SqlHighlightOptions;
  lint?: boolean;
  lintOptions?: LintSqlOptions;
  className?: string;
  ariaLabel?: string;
  formatIcon?: React.ReactNode;
  toolbarActions?: React.ReactNode;
  labels?: Partial<SQLEditorLabels>;
};

const syncAnnotation = Annotation.define<boolean>();

export type SQLEditorLabels = {
  dialect: string;
  format: string;
  formatAriaLabel: string;
  ready: string;
  lintDisabled: string;
  formatted: string;
  formatUnchanged: string;
  lines: (count: number) => string;
  errorCount: (count: number) => string;
};

const DEFAULT_LABELS: SQLEditorLabels = {
  dialect: 'Dialect',
  format: 'Format',
  formatAriaLabel: 'Format SQL',
  ready: 'Ready',
  lintDisabled: 'Lint disabled',
  formatted: 'Formatted',
  formatUnchanged: 'Format unchanged',
  lines: (count) => `${count} lines`,
  errorCount: (count) => `${count} error${count > 1 ? 's' : ''}`,
};

type EditorCompartments = {
  language: Compartment;
  theme: Compartment;
  height: Compartment;
  lint: Compartment;
  keywordHighlight: Compartment;
  fieldHighlight: Compartment;
};

export function SQLEditor({
  value,
  defaultValue = '',
  onChange,
  dialect,
  onDialectChange,
  height,
  theme = 'light',
  toolbar = true,
  formatOptions,
  highlight,
  lint = true,
  lintOptions,
  className,
  ariaLabel = 'SQL editor',
  formatIcon,
  toolbarActions,
  labels,
}: SQLEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const activeDialectRef = useRef<SqlDialect>(dialect ?? 'mysql');
  const lintRef = useRef(lint);
  const lintOptionsRef = useRef(lintOptions);
  const diagnosticRequestRef = useRef(0);
  const [internalDialect, setInternalDialect] = useState<SqlDialect>(dialect ?? 'mysql');
  const [lineCount, setLineCount] = useState(() => (value ?? defaultValue).split('\n').length);
  const [diagnosticCount, setDiagnosticCount] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const compartmentsRef = useRef<EditorCompartments>({
    language: new Compartment(),
    theme: new Compartment(),
    height: new Compartment(),
    lint: new Compartment(),
    keywordHighlight: new Compartment(),
    fieldHighlight: new Compartment(),
  });

  const activeDialect = dialect ?? internalDialect;
  const resolvedLabels = useMemo(() => ({ ...DEFAULT_LABELS, ...labels }), [labels]);
  const keywordKey = (highlight?.keywords ?? []).join('\u0000');
  const fieldKey = (highlight?.fields ?? []).join('\u0000');

  onChangeRef.current = onChange;
  activeDialectRef.current = activeDialect;
  lintRef.current = lint;
  lintOptionsRef.current = lintOptions;

  const getDocument = useCallback(() => viewRef.current?.state.doc.toString() ?? '', []);

  const updateDiagnosticCount = useCallback((source: string) => {
    const requestId = diagnosticRequestRef.current + 1;
    diagnosticRequestRef.current = requestId;

    if (!lintRef.current) {
      setDiagnosticCount(0);
      return;
    }

    void collectSqlDiagnostics(source, activeDialectRef.current, lintOptionsRef.current)
      .then((diagnostics) => {
        if (diagnosticRequestRef.current === requestId) {
          setDiagnosticCount(diagnostics.length);
        }
      });
  }, []);

  const lintExtensions = useMemo(
    () => createLintExtensions(activeDialect, lint, lintOptions),
    [activeDialect, lint, lintOptions],
  );

  useEffect(() => {
    if (!hostRef.current || viewRef.current) {
      return;
    }

    const compartments = compartmentsRef.current;
    const startDocument = value ?? defaultValue;
    updateDiagnosticCount(startDocument);

    const state = EditorState.create({
      doc: startDocument,
      extensions: [
        createBaseExtensions(),
        compartments.language.of(createSqlLanguageExtension(activeDialect)),
        compartments.theme.of(createEditorTheme(theme)),
        compartments.height.of(createEditorHeightTheme(height)),
        compartments.lint.of(lintExtensions),
        compartments.keywordHighlight.of(
          createKeywordHighlightExtension({ keywords: highlight?.keywords }),
        ),
        compartments.fieldHighlight.of(
          createFieldHighlightExtension({ fields: highlight?.fields }),
        ),
        EditorView.updateListener.of((update) => {
          if (!update.docChanged) {
            return;
          }

          const nextValue = update.state.doc.toString();
          setLineCount(update.state.doc.lines);
          updateDiagnosticCount(nextValue);

          const isSync = update.transactions.some((transaction) =>
            transaction.annotation(syncAnnotation),
          );

          if (!isSync) {
            onChangeRef.current?.(nextValue);
          }
        }),
        EditorView.contentAttributes.of({
          'aria-label': ariaLabel,
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: hostRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view || value === undefined) {
      return;
    }

    const currentValue = view.state.doc.toString();
    if (currentValue === value) {
      return;
    }

    view.dispatch({
      changes: { from: 0, to: currentValue.length, insert: value },
      annotations: syncAnnotation.of(true),
    });
    setLineCount(view.state.doc.lines);
    updateDiagnosticCount(value);
  }, [value, updateDiagnosticCount]);

  useLayoutEffect(() => {
    const view = viewRef.current;
    if (!view) {
      return;
    }

    const compartments = compartmentsRef.current;
    view.dispatch({
      effects: [
        compartments.language.reconfigure(createSqlLanguageExtension(activeDialect)),
        compartments.lint.reconfigure(createLintExtensions(activeDialect, lint, lintOptions)),
      ],
    });
    updateDiagnosticCount(getDocument());
  }, [activeDialect, lint, lintOptions, updateDiagnosticCount, getDocument]);

  useLayoutEffect(() => {
    const view = viewRef.current;
    if (!view) {
      return;
    }

    view.dispatch({
      effects: compartmentsRef.current.theme.reconfigure(createEditorTheme(theme)),
    });
  }, [theme]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) {
      return;
    }

    view.dispatch({
      effects: compartmentsRef.current.height.reconfigure(createEditorHeightTheme(height)),
    });
  }, [height]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) {
      return;
    }

    view.dispatch({
      effects: [
        compartmentsRef.current.keywordHighlight.reconfigure(
          createKeywordHighlightExtension({ keywords: highlight?.keywords }),
        ),
        compartmentsRef.current.fieldHighlight.reconfigure(
          createFieldHighlightExtension({ fields: highlight?.fields }),
        ),
      ],
    });
  }, [keywordKey, fieldKey, highlight?.keywords, highlight?.fields]);

  const replaceDocument = useCallback((nextValue: string) => {
    const view = viewRef.current;
    if (!view) {
      return;
    }

    const currentValue = view.state.doc.toString();
    if (currentValue === nextValue) {
      return;
    }

    view.dispatch({
      changes: { from: 0, to: currentValue.length, insert: nextValue },
    });
  }, []);

  const handleFormat = useCallback(() => {
    const currentValue = getDocument();
    const formatted = formatSql(currentValue, {
      dialect: activeDialect,
      keywordCase: formatOptions?.keywordCase,
      tabWidth: formatOptions?.tabWidth,
    });

    replaceDocument(formatted);
    setStatusMessage(formatted === currentValue ? resolvedLabels.formatUnchanged : resolvedLabels.formatted);
  }, [
    activeDialect,
    formatOptions?.keywordCase,
    formatOptions?.tabWidth,
    getDocument,
    replaceDocument,
    resolvedLabels.formatUnchanged,
    resolvedLabels.formatted,
  ]);

  const handleDialectChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      const nextDialect = event.target.value as SqlDialect;
      if (dialect === undefined) {
        setInternalDialect(nextDialect);
      }
      onDialectChange?.(nextDialect);
    },
    [dialect, onDialectChange],
  );

  const diagnosticStatus = !lint
    ? resolvedLabels.lintDisabled
    : diagnosticCount === 0
      ? resolvedLabels.ready
      : resolvedLabels.errorCount(diagnosticCount);
  const rootClassName = ['rse-root', `rse-root--${theme}`, className].filter(Boolean).join(' ');

  return (
    <div className={rootClassName}>
      {toolbar ? (
        <div className="rse-toolbar" data-testid="sql-editor-toolbar">
          <label className="rse-control">
            <span>{resolvedLabels.dialect}</span>
            <select
              aria-label="SQL dialect"
              value={activeDialect}
              onChange={handleDialectChange}
            >
              {SUPPORTED_DIALECTS.map((item) => (
                <option value={item} key={item}>
                  {getDialectConfig(item).label}
                </option>
              ))}
            </select>
          </label>
          <button
            className="rse-button"
            type="button"
            onClick={handleFormat}
            aria-label={resolvedLabels.formatAriaLabel}
          >
            {formatIcon ? (
              <span className="rse-button-icon" aria-hidden="true">
                {formatIcon}
              </span>
            ) : null}
            <span>{resolvedLabels.format}</span>
          </button>
          {toolbarActions ? <div className="rse-toolbar-actions">{toolbarActions}</div> : null}
          <span className="rse-toolbar-status" role="status">
            {statusMessage || diagnosticStatus}
          </span>
        </div>
      ) : null}
      <div className="rse-editor-shell">
        <div ref={hostRef} className="rse-editor-host" />
      </div>
      <div className="rse-statusbar">
        <span>{getDialectConfig(activeDialect).label}</span>
        <span>{resolvedLabels.lines(lineCount)}</span>
        <span>{diagnosticStatus}</span>
      </div>
    </div>
  );
}

function createLintExtensions(
  dialect: SqlDialect,
  enabled: boolean,
  options?: LintSqlOptions,
): Extension[] {
  if (!enabled) {
    return [];
  }

  return [lintGutter(), createSqlLinter({ dialect, ...options })];
}
