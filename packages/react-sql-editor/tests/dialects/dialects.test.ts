import { describe, expect, it } from 'vitest';
import { SUPPORTED_DIALECTS, getDialectConfig } from '../../src/dialects/dialects';
import { DIALECT_TEST_CASES } from '../dialectTestCases';

describe('dialects', () => {
  it('exposes the v1 dialect list in a stable order', () => {
    expect(SUPPORTED_DIALECTS).toEqual([
      'mysql',
      'postgresql',
      'hive',
      'spark',
      'trino',
      'generic',
    ]);
  });

  it('returns formatter and display config for each supported dialect', () => {
    for (const dialect of SUPPORTED_DIALECTS) {
      const config = getDialectConfig(dialect);

      expect(config.dialect).toBe(dialect);
      expect(config.label).toBeTruthy();
      expect(config.formatterLanguage).toBeTruthy();
      expect(config.formatterSupport).toMatch(/^(native|generic)$/);
      expect(config.codemirrorDialect).toBeTruthy();
    }
  });

  it('only exposes dialects with both parser lint and formatter support', () => {
    expect(Object.fromEntries(SUPPORTED_DIALECTS.map((dialect) => [
      dialect,
      getDialectConfig(dialect).formatterSupport,
    ]))).toEqual({
      mysql: 'native',
      postgresql: 'native',
      hive: 'native',
      spark: 'native',
      trino: 'native',
      generic: 'native',
    });
  });

  it('has explicit format and lint test data for every supported dialect', () => {
    expect(DIALECT_TEST_CASES.map((testCase) => testCase.dialect)).toEqual(SUPPORTED_DIALECTS);
  });
});
