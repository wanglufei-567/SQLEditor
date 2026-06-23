import type { ParseError } from 'dt-sql-parser';
import type { SqlDialect } from '../types';

export type SqlToken = {
  text: string | null;
  line: number;
  column: number;
  start: number;
  stop: number;
};

export type SqlParserAdapter = {
  validate(source: string): ParseError[];
  getAllTokens(source: string): SqlToken[];
  parse(source: string, errorListener?: unknown): unknown;
  splitSQLByStatement(source: string): unknown[] | null;
  getAllEntities(source: string, caretPosition?: unknown): unknown[] | null;
  getSuggestionAtCaretPosition(source: string, caretPosition: unknown): unknown;
};

type ParserLoader = () => Promise<SqlParserAdapter>;

const PARSER_LOADERS: Record<SqlDialect, ParserLoader> = {
  mysql: async () => {
    const { MySQL } = await import('dt-sql-parser/dist/parser/mysql');
    return new MySQL() as unknown as SqlParserAdapter;
  },
  postgresql: async () => {
    const { PostgreSQL } = await import('dt-sql-parser/dist/parser/postgresql');
    return new PostgreSQL() as unknown as SqlParserAdapter;
  },
  hive: async () => {
    const { HiveSQL } = await import('dt-sql-parser/dist/parser/hive');
    return new HiveSQL() as unknown as SqlParserAdapter;
  },
  spark: async () => {
    const { SparkSQL } = await import('dt-sql-parser/dist/parser/spark');
    return new SparkSQL() as unknown as SqlParserAdapter;
  },
  trino: async () => {
    const { TrinoSQL } = await import('dt-sql-parser/dist/parser/trino');
    return new TrinoSQL() as unknown as SqlParserAdapter;
  },
  generic: async () => {
    const { GenericSQL } = await import('dt-sql-parser/dist/parser/generic');
    return new GenericSQL() as unknown as SqlParserAdapter;
  },
};

const parserCache = new Map<SqlDialect, Promise<SqlParserAdapter>>();

export function getSqlParser(dialect: SqlDialect): Promise<SqlParserAdapter> {
  const cachedParser = parserCache.get(dialect);

  if (cachedParser) {
    return cachedParser;
  }

  const parser = PARSER_LOADERS[dialect]().catch((error) => {
    parserCache.delete(dialect);
    return createUnavailableParser(dialect, error);
  });
  parserCache.set(dialect, parser);

  return parser;
}

function createUnavailableParser(dialect: SqlDialect, error: unknown): SqlParserAdapter {
  const detail = error instanceof Error ? error.message : String(error);
  const parseError: ParseError = {
    startLine: 1,
    endLine: 1,
    startColumn: 1,
    endColumn: 2,
    message: `${dialect} parser 加载失败：${detail}`,
  };

  return {
    validate: () => [parseError],
    getAllTokens: () => [],
    parse: () => null,
    splitSQLByStatement: () => null,
    getAllEntities: () => null,
    getSuggestionAtCaretPosition: () => null,
  };
}
