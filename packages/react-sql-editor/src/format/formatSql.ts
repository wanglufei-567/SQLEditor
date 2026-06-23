import { format } from 'sql-formatter';
import { getDialectConfig } from '../dialects/dialects';
import type { SqlFormatOptions } from '../types';

export function formatSql(value: string, options: SqlFormatOptions): string {
  const tabWidth = options.tabWidth ?? 2;

  try {
    if (!Number.isInteger(tabWidth) || tabWidth <= 0) {
      throw new Error('tabWidth must be a positive integer');
    }

    return format(value, {
      language: getDialectConfig(options.dialect).formatterLanguage,
      keywordCase: options.keywordCase ?? 'upper',
      tabWidth,
    });
  } catch {
    return value;
  }
}
