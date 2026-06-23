import type { ParseError } from 'dt-sql-parser';
import type { SqlDialect } from '../types';
import type { SqlToken } from './parserRegistry';
import { createSqlLintIssue, type SqlLintIssue, type SqlLintRule } from './sqlLintTypes';

export const keywordSpellingRule: SqlLintRule = {
  id: 'keyword-spelling',
  source: 'react-sql-editor',
  run(context) {
    const directErrors = collectKeywordSpellingErrors(context.tokens);
    const attributedErrors = collectAttributedKeywordSpellingErrors(context.parserErrors, context.tokens);

    return collectKeywordSpellingIssues(
      [...directErrors, ...attributedErrors],
      context.dialect,
    );
  },
};

const SQL_KEYWORDS = [
  'select',
  'from',
  'where',
  'order',
  'by',
  'group',
  'having',
  'limit',
  'offset',
  'join',
  'inner',
  'left',
  'right',
  'full',
  'cross',
  'on',
  'using',
  'desc',
  'asc',
] as const;

export function collectKeywordSpellingErrors(tokens: readonly SqlToken[]): ParseError[] {
  return tokens.flatMap((token, index) => {
    const text = token.text ?? '';

    if (!isIdentifier(text)) {
      return [];
    }

    const keyword = findNearestKeyword(text);
    if (!keyword || !shouldReportMisspelledKeyword(tokens, index, keyword)) {
      return [];
    }

    return [createMisspelledKeywordError(token, text, keyword)];
  });
}

export function findKeywordSpellingErrorForParserError(
  error: ParseError,
  tokens: readonly SqlToken[],
): ParseError | null {
  const tokenIndex = findTokenIndexAtError(error, tokens);
  const candidate = findMisspelledKeywordCandidate(tokens, tokenIndex);

  if (!candidate) {
    return null;
  }

  return createMisspelledKeywordError(candidate.token, candidate.text, candidate.keyword);
}

function collectAttributedKeywordSpellingErrors(
  errors: readonly ParseError[],
  tokens: readonly SqlToken[],
): ParseError[] {
  return errors.flatMap((error) => {
    const spellingError = findKeywordSpellingErrorForParserError(error, tokens);
    return spellingError ? [spellingError] : [];
  });
}

function collectKeywordSpellingIssues(
  errors: readonly ParseError[],
  dialect: SqlDialect,
): SqlLintIssue[] {
  return mergeParseErrors(errors).map((error) =>
    createSqlLintIssue(error, {
      dialect,
      source: 'react-sql-editor',
      ruleId: 'keyword-spelling',
    }),
  );
}

function createMisspelledKeywordError(token: SqlToken, text: string, keyword: string): ParseError {
  return {
    startLine: token.line,
    endLine: token.line,
    startColumn: token.column + 1,
    endColumn: token.column + text.length + 1,
    message: `疑似 SQL 关键字拼写错误：'${text}'，是否想写 '${keyword}'？`,
  };
}

function findTokenIndexAtError(error: ParseError, tokens: readonly SqlToken[]): number {
  const sameLineTokenIndex = tokens.findIndex((token) => {
    const tokenLength = token.text?.length ?? Math.max(1, token.stop - token.start + 1);
    const startColumn = token.column + 1;
    const endColumn = token.column + tokenLength + 1;

    return token.line === error.startLine && error.startColumn >= startColumn && error.startColumn <= endColumn;
  });

  if (sameLineTokenIndex !== -1) {
    return sameLineTokenIndex;
  }

  return tokens.findIndex((token) => token.line > error.startLine || (token.line === error.startLine && token.column + 1 > error.startColumn));
}

function findMisspelledKeywordCandidate(
  tokens: readonly SqlToken[],
  tokenIndex: number,
): { token: SqlToken; text: string; keyword: string } | null {
  const startIndex = tokenIndex === -1 ? tokens.length - 1 : tokenIndex;
  const minIndex = Math.max(0, startIndex - 4);

  for (let index = startIndex; index >= minIndex; index -= 1) {
    const token = tokens[index];
    const text = token.text ?? '';

    if (!isIdentifier(text)) {
      continue;
    }

    const keyword = findNearestKeyword(text);
    if (keyword) {
      return { token, text, keyword };
    }
  }

  return null;
}

