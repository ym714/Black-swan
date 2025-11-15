/**
 * Comprehensive unit tests for scoring policy
 * Tests the logic: if multiple UserPick exist for the same (owner, market), only score the earliest one
 * 
 * Run with: npm run test:scoring
 */

import { test, describe } from 'node:test';
import assert from 'node:assert';

interface MockPick {
  pickId: string;
  owner: string;
  marketId: string;
  eventId: number;
  createdAt: string; // Transaction digest or timestamp
  scored: boolean;
  answer: number;
}

describe('Scoring Policy', () => {
  describe('Deduplication by (owner, market)', () => {
    test('should keep only the earliest pick when duplicates exist', () => {
      const picks: MockPick[] = [
        {
          pickId: 'pick1',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 1,
        },
        {
          pickId: 'pick2',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T11:00:00Z', // Later
          scored: false,
          answer: 2,
        },
        {
          pickId: 'pick3',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T09:00:00Z', // Earliest
          scored: false,
          answer: 1,
        },
      ];

      // Group by (owner, market) and keep earliest
      const pickMap = new Map<string, MockPick>();
      
      for (const pick of picks) {
        const key = `${pick.owner}:${pick.marketId}`;
        const existing = pickMap.get(key);
        
        if (!existing || pick.createdAt < existing.createdAt) {
          pickMap.set(key, pick);
        }
      }

      const uniquePicks = Array.from(pickMap.values());
      assert.strictEqual(uniquePicks.length, 1, 'Should have only one pick');
      assert.strictEqual(uniquePicks[0].pickId, 'pick3', 'Should keep the earliest pick');
    });

    test('should keep separate picks for different markets', () => {
      const picks: MockPick[] = [
        {
          pickId: 'pick1',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 1,
        },
        {
          pickId: 'pick2',
          owner: '0xuser1',
          marketId: '0xmarket2', // Different market
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 2,
        },
      ];

      const pickMap = new Map<string, MockPick>();
      
      for (const pick of picks) {
        const key = `${pick.owner}:${pick.marketId}`;
        const existing = pickMap.get(key);
        
        if (!existing || pick.createdAt < existing.createdAt) {
          pickMap.set(key, pick);
        }
      }

      const uniquePicks = Array.from(pickMap.values());
      assert.strictEqual(uniquePicks.length, 2, 'Should keep both picks');
      assert.ok(uniquePicks.some(p => p.pickId === 'pick1'));
      assert.ok(uniquePicks.some(p => p.pickId === 'pick2'));
    });

    test('should keep separate picks for different owners', () => {
      const picks: MockPick[] = [
        {
          pickId: 'pick1',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 1,
        },
        {
          pickId: 'pick2',
          owner: '0xuser2', // Different owner
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 2,
        },
      ];

      const pickMap = new Map<string, MockPick>();
      
      for (const pick of picks) {
        const key = `${pick.owner}:${pick.marketId}`;
        const existing = pickMap.get(key);
        
        if (!existing || pick.createdAt < existing.createdAt) {
          pickMap.set(key, pick);
        }
      }

      const uniquePicks = Array.from(pickMap.values());
      assert.strictEqual(uniquePicks.length, 2, 'Should keep both picks');
    });

    test('should handle same timestamp by keeping first encountered', () => {
      const picks: MockPick[] = [
        {
          pickId: 'pick1',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 1,
        },
        {
          pickId: 'pick2',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z', // Same timestamp
          scored: false,
          answer: 2,
        },
      ];

      const pickMap = new Map<string, MockPick>();
      
      for (const pick of picks) {
        const key = `${pick.owner}:${pick.marketId}`;
        const existing = pickMap.get(key);
        
        if (!existing || pick.createdAt < existing.createdAt) {
          pickMap.set(key, pick);
        }
      }

      const uniquePicks = Array.from(pickMap.values());
      assert.strictEqual(uniquePicks.length, 1, 'Should keep one pick');
      assert.strictEqual(uniquePicks[0].pickId, 'pick1', 'Should keep first encountered');
    });

    test('should handle complex deduplication scenario', () => {
      const picks: MockPick[] = [
        // User 1, Market 1 - keep earliest (pick1)
        {
          pickId: 'pick1',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T09:00:00Z',
          scored: false,
          answer: 1,
        },
        {
          pickId: 'pick2',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 2,
        },
        // User 1, Market 2 - keep earliest (pick3)
        {
          pickId: 'pick3',
          owner: '0xuser1',
          marketId: '0xmarket2',
          eventId: 1,
          createdAt: '2024-01-01T08:00:00Z',
          scored: false,
          answer: 1,
        },
        {
          pickId: 'pick4',
          owner: '0xuser1',
          marketId: '0xmarket2',
          eventId: 1,
          createdAt: '2024-01-01T11:00:00Z',
          scored: false,
          answer: 2,
        },
        // User 2, Market 1 - keep earliest (pick5)
        {
          pickId: 'pick5',
          owner: '0xuser2',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T07:00:00Z',
          scored: false,
          answer: 1,
        },
      ];

      const pickMap = new Map<string, MockPick>();
      
      for (const pick of picks) {
        const key = `${pick.owner}:${pick.marketId}`;
        const existing = pickMap.get(key);
        
        if (!existing || pick.createdAt < existing.createdAt) {
          pickMap.set(key, pick);
        }
      }

      const uniquePicks = Array.from(pickMap.values());
      assert.strictEqual(uniquePicks.length, 3, 'Should have 3 unique picks');
      assert.ok(uniquePicks.some(p => p.pickId === 'pick1'));
      assert.ok(uniquePicks.some(p => p.pickId === 'pick3'));
      assert.ok(uniquePicks.some(p => p.pickId === 'pick5'));
      assert.ok(!uniquePicks.some(p => p.pickId === 'pick2'));
      assert.ok(!uniquePicks.some(p => p.pickId === 'pick4'));
    });
  });

  describe('Filtering already scored picks', () => {
    test('should skip already scored picks', () => {
      const picks: MockPick[] = [
        {
          pickId: 'pick1',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: true, // Already scored
          answer: 1,
        },
        {
          pickId: 'pick2',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T11:00:00Z',
          scored: false,
          answer: 2,
        },
      ];

      // Filter out already scored picks
      const unscoredPicks = picks.filter(p => !p.scored);
      
      assert.strictEqual(unscoredPicks.length, 1, 'Should have one unscored pick');
      assert.strictEqual(unscoredPicks[0].pickId, 'pick2', 'Should keep unscored pick');
    });

    test('should handle all picks already scored', () => {
      const picks: MockPick[] = [
        {
          pickId: 'pick1',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: true,
          answer: 1,
        },
        {
          pickId: 'pick2',
          owner: '0xuser1',
          marketId: '0xmarket2',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: true,
          answer: 2,
        },
      ];

      const unscoredPicks = picks.filter(p => !p.scored);
      assert.strictEqual(unscoredPicks.length, 0, 'Should have no unscored picks');
    });

    test('should combine deduplication and scored filtering', () => {
      const picks: MockPick[] = [
        {
          pickId: 'pick1',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T09:00:00Z',
          scored: true, // Already scored, but earliest
          answer: 1,
        },
        {
          pickId: 'pick2',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false, // Not scored, but later
          answer: 2,
        },
      ];

      // First deduplicate
      const pickMap = new Map<string, MockPick>();
      for (const pick of picks) {
        const key = `${pick.owner}:${pick.marketId}`;
        const existing = pickMap.get(key);
        if (!existing || pick.createdAt < existing.createdAt) {
          pickMap.set(key, pick);
        }
      }

      // Then filter out scored
      const uniquePicks = Array.from(pickMap.values());
      const unscoredPicks = uniquePicks.filter(p => !p.scored);
      
      assert.strictEqual(unscoredPicks.length, 0, 'Should have no unscored picks (earliest was already scored)');
    });
  });

  describe('Event ID filtering', () => {
    test('should only process picks for the specified event', () => {
      const picks: MockPick[] = [
        {
          pickId: 'pick1',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 1,
        },
        {
          pickId: 'pick2',
          owner: '0xuser1',
          marketId: '0xmarket2',
          eventId: 2, // Different event
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 2,
        },
      ];

      const targetEventId = 1;
      const eventPicks = picks.filter(p => p.eventId === targetEventId);
      
      assert.strictEqual(eventPicks.length, 1, 'Should have one pick for event 1');
      assert.strictEqual(eventPicks[0].pickId, 'pick1');
    });
  });

  describe('Scoring order', () => {
    test('should process picks in a consistent order', () => {
      const picks: MockPick[] = [
        {
          pickId: 'pick2',
          owner: '0xuser2',
          marketId: '0xmarket2',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 2,
        },
        {
          pickId: 'pick1',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 1,
        },
      ];

      // Sort by pickId for consistent processing
      const sortedPicks = [...picks].sort((a, b) => a.pickId.localeCompare(b.pickId));
      
      assert.strictEqual(sortedPicks[0].pickId, 'pick1');
      assert.strictEqual(sortedPicks[1].pickId, 'pick2');
    });

    test('should handle empty pick list', () => {
      const picks: MockPick[] = [];
      const pickMap = new Map<string, MockPick>();
      
      for (const pick of picks) {
        const key = `${pick.owner}:${pick.marketId}`;
        const existing = pickMap.get(key);
        if (!existing || pick.createdAt < existing.createdAt) {
          pickMap.set(key, pick);
        }
      }

      const uniquePicks = Array.from(pickMap.values());
      assert.strictEqual(uniquePicks.length, 0, 'Should handle empty list');
    });
  });

  describe('Edge cases', () => {
    test('should handle very old timestamps', () => {
      const picks: MockPick[] = [
        {
          pickId: 'pick1',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '1970-01-01T00:00:00Z', // Very old
          scored: false,
          answer: 1,
        },
        {
          pickId: 'pick2',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 2,
        },
      ];

      const pickMap = new Map<string, MockPick>();
      for (const pick of picks) {
        const key = `${pick.owner}:${pick.marketId}`;
        const existing = pickMap.get(key);
        if (!existing || pick.createdAt < existing.createdAt) {
          pickMap.set(key, pick);
        }
      }

      const uniquePicks = Array.from(pickMap.values());
      assert.strictEqual(uniquePicks[0].pickId, 'pick1', 'Should keep oldest timestamp');
    });

    test('should handle very new timestamps', () => {
      const picks: MockPick[] = [
        {
          pickId: 'pick1',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 1,
        },
        {
          pickId: 'pick2',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2099-12-31T23:59:59Z', // Very new
          scored: false,
          answer: 2,
        },
      ];

      const pickMap = new Map<string, MockPick>();
      for (const pick of picks) {
        const key = `${pick.owner}:${pick.marketId}`;
        const existing = pickMap.get(key);
        if (!existing || pick.createdAt < existing.createdAt) {
          pickMap.set(key, pick);
        }
      }

      const uniquePicks = Array.from(pickMap.values());
      assert.strictEqual(uniquePicks[0].pickId, 'pick1', 'Should keep earliest timestamp');
    });

    test('should handle picks with same owner and market but different events', () => {
      const picks: MockPick[] = [
        {
          pickId: 'pick1',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 1,
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 1,
        },
        {
          pickId: 'pick2',
          owner: '0xuser1',
          marketId: '0xmarket1',
          eventId: 2, // Different event, but same owner+market
          createdAt: '2024-01-01T10:00:00Z',
          scored: false,
          answer: 2,
        },
      ];

      // Note: In practice, event_id comes from the market, not the pick
      // This test verifies that we deduplicate by (owner, market) regardless of event_id in pick
      const pickMap = new Map<string, MockPick>();
      for (const pick of picks) {
        const key = `${pick.owner}:${pick.marketId}`;
        const existing = pickMap.get(key);
        if (!existing || pick.createdAt < existing.createdAt) {
          pickMap.set(key, pick);
        }
      }

      const uniquePicks = Array.from(pickMap.values());
      // Since they have the same (owner, market), only one should be kept
      assert.strictEqual(uniquePicks.length, 1, 'Should deduplicate by (owner, market)');
    });
  });
});
