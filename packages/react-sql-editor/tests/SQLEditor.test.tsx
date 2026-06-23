import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SQLEditor } from '../src/SQLEditor';

describe('SQLEditor', () => {
  it('renders the editor, toolbar, and status bar by default', () => {
    render(<SQLEditor defaultValue="select * from users" />);

    expect(screen.getByRole('combobox', { name: /sql dialect/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /format sql/i })).toBeInTheDocument();
    expect(screen.getAllByText(/ready/i).length).toBeGreaterThan(0);
    expect(document.querySelector('.cm-editor')).not.toBeNull();
  });

  it('can hide the toolbar', () => {
    render(<SQLEditor defaultValue="select * from users" toolbar={false} />);

    expect(screen.queryByRole('button', { name: /format sql/i })).not.toBeInTheDocument();
    expect(document.querySelector('.cm-editor')).not.toBeNull();
  });

  it('renders a format icon and custom toolbar actions', () => {
    render(
      <SQLEditor
        defaultValue="select 1"
        formatIcon={<span data-testid="format-icon" />}
        toolbarActions={<button type="button">Copy SQL</button>}
      />,
    );

    expect(screen.getByTestId('format-icon')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy SQL' })).toBeInTheDocument();
  });

  it('syncs external value changes into CodeMirror', async () => {
    const { rerender } = render(<SQLEditor value="select 1" onChange={() => undefined} />);

    rerender(<SQLEditor value="select 2" onChange={() => undefined} />);

    await waitFor(() => {
      expect(document.querySelector('.cm-content')?.textContent).toContain('select 2');
    });
  });

  it('formats the current document from the toolbar', async () => {
    render(<SQLEditor defaultValue="select id from users where id = 1" dialect="mysql" />);

    fireEvent.click(screen.getByRole('button', { name: /format sql/i }));

    await waitFor(() => {
      expect(document.querySelector('.cm-content')?.textContent).toContain('SELECT');
    });
  });

  it('notifies when the dialect changes', () => {
    const onDialectChange = vi.fn();
    render(<SQLEditor defaultValue="select 1" onDialectChange={onDialectChange} />);

    fireEvent.change(screen.getByRole('combobox', { name: /sql dialect/i }), {
      target: { value: 'postgresql' },
    });

    expect(onDialectChange).toHaveBeenCalledWith('postgresql');
  });

  it('shows an error status for invalid SQL syntax', async () => {
    render(<SQLEditor defaultValue="select id from" dialect="mysql" />);

    await waitFor(() => {
      expect(screen.getAllByText('1 error').length).toBeGreaterThan(0);
    }, { timeout: 5000 });
  });

  it('shows multiple default diagnostics for multiple misspelled SQL keywords', async () => {
    render(
      <SQLEditor
        defaultValue={[
          'selecst id,',
          'name,',
          'revenue',
          'FROM',
          '  users whaere status = "active"',
          'ORDER BY',
          '  revenue DESC;',
        ].join('\n')}
        dialect="mysql"
      />,
    );

    await waitFor(() => {
      expect(screen.getAllByText('2 errors').length).toBeGreaterThan(0);
    }, { timeout: 5000 });
  });

  it('updates the error status when a controlled value becomes invalid', async () => {
    const { rerender } = render(
      <SQLEditor value="select id from users where status = 1" onChange={() => undefined} dialect="mysql" />,
    );

    rerender(
      <SQLEditor
        value="select id from"
        onChange={() => undefined}
        dialect="mysql"
      />,
    );

    await waitFor(() => {
      expect(screen.getAllByText('1 error').length).toBeGreaterThan(0);
    }, { timeout: 5000 });
  });

  it('shows a lint disabled status when diagnostics are disabled', () => {
    render(<SQLEditor defaultValue="select id from" lint={false} />);

    expect(screen.getAllByText('Lint disabled').length).toBeGreaterThan(0);
    expect(screen.queryByText('1 error')).not.toBeInTheDocument();
  });

  it('uses custom labels for toolbar and status messages', async () => {
    render(
      <SQLEditor
        defaultValue="select id from users where id = 1"
        dialect="mysql"
        labels={{
          dialect: '方言',
          format: '格式化',
          formatAriaLabel: '格式化 SQL',
          ready: '无错误',
          lintDisabled: '语法检查已关闭',
          formatted: '已格式化',
          formatUnchanged: '格式未变化',
          lines: (count) => `${count} 行`,
          errorCount: (count) => `${count} 个错误`,
        }}
      />,
    );

    expect(screen.getByText('方言')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '格式化 SQL' })).toBeInTheDocument();
    expect(screen.getAllByText('无错误').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: '格式化 SQL' }));

    await waitFor(() => {
      expect(screen.getByText('已格式化')).toBeInTheDocument();
    });
  });
});
