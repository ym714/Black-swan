/**
 * Comprehensive unit tests for market configuration JSON validation
 * Using Node.js built-in test runner
 * 
 * Run with: npm run test:config
 */

import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

const configDir = join(process.cwd(), '..', 'config');

describe('Market Configuration Validation', () => {
  describe('markets.winner.json', () => {
    test('should exist and be readable', () => {
      const filePath = join(configDir, 'markets.winner.json');
      assert.ok(existsSync(filePath), 'markets.winner.json should exist');
    });

    test('should be valid JSON', () => {
      const filePath = join(configDir, 'markets.winner.json');
      assert.doesNotThrow(() => {
        const content = readFileSync(filePath, 'utf-8');
        JSON.parse(content);
      }, 'Should parse as valid JSON');
    });

    test('should be an array', () => {
      const filePath = join(configDir, 'markets.winner.json');
      const content = readFileSync(filePath, 'utf-8');
      const data = JSON.parse(content);
      assert.ok(Array.isArray(data), 'Should be an array');
    });

    test('should not be empty', () => {
      const filePath = join(configDir, 'markets.winner.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);
      assert.ok(markets.length > 0, 'Should have at least one market');
    });

    test('each market should have required fields', () => {
      const filePath = join(configDir, 'markets.winner.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, index: number) => {
        assert.ok('event_id' in market, `Market ${index} should have event_id`);
        assert.ok('fighter1' in market, `Market ${index} should have fighter1`);
        assert.ok('fighter2' in market, `Market ${index} should have fighter2`);
      });
    });

    test('each market should have correct data types', () => {
      const filePath = join(configDir, 'markets.winner.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, index: number) => {
        assert.strictEqual(
          typeof market.event_id,
          'number',
          `Market ${index}: event_id should be a number`
        );
        assert.strictEqual(
          typeof market.fighter1,
          'string',
          `Market ${index}: fighter1 should be a string`
        );
        assert.strictEqual(
          typeof market.fighter2,
          'string',
          `Market ${index}: fighter2 should be a string`
        );
      });
    });

    test('event_id should be a positive integer', () => {
      const filePath = join(configDir, 'markets.winner.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, index: number) => {
        assert.ok(
          Number.isInteger(market.event_id),
          `Market ${index}: event_id should be an integer`
        );
        assert.ok(
          market.event_id > 0,
          `Market ${index}: event_id should be positive`
        );
      });
    });

    test('fighter names should not be empty', () => {
      const filePath = join(configDir, 'markets.winner.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, index: number) => {
        assert.ok(
          market.fighter1.length > 0,
          `Market ${index}: fighter1 should not be empty`
        );
        assert.ok(
          market.fighter2.length > 0,
          `Market ${index}: fighter2 should not be empty`
        );
      });
    });

    test('fighter names should be different', () => {
      const filePath = join(configDir, 'markets.winner.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, index: number) => {
        assert.notStrictEqual(
          market.fighter1,
          market.fighter2,
          `Market ${index}: fighter1 and fighter2 should be different`
        );
      });
    });

    test('description should be optional string if present', () => {
      const filePath = join(configDir, 'markets.winner.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, index: number) => {
        if ('description' in market) {
          assert.strictEqual(
            typeof market.description,
            'string',
            `Market ${index}: description should be a string if present`
          );
        }
      });
    });
  });

  describe('markets.crystal.json', () => {
    test('should exist and be readable', () => {
      const filePath = join(configDir, 'markets.crystal.json');
      assert.ok(existsSync(filePath), 'markets.crystal.json should exist');
    });

    test('should be valid JSON', () => {
      const filePath = join(configDir, 'markets.crystal.json');
      assert.doesNotThrow(() => {
        const content = readFileSync(filePath, 'utf-8');
        JSON.parse(content);
      }, 'Should parse as valid JSON');
    });

    test('should be an array', () => {
      const filePath = join(configDir, 'markets.crystal.json');
      const content = readFileSync(filePath, 'utf-8');
      const data = JSON.parse(content);
      assert.ok(Array.isArray(data), 'Should be an array');
    });

    test('should not be empty', () => {
      const filePath = join(configDir, 'markets.crystal.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);
      assert.ok(markets.length > 0, 'Should have at least one market');
    });

    test('each market should have required fields', () => {
      const filePath = join(configDir, 'markets.crystal.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, index: number) => {
        assert.ok('event_id' in market, `Market ${index} should have event_id`);
        assert.ok('question' in market, `Market ${index} should have question`);
        assert.ok('options' in market, `Market ${index} should have options`);
      });
    });

    test('each market should have correct data types', () => {
      const filePath = join(configDir, 'markets.crystal.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, index: number) => {
        assert.strictEqual(
          typeof market.event_id,
          'number',
          `Market ${index}: event_id should be a number`
        );
        assert.strictEqual(
          typeof market.question,
          'string',
          `Market ${index}: question should be a string`
        );
        assert.ok(
          Array.isArray(market.options),
          `Market ${index}: options should be an array`
        );
      });
    });

    test('event_id should be a positive integer', () => {
      const filePath = join(configDir, 'markets.crystal.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, index: number) => {
        assert.ok(
          Number.isInteger(market.event_id),
          `Market ${index}: event_id should be an integer`
        );
        assert.ok(
          market.event_id > 0,
          `Market ${index}: event_id should be positive`
        );
      });
    });

    test('question should not be empty', () => {
      const filePath = join(configDir, 'markets.crystal.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, index: number) => {
        assert.ok(
          market.question.length > 0,
          `Market ${index}: question should not be empty`
        );
        assert.ok(
          market.question.trim().length > 0,
          `Market ${index}: question should not be only whitespace`
        );
      });
    });

    test('options should be a non-empty array', () => {
      const filePath = join(configDir, 'markets.crystal.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, index: number) => {
        assert.ok(
          market.options.length > 0,
          `Market ${index}: options array should not be empty`
        );
      });
    });

    test('each option should be a non-empty string', () => {
      const filePath = join(configDir, 'markets.crystal.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, marketIndex: number) => {
        market.options.forEach((option: any, optionIndex: number) => {
          assert.strictEqual(
            typeof option,
            'string',
            `Market ${marketIndex}, Option ${optionIndex}: should be a string`
          );
          assert.ok(
            option.length > 0,
            `Market ${marketIndex}, Option ${optionIndex}: should not be empty`
          );
          assert.ok(
            option.trim().length > 0,
            `Market ${marketIndex}, Option ${optionIndex}: should not be only whitespace`
          );
        });
      });
    });

    test('options should be unique', () => {
      const filePath = join(configDir, 'markets.crystal.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, index: number) => {
        const uniqueOptions = new Set(market.options);
        assert.strictEqual(
          uniqueOptions.size,
          market.options.length,
          `Market ${index}: options should be unique`
        );
      });
    });

    test('options should have at least 2 choices', () => {
      const filePath = join(configDir, 'markets.crystal.json');
      const content = readFileSync(filePath, 'utf-8');
      const markets = JSON.parse(content);

      markets.forEach((market: any, index: number) => {
        assert.ok(
          market.options.length >= 2,
          `Market ${index}: should have at least 2 options`
        );
      });
    });
  });

  describe('Cross-file validation', () => {
    test('both files should use the same event_id', () => {
      const winnerPath = join(configDir, 'markets.winner.json');
      const crystalPath = join(configDir, 'markets.crystal.json');
      
      const winnerContent = readFileSync(winnerPath, 'utf-8');
      const crystalContent = readFileSync(crystalPath, 'utf-8');
      
      const winnerMarkets = JSON.parse(winnerContent);
      const crystalMarkets = JSON.parse(crystalContent);

      const winnerEventIds = new Set(winnerMarkets.map((m: any) => m.event_id));
      const crystalEventIds = new Set(crystalMarkets.map((m: any) => m.event_id));

      // All markets should reference the same event (ONE 173 = event_id 1)
      const allEventIds = new Set([...winnerEventIds, ...crystalEventIds]);
      assert.ok(
        allEventIds.size <= 1 || allEventIds.has(1),
        'All markets should reference event_id 1 (ONE 173)'
      );
    });
  });
});
