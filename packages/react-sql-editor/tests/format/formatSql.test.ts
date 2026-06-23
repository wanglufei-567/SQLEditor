import { describe, expect, it } from 'vitest';
import { formatSql } from '../../src/format/formatSql';
import { DIALECT_TEST_CASES } from '../dialectTestCases';

describe('formatSql', () => {
  it('formats SQL with the configured dialect and keyword case', () => {
    const result = formatSql('select id, name from users where id = 1', {
      dialect: 'mysql',
      keywordCase: 'upper',
      tabWidth: 2,
    });

    expect(result).toContain('SELECT');
    expect(result).toMatch(/FROM\s+users/);
    expect(result).toMatch(/WHERE\s+id = 1/);
  });

  it('keeps the original SQL when formatting fails', () => {
    const sql = 'select * from users';

    const result = formatSql(sql, {
      dialect: 'mysql',
      // sql-formatter accepts only positive tab widths.
      tabWidth: 0,
    });

    expect(result).toBe(sql);
  });

  it.each(DIALECT_TEST_CASES)(
    'formats $dialect SQL with its configured formatter language',
    ({ dialect, formatSql: sql }) => {
      const result = formatSql(sql, {
        dialect,
        keywordCase: 'upper',
        tabWidth: 2,
      });

      expect(result).toContain('SELECT');
      expect(result).toContain('FROM');
    },
  );
});
