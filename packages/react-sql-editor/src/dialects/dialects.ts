import {
  MySQL,
  PostgreSQL,
  StandardSQL,
  type SQLDialect,
} from '@codemirror/lang-sql';
import type { SqlLanguage } from 'sql-formatter';
import type { SqlDialect } from '../types';

export type DialectConfig = {
  dialect: SqlDialect;
  label: string;
  formatterLanguage: SqlLanguage;
  formatterSupport: 'native' | 'generic';
  codemirrorDialect: SQLDialect;
};

export const SUPPORTED_DIALECTS = [
  'mysql',
  'postgresql',
  'hive',
  'spark',
  'trino',
  'generic',
] as const satisfies readonly SqlDialect[];

const DIALECT_CONFIGS: Record<SqlDialect, DialectConfig> = {
  mysql: {
    dialect: 'mysql',
    label: 'MySQL',
    formatterLanguage: 'mysql',
    formatterSupport: 'native',
    codemirrorDialect: MySQL,
  },
  postgresql: {
    dialect: 'postgresql',
    label: 'PostgreSQL',
    formatterLanguage: 'postgresql',
    formatterSupport: 'native',
    codemirrorDialect: PostgreSQL,
  },
  hive: {
    dialect: 'hive',
    label: 'Hive SQL',
    formatterLanguage: 'hive',
    formatterSupport: 'native',
    codemirrorDialect: StandardSQL,
  },
  spark: {
    dialect: 'spark',
    label: 'Spark SQL',
    formatterLanguage: 'spark',
    formatterSupport: 'native',
    codemirrorDialect: StandardSQL,
  },
  trino: {
    dialect: 'trino',
    label: 'Trino',
    formatterLanguage: 'trino',
    formatterSupport: 'native',
    codemirrorDialect: StandardSQL,
  },
  generic: {
    dialect: 'generic',
    label: 'Generic SQL',
    formatterLanguage: 'sql',
    formatterSupport: 'native',
    codemirrorDialect: StandardSQL,
  },
};

export function getDialectConfig(dialect: SqlDialect): DialectConfig {
  return DIALECT_CONFIGS[dialect];
}
