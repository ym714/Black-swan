/**
 * Performance Tests for NFT Minting
 * 
 * Tests the performance of NFT minting with large numbers of markets and picks
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { checkAllMarketsResolved, determineTier } from '../../../web/src/lib/queries';
import type { Market, UserPick } from '../../../web/src/lib/types';

describe('NFT Performance Tests', () => {
  describe('checkAllMarketsResolved performance', () => {
    it('should handle 10 markets efficiently', () => {
      const markets: Market[] = Array.from({ length: 10 }, (_, i) => ({
        id: `market-${i}`,
        event_id: '1',
        resolved: true,
        correct_answer: 1,
      }));

      const start = performance.now();
      const result = checkAllMarketsResolved(markets);
      const end = performance.now();

      expect(result).toBe(true);
      expect(end - start).toBeLessThan(10); // Should complete in < 10ms
    });

    it('should handle 100 markets efficiently', () => {
      const markets: Market[] = Array.from({ length: 100 }, (_, i) => ({
        id: `market-${i}`,
        event_id: '1',
        resolved: true,
        correct_answer: 1,
      }));

      const start = performance.now();
      const result = checkAllMarketsResolved(markets);
      const end = performance.now();

      expect(result).toBe(true);
      expect(end - start).toBeLessThan(50); // Should complete in < 50ms
    });

    it('should handle 1000 markets efficiently', () => {
      const markets: Market[] = Array.from({ length: 1000 }, (_, i) => ({
        id: `market-${i}`,
        event_id: '1',
        resolved: true,
        correct_answer: 1,
      }));

      const start = performance.now();
      const result = checkAllMarketsResolved(markets);
      const end = performance.now();

      expect(result).toBe(true);
      expect(end - start).toBeLessThan(500); // Should complete in < 500ms
    });

    it('should short-circuit on first unresolved market', () => {
      const markets: Market[] = Array.from({ length: 1000 }, (_, i) => ({
        id: `market-${i}`,
        event_id: '1',
        resolved: i !== 0, // First market is unresolved
        correct_answer: 1,
      }));

      const start = performance.now();
      const result = checkAllMarketsResolved(markets);
      const end = performance.now();

      expect(result).toBe(false);
      expect(end - start).toBeLessThan(10); // Should short-circuit quickly
    });
  });

  describe('determineTier performance', () => {
    it('should handle tier calculation efficiently', () => {
      const testCases = [
        { points: 0, expectedTier: 1 },
        { points: 24, expectedTier: 1 },
        { points: 25, expectedTier: 2 },
        { points: 49, expectedTier: 2 },
        { points: 50, expectedTier: 3 },
        { points: 74, expectedTier: 3 },
        { points: 75, expectedTier: 4 },
        { points: 99, expectedTier: 4 },
        { points: 100, expectedTier: 5 },
        { points: 200, expectedTier: 5 },
      ];

      const start = performance.now();
      testCases.forEach(({ points, expectedTier }) => {
        const tier = determineTier(points);
        expect(tier).toBe(expectedTier);
      });
      const end = performance.now();

      expect(end - start).toBeLessThan(10); // All calculations should complete in < 10ms
    });
  });

  describe('NFT metadata lookup performance', () => {
    it('should handle metadata lookup efficiently', async () => {
      const { getNFTMetadata } = await import('../../../web/src/lib/nftMetadata');
      
      const nft = {
        id: 'test-nft',
        owner: '0x123',
        tier: 5,
        total_points: '100',
        event_id: '1',
        minted_at: '1234567890',
      };

      const start = performance.now();
      for (let i = 0; i < 1000; i++) {
        getNFTMetadata(nft);
      }
      const end = performance.now();

      expect(end - start).toBeLessThan(100); // 1000 lookups should complete in < 100ms
    });
  });

  describe('Vector operations performance', () => {
    it('should handle large market arrays efficiently', () => {
      const markets: Market[] = Array.from({ length: 500 }, (_, i) => ({
        id: `market-${i}`,
        event_id: '1',
        resolved: true,
        correct_answer: 1,
      }));

      const picks: UserPick[] = Array.from({ length: 500 }, (_, i) => ({
        id: `pick-${i}`,
        owner: '0x123',
        market: `market-${i}`,
        answer: 1,
        total_points: '1',
        one_173_points: '0',
        scored: true,
      }));

      // Simulate filtering operations
      const start = performance.now();
      const eventMarkets = markets.filter(m => m.event_id === '1');
      const eventMarketIds = new Set(eventMarkets.map(m => m.id));
      const eventPicks = picks.filter(p => eventMarketIds.has(p.market));
      const allResolved = checkAllMarketsResolved(eventMarkets);
      const totalPoints = eventPicks.reduce((sum, p) => sum + parseInt(p.total_points || '0'), 0);
      const tier = determineTier(totalPoints);
      const end = performance.now();

      expect(allResolved).toBe(true);
      expect(tier).toBeGreaterThanOrEqual(1);
      expect(tier).toBeLessThanOrEqual(5);
      expect(end - start).toBeLessThan(100); // Should complete in < 100ms
    });
  });

  describe('Transaction building performance', () => {
    it('should build transaction with many objects efficiently', () => {
      const { Transaction } = require('@mysten/sui/transactions');
      
      const marketIds = Array.from({ length: 100 }, (_, i) => `market-${i}`);
      const pickIds = Array.from({ length: 100 }, (_, i) => `pick-${i}`);

      const start = performance.now();
      const tx = new Transaction();
      
      const marketType = '0x123::prediction::Market';
      const pickType = '0x123::prediction::UserPick';
      
      const marketObjects = marketIds.map(id => tx.object(id));
      const pickObjects = pickIds.map(id => tx.object(id));
      
      const marketsVec = tx.makeMoveVec({ elements: marketObjects, type: marketType });
      const picksVec = tx.makeMoveVec({ elements: pickObjects, type: pickType });
      
      tx.moveCall({
        target: '0x123::prediction::mint_achievement_nft',
        arguments: [
          tx.object('passport-id'),
          marketsVec,
          picksVec,
          tx.pure.u64(1),
          tx.object('global-state-id'),
        ],
      });
      
      const end = performance.now();

      expect(end - start).toBeLessThan(200); // Should complete in < 200ms
    });
  });
});