function shouldReportMisspelledKeyword(tokens: readonly SqlToken[], tokenIndex: number, keyword: string): boolean {
  if (isPropertyAccess(tokens, tokenIndex)) {
    return false;
  }

  if (keyword === 'select') {
    return isStatementStart(tokens, tokenIndex);
  }

  const previousKeyword = findPreviousKeyword(tokens, tokenIndex);

  if (previousKeyword === 'from' && keyword !== 'where') {
    return false;
  }

  if (keyword === 'by') {
    return previousKeyword === 'order' || previousKeyword === 'group';
  }

  return true;
}

function isPropertyAccess(tokens: readonly SqlToken[], tokenIndex: number): boolean {
  return tokens[tokenIndex - 1]?.text === '.' || tokens[tokenIndex + 1]?.text === '.';
}

function isStatementStart(tokens: readonly SqlToken[], tokenIndex: number): boolean {
  const previous = findPreviousSignificantToken(tokens, tokenIndex);
  return !previous || previous.text === ';' || previous.text === '(';
}

function findPreviousKeyword(tokens: readonly SqlToken[], tokenIndex: number): string | null {
  for (let index = tokenIndex - 1; index >= 0; index -= 1) {
    const text = tokens[index].text?.toLowerCase();

    if (!text) {
      continue;
    }

    if (text === ';') {
      return null;
    }

    if (SQL_KEYWORDS.includes(text as (typeof SQL_KEYWORDS)[number])) {
      return text;
    }
  }

  return null;
}

function findPreviousSignificantToken(tokens: readonly SqlToken[], tokenIndex: number): SqlToken | null {
  for (let index = tokenIndex - 1; index >= 0; index -= 1) {
    const text = tokens[index].text;

    if (text && text.trim().length > 0) {
      return tokens[index];
    }
  }

  return null;
}

function isIdentifier(text: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_$]*$/.test(text);
}

function findNearestKeyword(text: string): string | null {
  const lower = text.toLowerCase();

  if (SQL_KEYWORDS.includes(lower as (typeof SQL_KEYWORDS)[number])) {
    return null;
  }

  let nearest: { keyword: string; distance: number } | null = null;

  for (const keyword of SQL_KEYWORDS) {
    const distance = levenshtein(lower, keyword);
    const maxDistance = keyword.length <= 4 ? 1 : 2;

    if (distance > maxDistance) {
      continue;
    }

    if (!nearest || distance < nearest.distance) {
      nearest = { keyword, distance };
    }
  }

  return nearest?.keyword ?? null;
}

function levenshtein(left: string, right: string): number {
  const rows = left.length + 1;
  const columns = right.length + 1;
  const matrix = Array.from({ length: rows }, () => Array<number>(columns).fill(0));

  for (let row = 0; row < rows; row += 1) {
    matrix[row][0] = row;
  }

  for (let column = 0; column < columns; column += 1) {
    matrix[0][column] = column;
  }

  for (let row = 1; row < rows; row += 1) {
    for (let column = 1; column < columns; column += 1) {
      const substitutionCost = left[row - 1] === right[column - 1] ? 0 : 1;
      matrix[row][column] = Math.min(
        matrix[row - 1][column] + 1,
        matrix[row][column - 1] + 1,
        matrix[row - 1][column - 1] + substitutionCost,
      );
    }
  }

  return matrix[left.length][right.length];
}

function mergeParseErrors(errors: readonly ParseError[]): ParseError[] {
  const errorsByRange = new Map<string, ParseError>();

  for (const error of errors) {
    const key = [
      error.startLine,
      error.startColumn,
      error.endLine,
      error.endColumn,
    ].join(':');

    errorsByRange.set(key, error);
  }

  return Array.from(errorsByRange.values()).sort((left, right) => {
    if (left.startLine !== right.startLine) {
      return left.startLine - right.startLine;
    }

    return left.startColumn - right.startColumn;
  });
}
