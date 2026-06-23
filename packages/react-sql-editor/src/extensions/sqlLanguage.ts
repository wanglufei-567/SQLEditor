import { sql } from '@codemirror/lang-sql';
import type { Extension } from '@codemirror/state';
import { getDialectConfig } from '../dialects/dialects';
import type { SqlDialect } from '../types';

export function createSqlLanguageExtension(dialect: SqlDialect): Extension {
  return sql({
    dialect: getDialectConfig(dialect).codemirrorDialect,
  });
}
