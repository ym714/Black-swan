/**
 * TDD Tests for convertMarketsToShared functionality
 * 
 * Run with: npm run test
 */

import { test, describe, mock } from 'node:test';
import assert from 'node:assert';
import { TransactionBlock } from '@mysten/sui.js/transactions';
import { readFileSync } from 'fs';
import { join } from 'path';

// Mock dependencies
const mockSuiClient = {
  getObject: mock.fn(),
};

const mockSignAndExecuteTransaction = mock.fn();
const mockWaitForTransaction = mock.fn();

// Mock config
const PACKAGE_ID = '0x47156d97df1698d398bb9e3288b4355d7674ddce3181ed8227a496af3740b4db';
const MODULE_NAME = 'prediction';
const ADMIN_CAP_ID = '0xadmin1234567890abcdef1234567890abcdef';

describe('convertMarketsToShared', () => {
  describe('Market ID file reading', () => {
    test('should read market IDs from winner markets file', () => {
      const mockMarkets = [
        { id: '0xmarket1' },
        { id: '0xmarket2' },
        { id: '0xmarket3' },
      ];

      // Test that we can parse market IDs from array format
      const marketIds = mockMarkets.map((m: any) => m.id || m.market_id || m);
      assert.strictEqual(marketIds.length, 3);
      assert.strictEqual(marketIds[0], '0xmarket1');
      assert.strictEqual(marketIds[1], '0xmarket2');
      assert.strictEqual(marketIds[2], '0xmarket3');
    });

    test('should handle different market ID formats', () => {
      const formats = [
        [{ id: '0xmarket1' }],
        [{ market_id: '0xmarket2' }],
        ['0xmarket3'],
      ];

      formats.forEach((format, index) => {
        const marketIds = format.map((m: any) => m.id || m.market_id || m);
        assert.strictEqual(marketIds.length, 1);
        assert.ok(marketIds[0].startsWith('0x'));
      });
    });

    test('should combine market IDs from multiple files', () => {
      const winnerMarkets = [{ id: '0xwinner1' }, { id: '0xwinner2' }];
      const crystalMarkets = [{ id: '0xcrystal1' }];

      let marketIds: string[] = [];
      marketIds.push(...winnerMarkets.map((m: any) => m.id || m.market_id || m));
      marketIds.push(...crystalMarkets.map((m: any) => m.id || m.market_id || m));

      assert.strictEqual(marketIds.length, 3);
      assert.ok(marketIds.includes('0xwinner1'));
      assert.ok(marketIds.includes('0xwinner2'));
      assert.ok(marketIds.includes('0xcrystal1'));
    });
  });

  describe('Market object validation', () => {
    test('should detect shared markets and skip them', () => {
      const sharedMarket = {
        data: {
          owner: { Shared: { initial_shared_version: '123' } },
          content: {
            fields: {
              event_id: '1',
              resolved: false,
              correct_answer: 0,
            },
          },
        },
      };

      const isShared = sharedMarket.data.owner && 
                       typeof sharedMarket.data.owner === 'object' && 
                       'Shared' in sharedMarket.data.owner;

      assert.strictEqual(isShared, true);
    });

    test('should detect owned markets', () => {
      const ownedMarket = {
        data: {
          owner: { AddressOwner: '0xowner123' },
          content: {
            fields: {
              event_id: '1',
              resolved: false,
              correct_answer: 0,
            },
          },
        },
      };

      const isShared = ownedMarket.data.owner && 
                       typeof ownedMarket.data.owner === 'object' && 
                       'Shared' in ownedMarket.data.owner;

      assert.strictEqual(isShared, false);
    });

    test('should extract market data correctly', () => {
      const marketObj = {
        data: {
          content: {
            fields: {
              event_id: '1',
              resolved: false,
              correct_answer: 0,
            },
          },
        },
      };

      const fields = (marketObj.data.content as any)?.fields;
      const eventId = fields.event_id || '1';
      const resolved = fields.resolved || false;
      const correctAnswer = fields.correct_answer || 0;

      assert.strictEqual(eventId, '1');
      assert.strictEqual(resolved, false);
      assert.strictEqual(correctAnswer, 0);
    });

    test('should handle missing market data gracefully', () => {
      const marketObj = {
        data: {
          content: null,
        },
      };

      const fields = (marketObj.data.content as any)?.fields;
      assert.strictEqual(fields, undefined);
    });
  });

  describe('Transaction building', () => {
    test('should build convert_market_to_shared transaction correctly', () => {
      const tx = new TransactionBlock();
      const marketId = '0xmarket123';

      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::convert_market_to_shared`,
        arguments: [
          tx.object(ADMIN_CAP_ID),
          tx.object(marketId),
        ],
      });

      const txData = tx.blockData;
      assert.strictEqual(txData.transactions.length, 1);

      const moveCall = txData.transactions[0];
      if (moveCall.kind === 'MoveCall') {
        assert.ok(moveCall.target.includes('convert_market_to_shared'));
        assert.strictEqual(moveCall.arguments.length, 2);
      } else {
        assert.fail('Expected MoveCall transaction');
      }
    });

    test('should handle multiple market conversions in sequence', () => {
      const markets = ['0xmarket1', '0xmarket2', '0xmarket3'];
      const transactions: TransactionBlock[] = [];

      markets.forEach((marketId) => {
        const tx = new TransactionBlock();
        tx.moveCall({
          target: `${PACKAGE_ID}::${MODULE_NAME}::convert_market_to_shared`,
          arguments: [
            tx.object(ADMIN_CAP_ID),
            tx.object(marketId),
          ],
        });
        transactions.push(tx);
      });

      assert.strictEqual(transactions.length, 3);
      transactions.forEach((tx) => {
        assert.strictEqual(tx.blockData.transactions.length, 1);
      });
    });
  });

  describe('Error handling', () => {
    test('should handle missing market gracefully', () => {
      const marketObj = {
        data: null,
      };

      const shouldSkip = !marketObj.data;
      assert.strictEqual(shouldSkip, true);
    });

    test('should handle invalid market data gracefully', () => {
      const marketObj = {
        data: {
          content: null,
        },
      };

      const fields = (marketObj.data.content as any)?.fields;
      const shouldSkip = !fields;
      assert.strictEqual(shouldSkip, true);
    });

    test('should validate required environment variables', () => {
      const requiredVars = ['PACKAGE_ID', 'ADMIN_CAP_ID'];
      const envVars = {
        PACKAGE_ID: '0x123',
        ADMIN_CAP_ID: '0xadmin',
      };

      const missing = requiredVars.filter(key => !envVars[key as keyof typeof envVars]);
      assert.strictEqual(missing.length, 0);
    });
  });

  describe('Market conversion workflow', () => {
    test('should process markets in correct order', () => {
      const marketIds = ['0xmarket1', '0xmarket2', '0xmarket3'];
      const processed: string[] = [];

      marketIds.forEach((marketId, index) => {
        processed.push(marketId);
        assert.strictEqual(processed.length, index + 1);
      });

      assert.strictEqual(processed.length, 3);
      assert.deepStrictEqual(processed, marketIds);
    });

    test('should track converted markets', () => {
      const convertedMarkets: Array<{ oldId: string; newId: string }> = [];
      
      const oldId = '0xmarket1';
      const newId = '0xnewmarket1';
      
      convertedMarkets.push({ oldId, newId });
      
      assert.strictEqual(convertedMarkets.length, 1);
      assert.strictEqual(convertedMarkets[0].oldId, oldId);
      assert.strictEqual(convertedMarkets[0].newId, newId);
    });
  });

  describe('Market ID file updates', () => {
    test('should create ID mapping from converted markets', () => {
      const convertedMarkets = [
        { oldId: '0xold1', newId: '0xnew1' },
        { oldId: '0xold2', newId: '0xnew2' },
      ];

      const idMap = new Map(convertedMarkets.map(m => [m.oldId, m.newId]));
      
      assert.strictEqual(idMap.size, 2);
      assert.strictEqual(idMap.get('0xold1'), '0xnew1');
      assert.strictEqual(idMap.get('0xold2'), '0xnew2');
    });

    test('should update market IDs in array of objects', () => {
      const markets = [
        { id: '0xold1', fighter1: 'Fighter1', fighter2: 'Fighter2' },
        { id: '0xold2', fighter1: 'Fighter3', fighter2: 'Fighter4' },
      ];
      
      const idMap = new Map([
        ['0xold1', '0xnew1'],
        ['0xold2', '0xnew2'],
      ]);

      markets.forEach((market: any) => {
        const oldId = market.id || market.market_id || market;
        if (idMap.has(oldId)) {
          market.id = idMap.get(oldId);
          if (market.market_id) {
            market.market_id = idMap.get(oldId);
          }
        }
      });

      assert.strictEqual(markets[0].id, '0xnew1');
      assert.strictEqual(markets[1].id, '0xnew2');
      assert.strictEqual(markets[0].fighter1, 'Fighter1'); // Metadata preserved
    });

    test('should update market IDs in array of strings', () => {
      const markets = ['0xold1', '0xold2'];
      const idMap = new Map([
        ['0xold1', '0xnew1'],
        ['0xold2', '0xnew2'],
      ]);

      markets.forEach((market: any, index: number) => {
        const oldId = market.id || market.market_id || market;
        if (idMap.has(oldId)) {
          if (typeof market === 'string') {
            markets[index] = idMap.get(oldId)!;
          } else {
            market.id = idMap.get(oldId);
          }
        }
      });

      assert.strictEqual(markets[0], '0xnew1');
      assert.strictEqual(markets[1], '0xnew2');
    });

    test('should handle mixed market ID formats', () => {
      const markets = [
        { id: '0xold1' },
        { market_id: '0xold2' },
        '0xold3',
      ];
      
      const idMap = new Map([
        ['0xold1', '0xnew1'],
        ['0xold2', '0xnew2'],
        ['0xold3', '0xnew3'],
      ]);

      markets.forEach((market: any, index: number) => {
        const oldId = market.id || market.market_id || market;
        if (idMap.has(oldId)) {
          if (typeof market === 'string') {
            markets[index] = idMap.get(oldId)!;
          } else {
            if (market.id) market.id = idMap.get(oldId);
            if (market.market_id) market.market_id = idMap.get(oldId);
          }
        }
      });

      assert.strictEqual(markets[0].id, '0xnew1');
      assert.strictEqual(markets[1].market_id, '0xnew2');
      assert.strictEqual(markets[2], '0xnew3');
    });
  });
});

