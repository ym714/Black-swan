/**
 * NFT機能のテスト
 * 
 * このファイルでは、NFTミント機能のテストを実装します。
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { checkAllMarketsResolved, determineTier } from '../lib/queries';
import type { Market, UserPick } from '../lib/types';

describe('NFT Functions', () => {
  describe('checkAllMarketsResolved', () => {
    it('should return true when all markets are resolved', () => {
      const markets: Market[] = [
        { id: '1', event_id: '1', resolved: true, correct_answer: 1 },
        { id: '2', event_id: '1', resolved: true, correct_answer: 2 },
        { id: '3', event_id: '1', resolved: true, correct_answer: 1 },
      ];

      expect(checkAllMarketsResolved(markets)).toBe(true);
    });

    it('should return false when some markets are not resolved', () => {
      const markets: Market[] = [
        { id: '1', event_id: '1', resolved: true, correct_answer: 1 },
        { id: '2', event_id: '1', resolved: false, correct_answer: 0 },
        { id: '3', event_id: '1', resolved: true, correct_answer: 1 },
      ];

      expect(checkAllMarketsResolved(markets)).toBe(false);
    });

    it('should return false when no markets are provided', () => {
      const markets: Market[] = [];
      expect(checkAllMarketsResolved(markets)).toBe(false);
    });
  });

  describe('determineTier', () => {
    it('should return tier 5 for 100+ points', () => {
      expect(determineTier(100)).toBe(5);
      expect(determineTier(150)).toBe(5);
      expect(determineTier(200)).toBe(5);
    });

    it('should return tier 4 for 75-99 points', () => {
      expect(determineTier(75)).toBe(4);
      expect(determineTier(99)).toBe(4);
      expect(determineTier(85)).toBe(4);
    });

    it('should return tier 3 for 50-74 points', () => {
      expect(determineTier(50)).toBe(3);
      expect(determineTier(74)).toBe(3);
      expect(determineTier(60)).toBe(3);
    });

    it('should return tier 2 for 25-49 points', () => {
      expect(determineTier(25)).toBe(2);
      expect(determineTier(49)).toBe(2);
      expect(determineTier(30)).toBe(2);
    });

    it('should return tier 1 for 0-24 points', () => {
      expect(determineTier(0)).toBe(1);
      expect(determineTier(24)).toBe(1);
      expect(determineTier(10)).toBe(1);
    });
  });
});

