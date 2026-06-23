import { describe, expect, it } from 'vitest';
import { collectSqlDiagnostics, lintSql } from '../../src/lint/sqlDiagnostics';
import { DIALECT_TEST_CASES } from '../dialectTestCases';

describe('collectSqlDiagnostics', () => {
  it('loads parser diagnostics asynchronously', async () => {
    const diagnosticsPromise = lintSql('select id from', 'mysql');

    expect(diagnosticsPromise).toBeInstanceOf(Promise);
    await diagnosticsPromise;
  });

  it('converts parser syntax errors into CodeMirror diagnostics', async () => {
    const diagnostics = await collectSqlDiagnostics('select id from', 'postgresql');

    expect(diagnostics.length).toBeGreaterThan(0);
    expect(diagnostics[0]).toMatchObject({
      dialect: 'postgresql',
      severity: 'error',
      source: 'dt-sql-parser/antlr4',
    });
    expect(diagnostics[0].message).toContain('SQL 语法错误');
    expect(diagnostics[0].from).toBeLessThan(diagnostics[0].to);
  });

  it('exposes ANTLR syntax diagnostics as structured lint issues', async () => {
    const issues = await lintSql('select id from', 'postgresql');

    expect(issues.length).toBeGreaterThan(0);
    expect(issues[0]).toMatchObject({
      dialect: 'postgresql',
      source: 'dt-sql-parser/antlr4',
      ruleId: 'syntax/antlr',
      severity: 'error',
    });
  });

  it.each(DIALECT_TEST_CASES)(
    'runs parser syntax diagnostics for $dialect SQL',
    async ({ dialect, invalidSql }) => {
      const issues = await lintSql(invalidSql, dialect);

      expect(issues.length).toBeGreaterThan(0);
      expect(issues.every((issue) => issue.dialect === dialect)).toBe(true);
      expect(issues.some((issue) => issue.ruleId === 'syntax/antlr')).toBe(true);
    },
  );

  it('can disable keyword spelling diagnostics', async () => {
    const issues = await lintSql('selehct id from users;', 'mysql', {
      keywordSpelling: false,
    });

    expect(issues.length).toBeGreaterThan(0);
    expect(issues.some((issue) => issue.ruleId === 'syntax/antlr')).toBe(true);
    expect(issues.some((issue) => issue.ruleId === 'keyword-spelling')).toBe(false);
  });

  it('reports multiple misspelled SQL keywords by default', async () => {
    const source = [
      'selecst id,',
      'name,',
      'revenue',
      'FROM',
      '  users whaere status = "active"',
      'ORDER BY',
      '  revenue DESC;',
    ].join('\n');

    const issues = await lintSql(source, 'mysql');
    const ranges = issues.map((issue) => source
      .split('\n')
      .slice(issue.startLine - 1, issue.endLine)
      .join('\n')
      .slice(issue.startColumn - 1, issue.endColumn - 1));

    expect(ranges).toContain('selecst');
    expect(ranges).toContain('whaere');
  });

  it('keeps the explicit keyword spelling option compatible', async () => {
    const issues = await lintSql('selehct id from users;', 'mysql', {
      keywordSpelling: true,
    });

    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dialect: 'mysql',
          source: 'react-sql-editor',
          ruleId: 'keyword-spelling',
          severity: 'error',
          startLine: 1,
          startColumn: 1,
          endColumn: 'selehct'.length + 1,
        }),
      ]),
    );
  });

  it('returns no diagnostics for valid MySQL syntax', async () => {
    const diagnostics = await collectSqlDiagnostics(
      'select id, name from users where status = "active" order by id desc',
      'mysql',
    );

    expect(diagnostics).toEqual([]);
  });

  it('returns no diagnostics for valid PostgreSQL syntax', async () => {
    const diagnostics = await collectSqlDiagnostics(
      "select u.id, u.name from users as u where u.status = 'active' order by u.id desc",
      'postgresql',
    );

    expect(diagnostics).toEqual([]);
  });

  it('allows a table alias before a valid clause keyword in MySQL', async () => {
    const diagnostics = await collectSqlDiagnostics('select u.id from users u where u.id = 1', 'mysql');

    expect(diagnostics).toEqual([]);
  });

  it('does not treat ordinary identifiers as misspelled keywords', async () => {
    const diagnostics = await collectSqlDiagnostics('select id from orders where status = "active"', 'mysql');

    expect(diagnostics).toEqual([]);
  });

  it('attributes a misspelled WHERE after FROM to the misspelled token', async () => {
    const source = [
      'SELECT',
      '  id,',
      '  name,',
      '  revenue',
      'FROM',
      '  users whaere status = "active"',
      'ORDER BY',
      '  revenue DESC;',
    ].join('\n');

    const diagnostics = await collectSqlDiagnostics(source, 'mysql', {
      keywordSpelling: true,
    });
    const misspelledKeyword = source.indexOf('whaere');

    expect(diagnostics.length).toBeGreaterThan(0);
    expect(diagnostics[0]).toMatchObject({
      from: misspelledKeyword,
      to: misspelledKeyword + 'whaere'.length,
      severity: 'error',
    });
    expect(diagnostics[0].message).toContain('whaere');
    expect(diagnostics[0].message).toContain('where');
  });

  it('reports a misspelled WHERE keyword through the parser', async () => {
    const diagnostics = await collectSqlDiagnostics(
      'select id, name from users whaere status = "active" order by id desc',
      'mysql',
      {
        keywordSpelling: true,
      },
    );

    expect(diagnostics.length).toBeGreaterThan(0);
    expect(diagnostics[0].message).toContain('whaere');
    expect(diagnostics[0].message).toContain('where');
    expect(diagnostics[0].from).toBeLessThan(diagnostics[0].to);
  });

  it('attributes a misspelled SELECT to the misspelled token', async () => {
    const source = 'selehct id from users;';
    const diagnostics = await collectSqlDiagnostics(source, 'mysql', {
      keywordSpelling: true,
    });

    expect(diagnostics.length).toBeGreaterThan(0);
    expect(diagnostics[0]).toMatchObject({
      from: 0,
      to: 'selehct'.length,
      severity: 'error',
    });
    expect(diagnostics[0].message).toContain('selehct');
    expect(diagnostics[0].message).toContain('select');
  });

  it('reports multiple misspelled SQL keywords in the same statement', async () => {
    const source = [
      'SELECTd',
      '  id,',
      '  name,',
      '  revenue',
      'FROM',
      '  users whaere status = "active"',
      'ORDER BY',
      '  revenue DESC;',
    ].join('\n');

    const diagnostics = await collectSqlDiagnostics(source, 'mysql', {
      keywordSpelling: true,
    });
    const ranges = diagnostics.map((diagnostic) => source.slice(diagnostic.from, diagnostic.to));

    expect(ranges).toContain('SELECTd');
    expect(ranges).toContain('whaere');
    expect(diagnostics.some((diagnostic) => diagnostic.message.includes('select'))).toBe(true);
    expect(diagnostics.some((diagnostic) => diagnostic.message.includes('where'))).toBe(true);
  });

  it('reports multiple parser errors for heavily invalid SQL', async () => {
    const diagnostics = await collectSqlDiagnostics(
      'selehct id, name from users;\nselect id from users whaere status = "active";\nselect id from users order by id desbc;',
      'mysql',
    );

    expect(diagnostics.length).toBeGreaterThanOrEqual(3);
    expect(diagnostics.every((diagnostic) => diagnostic.message.length > 0)).toBe(true);
    expect(diagnostics.every((diagnostic) => diagnostic.from < diagnostic.to)).toBe(true);
  });

  it('does not report keyword-like text inside string literals', async () => {
    const diagnostics = await collectSqlDiagnostics(
      'select id from users where note = "selehct whaere ordeyr desbc"',
      'mysql',
    );

    expect(diagnostics).toEqual([]);
  });
});
