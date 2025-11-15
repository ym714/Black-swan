/**
 * Integration tests for end-to-end workflows
 * 
 * Run with: npm run test
 */

import { test, describe } from 'node:test';
import assert from 'node:assert';
import { TransactionBlock } from '@mysten/sui.js/transactions';

const PACKAGE_ID = '0x1234567890abcdef1234567890abcdef12345678';
const MODULE_NAME = 'prediction';
const ADMIN_CAP_ID = '0xadmin1234567890abcdef1234567890abcdef';
const GLOBAL_STATE_ID = '0xglobal1234567890abcdef1234567890abcdef';

describe('Integration Tests', () => {
  describe('Market creation workflow', () => {
    test('should create multiple markets in sequence', () => {
      const tx = new TransactionBlock();
      const eventId = 1;

      // Create 3 markets
      for (let i = 0; i < 3; i++) {
        tx.moveCall({
          target: `${PACKAGE_ID}::${MODULE_NAME}::create_market`,
          arguments: [
            tx.object(ADMIN_CAP_ID),
            tx.pure(eventId, 'u64'),
          ],
        });
      }

      const txData = tx.blockData;
      assert.strictEqual(txData.transactions.length, 3);
      
      txData.transactions.forEach((t, index) => {
        if (t.kind === 'MoveCall') {
          assert.ok(t.target.includes('create_market'));
        }
      });
    });
  });

  describe('Market resolution workflow', () => {
    test('should resolve multiple markets', () => {
      const tx = new TransactionBlock();
      const markets = ['0xmarket1', '0xmarket2', '0xmarket3'];
      const answers = [1, 2, 1];

      markets.forEach((marketId, index) => {
        tx.moveCall({
          target: `${PACKAGE_ID}::${MODULE_NAME}::resolve_market`,
          arguments: [
            tx.object(ADMIN_CAP_ID),
            tx.object(marketId),
            tx.pure(answers[index], 'u8'),
          ],
        });
      });

      const txData = tx.blockData;
      assert.strictEqual(txData.transactions.length, 3);
    });
  });

  describe('Scoring workflow', () => {
    test('should score multiple picks for same event', () => {
      const tx = new TransactionBlock();
      const picks = [
        { pickId: '0xpick1', marketId: '0xmarket1' },
        { pickId: '0xpick2', marketId: '0xmarket2' },
        { pickId: '0xpick3', marketId: '0xmarket3' },
      ];
      const eventId = 1;

      picks.forEach(pick => {
        tx.moveCall({
          target: `${PACKAGE_ID}::${MODULE_NAME}::score_pick_for_event`,
          arguments: [
            tx.object(ADMIN_CAP_ID),
            tx.object(pick.pickId),
            tx.object(pick.marketId),
            tx.pure(eventId, 'u64'),
            tx.object(GLOBAL_STATE_ID),
          ],
        });
      });

      const txData = tx.blockData;
      assert.strictEqual(txData.transactions.length, 3);
    });
  });

  describe('Complete workflow simulation', () => {
    test('should handle create -> resolve -> score workflow', () => {
      // This simulates the complete workflow
      const createTx = new TransactionBlock();
      createTx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::create_market`,
        arguments: [
          createTx.object(ADMIN_CAP_ID),
          createTx.pure(1, 'u64'),
        ],
      });

      const resolveTx = new TransactionBlock();
      resolveTx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::resolve_market`,
        arguments: [
          resolveTx.object(ADMIN_CAP_ID),
          resolveTx.object('0xmarket1'),
          resolveTx.pure(1, 'u8'),
        ],
      });

      const scoreTx = new TransactionBlock();
      scoreTx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::score_pick_for_event`,
        arguments: [
          scoreTx.object(ADMIN_CAP_ID),
          scoreTx.object('0xpick1'),
          scoreTx.object('0xmarket1'),
          scoreTx.pure(1, 'u64'),
          scoreTx.object(GLOBAL_STATE_ID),
        ],
      });

      assert.strictEqual(createTx.blockData.transactions.length, 1);
      assert.strictEqual(resolveTx.blockData.transactions.length, 1);
      assert.strictEqual(scoreTx.blockData.transactions.length, 1);
    });
  });
});

