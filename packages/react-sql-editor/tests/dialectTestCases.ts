import type { SqlDialect } from '../src/types';

export type DialectTestCase = {
  dialect: SqlDialect;
  formatSql: string;
  invalidSql: string;
};

export const DIALECT_TEST_CASES = [
  {
    dialect: 'mysql',
    formatSql: 'select id, name from users where id = 1 order by id desc',
    invalidSql: 'select id from',
  },
  {
    dialect: 'postgresql',
    formatSql: "select id, name from users where status = 'active' order by id desc",
    invalidSql: 'select id from',
  },
  {
    dialect: 'hive',
    formatSql: "select id, name from users where status = 'active' order by id desc",
    invalidSql: 'select id from',
  },
  {
    dialect: 'spark',
    formatSql: "select id, name from users where status = 'active' order by id desc",
    invalidSql: 'select id from',
  },
  {
    dialect: 'trino',
    formatSql: "select id, name from users where status = 'active' order by id desc",
    invalidSql: 'select id from',
  },
  {
    dialect: 'generic',
    formatSql: "select id, name from users where status = 'active' order by id desc",
    invalidSql: 'select id from',
  },
] satisfies DialectTestCase[];
