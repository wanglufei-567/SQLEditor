import type { ParseError } from 'dt-sql-parser';
import type { SqlDialect } from '../types';
import { getSqlParser, type SqlParserAdapter, type SqlToken } from './parserRegistry';

export type SqlParserSnapshot = {
  parser: SqlParserAdapter;
  parserErrors: ParseError[];
  tokens: SqlToken[];
};

export async function createSqlParserSnapshot(
  sourceText: string,
  dialect: SqlDialect,
): Promise<SqlParserSnapshot> {
  const parser = await getSqlParser(dialect);
  const parserErrors = safelyValidate(parser, sourceText);
  const tokens = safelyTokenize(parser, sourceText);

  return {
    parser,
    parserErrors,
    tokens,
  };
}

function safelyValidate(parser: SqlParserAdapter, sourceText: string): ParseError[] {
  try {
    return parser.validate(sourceText);
  } catch (error) {
    return [createParserRuntimeError(error)];
  }
}

function safelyTokenize(parser: SqlParserAdapter, sourceText: string): SqlToken[] {
  try {
    return parser.getAllTokens(sourceText);
  } catch {
    return [];
  }
}

function createParserRuntimeError(error: unknown): ParseError {
  const message = error instanceof Error ? error.message : String(error);

  return {
    startLine: 1,
    endLine: 1,
    startColumn: 1,
    endColumn: 2,
    message: `解析器执行失败：${message}`,
  };
}
