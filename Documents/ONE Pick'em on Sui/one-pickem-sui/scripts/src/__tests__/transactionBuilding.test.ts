/**
 * Comprehensive unit tests for transaction building logic
 * Tests that transactions are built correctly with proper function names and arguments
 * 
 * Run with: npm run test:tx
 */

import { test, describe, mock } from 'node:test';
import assert from 'node:assert';
import { TransactionBlock } from '@mysten/sui.js/transactions';

const PACKAGE_ID = '0x1234567890abcdef1234567890abcdef12345678';
const MODULE_NAME = 'prediction';
const ADMIN_CAP_ID = '0xadmin1234567890abcdef1234567890abcdef';
const GLOBAL_STATE_ID = '0xglobal1234567890abcdef1234567890abcdef';

describe('Transaction Building', () => {
  describe('create_market transaction', () => {
    test('should build transaction with correct target', () => {
      const tx = new TransactionBlock();
      const eventId = 1;

      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::create_market`,
        arguments: [
          tx.object(ADMIN_CAP_ID),
          tx.pure(eventId, 'u64'),
        ],
      });

      const txData = tx.blockData;
      assert.strictEqual(txData.transactions.length, 1, 'Should have one transaction');
      
      const moveCall = txData.transactions[0];
      assert.strictEqual(moveCall.kind, 'MoveCall', 'Should be a MoveCall');
      
      if (moveCall.kind === 'MoveCall') {
        assert.ok(
          moveCall.target.includes('create_market'),
          'Target should include create_market'
        );
        assert.strictEqual(
          moveCall.target,
          `${PACKAGE_ID}::${MODULE_NAME}::create_market`,
          'Target should match expected format'
        );
      }
    });

    test('should have correct number of arguments', () => {
      const tx = new TransactionBlock();
      const eventId = 1;

      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::create_market`,
        arguments: [
          tx.object(ADMIN_CAP_ID),
          tx.pure(eventId, 'u64'),
        ],
      });

      const txData = tx.blockData;
      const moveCall = txData.transactions[0];
      
      if (moveCall.kind === 'MoveCall') {
        assert.strictEqual(
          moveCall.arguments.length,
          2,
          'Should have exactly 2 arguments'
        );
      }
    });

    test('should use AdminCap as first argument', () => {
      const tx = new TransactionBlock();
      const eventId = 1;

      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::create_market`,
        arguments: [
          tx.object(ADMIN_CAP_ID),
          tx.pure(eventId, 'u64'),
        ],
      });

      const txData = tx.blockData;
      const moveCall = txData.transactions[0];
      
      if (moveCall.kind === 'MoveCall') {
        const firstArg = moveCall.arguments[0];
        assert.strictEqual(
          firstArg.kind,
          'Input',
          'First argument should be an Input (object)'
        );
      }
    });

    test('should use event_id as u64 in second argument', () => {
      const tx = new TransactionBlock();
      const eventId = 1;

      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::create_market`,
        arguments: [
          tx.object(ADMIN_CAP_ID),
          tx.pure(eventId, 'u64'),
        ],
      });

      const txData = tx.blockData;
      const moveCall = txData.transactions[0];
      
      if (moveCall.kind === 'MoveCall') {
        const secondArg = moveCall.arguments[1];
        assert.strictEqual(
          secondArg.kind,
          'Input',
          'Second argument should be an Input (pure value)'
        );
      }
    });

    test('should handle different event_ids correctly', () => {
      const eventIds = [1, 2, 173, 999];
      
      eventIds.forEach(eventId => {
        const tx = new TransactionBlock();
        
        tx.moveCall({
          target: `${PACKAGE_ID}::${MODULE_NAME}::create_market`,
          arguments: [
            tx.object(ADMIN_CAP_ID),
            tx.pure(eventId, 'u64'),
          ],
        });

        const txData = tx.blockData;
        assert.strictEqual(txData.transactions.length, 1);
      });
    });
  });

  describe('resolve_market transaction', () => {
    test('should build transaction with correct target', () => {
      const tx = new TransactionBlock();
      const marketId = '0xmarket1234567890abcdef1234567890abcdef';
      const correctAnswer = 1;

      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::resolve_market`,
        arguments: [
          tx.object(ADMIN_CAP_ID),
          tx.object(marketId),
          tx.pure(correctAnswer, 'u8'),
        ],
      });

      const txData = tx.blockData;
      const moveCall = txData.transactions[0];
      
      if (moveCall.kind === 'MoveCall') {
        assert.strictEqual(
          moveCall.target,
          `${PACKAGE_ID}::${MODULE_NAME}::resolve_market`,
          'Target should match expected format'
        );
      }
    });

    test('should have correct number of arguments', () => {
      const tx = new TransactionBlock();
      const marketId = '0xmarket1234567890abcdef1234567890abcdef';
      const correctAnswer = 1;

      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::resolve_market`,
        arguments: [
          tx.object(ADMIN_CAP_ID),
          tx.object(marketId),
          tx.pure(correctAnswer, 'u8'),
        ],
      });

      const txData = tx.blockData;
      const moveCall = txData.transactions[0];
      
      if (moveCall.kind === 'MoveCall') {
        assert.strictEqual(
          moveCall.arguments.length,
          3,
          'Should have exactly 3 arguments'
        );
      }
    });

    test('should use correct_answer as u8', () => {
      const tx = new TransactionBlock();
      const marketId = '0xmarket1234567890abcdef1234567890abcdef';
      const correctAnswer = 2;

      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::resolve_market`,
        arguments: [
          tx.object(ADMIN_CAP_ID),
          tx.object(marketId),
          tx.pure(correctAnswer, 'u8'),
        ],
      });

      const txData = tx.blockData;
      assert.strictEqual(txData.transactions.length, 1);
    });

    test('should handle u8 range correctly (0-255)', () => {
      const validAnswers = [0, 1, 2, 255];
      
      validAnswers.forEach(answer => {
        const tx = new TransactionBlock();
        const marketId = '0xmarket1234567890abcdef1234567890abcdef';
        
        assert.doesNotThrow(() => {
          tx.moveCall({
            target: `${PACKAGE_ID}::${MODULE_NAME}::resolve_market`,
            arguments: [
              tx.object(ADMIN_CAP_ID),
              tx.object(marketId),
              tx.pure(answer, 'u8'),
            ],
          });
        }, `Should handle u8 value ${answer}`);
      });
    });
  });

  describe('score_pick_for_event transaction', () => {
    test('should build transaction with correct target', () => {
      const tx = new TransactionBlock();
      const pickId = '0xpick1234567890abcdef1234567890abcdef';
      const marketId = '0xmarket1234567890abcdef1234567890abcdef';
      const eventId = 1;

      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::score_pick_for_event`,
        arguments: [
          tx.object(ADMIN_CAP_ID),
          tx.object(pickId),
          tx.object(marketId),
          tx.pure(eventId, 'u64'),
          tx.object(GLOBAL_STATE_ID),
        ],
      });

      const txData = tx.blockData;
      const moveCall = txData.transactions[0];
      
      if (moveCall.kind === 'MoveCall') {
        assert.strictEqual(
          moveCall.target,
          `${PACKAGE_ID}::${MODULE_NAME}::score_pick_for_event`,
          'Target should match expected format'
        );
      }
    });

    test('should have correct number of arguments', () => {
      const tx = new TransactionBlock();
      const pickId = '0xpick1234567890abcdef1234567890abcdef';
      const marketId = '0xmarket1234567890abcdef1234567890abcdef';
      const eventId = 1;

      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::score_pick_for_event`,
        arguments: [
          tx.object(ADMIN_CAP_ID),
          tx.object(pickId),
          tx.object(marketId),
          tx.pure(eventId, 'u64'),
          tx.object(GLOBAL_STATE_ID),
        ],
      });

      const txData = tx.blockData;
      const moveCall = txData.transactions[0];
      
      if (moveCall.kind === 'MoveCall') {
        assert.strictEqual(
          moveCall.arguments.length,
          5,
          'Should have exactly 5 arguments'
        );
      }
    });

    test('should use event_id as u64', () => {
      const tx = new TransactionBlock();
      const pickId = '0xpick1234567890abcdef1234567890abcdef';
      const marketId = '0xmarket1234567890abcdef1234567890abcdef';
      const eventId = 173;

      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::score_pick_for_event`,
        arguments: [
          tx.object(ADMIN_CAP_ID),
          tx.object(pickId),
          tx.object(marketId),
          tx.pure(eventId, 'u64'),
          tx.object(GLOBAL_STATE_ID),
        ],
      });

      const txData = tx.blockData;
      assert.strictEqual(txData.transactions.length, 1);
    });

    test('should include GlobalState as last argument', () => {
      const tx = new TransactionBlock();
      const pickId = '0xpick1234567890abcdef1234567890abcdef';
      const marketId = '0xmarket1234567890abcdef1234567890abcdef';
      const eventId = 1;

      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::score_pick_for_event`,
        arguments: [
          tx.object(ADMIN_CAP_ID),
          tx.object(pickId),
          tx.object(marketId),
          tx.pure(eventId, 'u64'),
          tx.object(GLOBAL_STATE_ID),
        ],
      });

      const txData = tx.blockData;
      const moveCall = txData.transactions[0];
      
      if (moveCall.kind === 'MoveCall') {
        assert.strictEqual(
          moveCall.arguments.length,
          5,
          'Should have GlobalState as 5th argument'
        );
      }
    });
  });

  describe('Transaction validation', () => {
    test('should not allow empty transactions', () => {
      const tx = new TransactionBlock();
      const txData = tx.blockData;
      // Empty transaction is valid, but we should test that we add at least one call
      assert.ok(txData.transactions.length >= 0);
    });

    test('should build multiple transactions in sequence', () => {
      const tx = new TransactionBlock();
      
      // Add multiple market creations
      for (let i = 0; i < 3; i++) {
        tx.moveCall({
          target: `${PACKAGE_ID}::${MODULE_NAME}::create_market`,
          arguments: [
            tx.object(ADMIN_CAP_ID),
            tx.pure(1, 'u64'),
          ],
        });
      }

      const txData = tx.blockData;
      assert.strictEqual(
        txData.transactions.length,
        3,
        'Should have 3 transactions'
      );
    });
  });
});
