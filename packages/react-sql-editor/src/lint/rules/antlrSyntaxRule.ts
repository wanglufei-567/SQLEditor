import { createSqlLintIssue, type SqlLintRule } from '../sqlLintTypes';

export const antlrSyntaxRule: SqlLintRule = {
  id: 'syntax/antlr',
  source: 'dt-sql-parser/antlr4',
  run(context) {
    return context.parserErrors.map((error) =>
      createSqlLintIssue(error, {
        dialect: context.dialect,
        source: 'dt-sql-parser/antlr4',
        ruleId: 'syntax/antlr',
      }),
    );
  },
};
