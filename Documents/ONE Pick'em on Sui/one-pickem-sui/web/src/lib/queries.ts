import { suiClient } from './suiClient';
import { PACKAGE_ID, CONFIG_ID } from './config';
import type { Event, Market, FanPassport, UserPick, Config, GlobalState, AchievementNFT, PassportNFT } from './types';

// Fetch GlobalState to get Config
export async function fetchGlobalState(): Promise<GlobalState | null> {
  try {
    // Note: In practice, you'd need to know the GlobalState object ID
    // For now, we'll fetch Config directly if CONFIG_ID is provided
    if (!CONFIG_ID) {
      console.warn('CONFIG_ID not set, cannot fetch GlobalState');
      return null;
    }

    const object = await suiClient.getObject({
      id: CONFIG_ID,
      options: {
        showContent: true,
        showType: true,
      },
    });

    if (object.data?.content && 'fields' in object.data.content) {
      const fields = object.data.content.fields as any;
      return {
        id: object.data.objectId,
        config: {
          id: fields.id?.id || fields.id,
          version: fields.version || '0',
        },
        fan_registry: {
          id: '', // Would need to fetch separately
        },
      };
    }

    return null;
  } catch (error) {
    console.error('Error fetching GlobalState:', error);
    return null;
  }
}

// Fetch Config
export async function fetchConfig(): Promise<Config | null> {
  if (!CONFIG_ID) return null;

  try {
    const object = await suiClient.getObject({
      id: CONFIG_ID,
      options: {
        showContent: true,
      },
    });

    if (object.data?.content && 'fields' in object.data.content) {
      const fields = object.data.content.fields as any;
      return {
        id: object.data.objectId,
        version: fields.version || '0',
      };
    }

    return null;
  } catch (error) {
    console.error('Error fetching Config:', error);
    return null;
  }
}

// Fetch Event by event_id
export async function fetchEvent(eventId: string): Promise<Event | null> {
  try {
    // Note: Event objects are owned objects created by admin
    // In development, Event objects may not exist on-chain
    // For now, return a mock Event object based on eventId
    // In production, you would need to track Event object IDs or use an indexer
    
    // Return a mock Event object for development
    // This allows the app to work without requiring Event objects to be created on-chain
    return {
      id: `event-${eventId}`, // Mock ID
      event_id: eventId,
    };
  } catch (error) {
    console.error('Error fetching Event:', error);
    return null;
  }
}

// Fetch all Markets for an event
export async function fetchMarkets(eventId: string): Promise<Market[]> {
  const markets: Market[] = [];
  let hasValidWinnerMarkets = false;
  let hasValidCrystalMarkets = false;
  
  try {
    // First, try to load markets with actual object IDs from IDs files
    try {
      const winnerIdsResponse = await fetch('/config/markets.winner.ids.json');
      const crystalIdsResponse = await fetch('/config/markets.crystal.ids.json');
      
      // Check if files exist and are valid JSON
      let winnerIdsData: any[] = [];
      let crystalIdsData: any[] = [];
      
      if (winnerIdsResponse.ok) {
        const contentType = winnerIdsResponse.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          try {
            winnerIdsData = await winnerIdsResponse.json();
          } catch (e) {
            console.warn('Failed to parse winner IDs file as JSON:', e);
          }
        }
      }
      
      if (crystalIdsResponse.ok) {
        const contentType = crystalIdsResponse.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          try {
            crystalIdsData = await crystalIdsResponse.json();
          } catch (e) {
            console.warn('Failed to parse crystal IDs file as JSON:', e);
          }
        }
      }
      
      // Process winner markets with object IDs
      if (winnerIdsData.length > 0) {
        winnerIdsData.forEach((market: any) => {
          if (market.event_id?.toString() === eventId || market.event_id === parseInt(eventId)) {
            // Validate that object_id is a valid Sui object ID
            if (market.object_id && market.object_id.match(/^0x[a-fA-F0-9]{64}$/)) {
              hasValidWinnerMarkets = true;
              markets.push({
                id: market.object_id, // Use actual object ID
                event_id: market.event_id?.toString() || eventId,
                resolved: false,
                correct_answer: 0,
                market_type: 'winner',
                fighter1: market.fighter1,
                fighter2: market.fighter2,
                question: `Who will win: ${market.fighter1} vs ${market.fighter2}?`,
              });
            }
          }
        });
      }
      
      // Process crystal markets with object IDs
      if (crystalIdsData.length > 0) {
        crystalIdsData.forEach((market: any) => {
          if (market.event_id?.toString() === eventId || market.event_id === parseInt(eventId)) {
            // Validate that object_id is a valid Sui object ID
            if (market.object_id && market.object_id.match(/^0x[a-fA-F0-9]{64}$/)) {
              hasValidCrystalMarkets = true;
              markets.push({
                id: market.object_id, // Use actual object ID
                event_id: market.event_id?.toString() || eventId,
                resolved: false,
                correct_answer: 0,
                market_type: 'crystal',
                question: market.question,
                options: market.options,
              });
            }
          }
        });
      }
      
      // If we have valid markets from IDs files, return them
      // But if crystal markets are missing, we'll merge with fallback data below
      if (hasValidWinnerMarkets && hasValidCrystalMarkets && markets.length > 0) {
        console.log(`Loaded ${markets.length} markets with object IDs from IDs files`);
        return markets;
      }
    } catch (error) {
      // Silently fall back to config files if IDs files don't exist or can't be loaded
      // This is expected if markets haven't been created yet
    }

    // Fallback: Load markets from JSON config files (development mode)
    // These will have placeholder IDs that won't work for transactions
    const winnerMarketsResponse = await fetch('/config/markets.winner.json');
    const crystalMarketsResponse = await fetch('/config/markets.crystal.json');
    
    const winnerMarketsData = winnerMarketsResponse.ok ? await winnerMarketsResponse.json() : [];
    const crystalMarketsData = crystalMarketsResponse.ok ? await crystalMarketsResponse.json() : [];
    
    // Only add winner markets from config if we don't have valid ones from IDs
    if (!hasValidWinnerMarkets) {
      winnerMarketsData.forEach((market: any, index: number) => {
        markets.push({
          id: `winner-${eventId}-${index + 1}`, // Generate a unique ID (not a real object ID)
          event_id: market.event_id?.toString() || eventId,
          resolved: false,
          correct_answer: 0,
          market_type: 'winner',
          fighter1: market.fighter1,
          fighter2: market.fighter2,
          question: `Who will win: ${market.fighter1} vs ${market.fighter2}?`,
        });
      });
    }
    
    // Only add crystal markets from config if we don't have valid ones from IDs
    if (!hasValidCrystalMarkets) {
      crystalMarketsData.forEach((market: any, index: number) => {
        markets.push({
          id: `crystal-${eventId}-${index + 1}`, // Generate a unique ID (not a real object ID)
          event_id: market.event_id?.toString() || eventId,
          resolved: false,
          correct_answer: 0,
          market_type: 'crystal',
          question: market.question,
          options: market.options,
        });
      });
    }
    
    // Note: These markets have placeholder IDs and won't work for transactions
    // Markets must be created first using the init scripts to get actual object IDs
    
    return markets;
  } catch (error) {
    console.error('Error fetching Markets:', error);
    // Fallback: Return empty array if config files are not available
    return [];
  }
}

// Fetch Markets by type (winner or crystal)
// Note: This assumes markets are tagged somehow - you may need to add this to the Move struct
export async function fetchMarketsByType(
  eventId: string,
  type: 'winner' | 'crystal'
): Promise<Market[]> {
  const allMarkets = await fetchMarkets(eventId);
  return allMarkets.filter(m => m.market_type === type);
}

/**
 * Extract owner address from Sui object owner field
 * Handles AddressOwner, ObjectOwner, Shared, and Immutable types
 * 
 * @param owner - The owner field from a Sui object
 * @returns The owner address if it's an AddressOwner, null otherwise
 */
export function extractOwnerAddress(owner: any): string | null {
  if (!owner) return null;
  
  if (typeof owner === 'string') {
    // Direct string owner (shouldn't happen for owned objects, but handle it)
    return owner;
  }
  
  if (typeof owner === 'object') {
    // Handle Sui owner types: AddressOwner, ObjectOwner, Shared, Immutable
    if ('AddressOwner' in owner) {
      return owner.AddressOwner;
    } else if ('ObjectOwner' in owner) {
      // ObjectOwner means another object owns it, not an address
      return null;
    } else if ('Shared' in owner) {
      // Shared objects can be accessed by anyone, but have no single owner
      return null;
    } else if ('Immutable' in owner) {
      // Immutable objects have no owner
      return null;
    }
  }
  
  return null;
}

// Fetch user's FanPassport
export async function fetchFanPassport(address: string): Promise<FanPassport | null> {
  try {
    const objects = await suiClient.getOwnedObjects({
      owner: address,
      filter: {
        StructType: `${PACKAGE_ID}::prediction::FanPassport`,
      },
      options: {
        showContent: true,
        showOwner: true, // Get actual owner information
      },
    });

    if (objects.data.length > 0) {
      const obj = objects.data[0];
      
      // Verify the object is actually owned by the search address
      // getOwnedObjects returns objects owned by the specified address, but we should still verify
      const actualOwner = extractOwnerAddress(obj.data?.owner);
      
      if (!actualOwner) {
        // Could not extract owner address - this shouldn't happen for owned objects
        console.warn(`⚠️ Passport object ${obj.data.objectId} has invalid owner information:`, obj.data?.owner);
        return null;
      }
      
      // Verify owner matches the search address
      if (actualOwner.toLowerCase() !== address.toLowerCase()) {
        console.error(`❌ CRITICAL: Passport object ${obj.data.objectId} is owned by ${actualOwner}, not ${address}`);
        console.error('Passport owner:', actualOwner);
        console.error('Search address:', address);
        // Don't return passport if owner doesn't match
        return null;
      }
      
      if (obj.data?.content && 'fields' in obj.data.content) {
        const fields = obj.data.content.fields as any;
        // Use the address used for search as the owner, since we've verified it matches
        return {
          id: obj.data.objectId,
          owner: address, // Use search address as the actual owner
        };
      }
    }

    return null;
  } catch (error) {
    console.error('Error fetching FanPassport:', error);
    return null;
  }
}

// Fetch all UserPicks for a user
export async function fetchUserPicks(address: string): Promise<UserPick[]> {
  try {
    const objects = await suiClient.getOwnedObjects({
      owner: address,
      filter: {
        StructType: `${PACKAGE_ID}::prediction::UserPick`,
      },
      options: {
        showContent: true,
      },
    });

    const picks: UserPick[] = [];

    for (const obj of objects.data) {
      if (obj.data?.content && 'fields' in obj.data.content) {
        const fields = obj.data.content.fields as any;
        picks.push({
          id: obj.data.objectId,
          owner: fields.owner || address,
          market: fields.market || '',
          answer: fields.answer || 0,
          total_points: fields.total_points || '0',
          one_173_points: fields.one_173_points || '0',
          scored: fields.scored || false,
        });
      }
    }

    return picks;
  } catch (error) {
    console.error('Error fetching UserPicks:', error);
    return [];
  }
}

// Fetch UserPick for a specific market
export async function fetchUserPickForMarket(
  address: string,
  marketId: string
): Promise<UserPick | null> {
  const picks = await fetchUserPicks(address);
  return picks.find(p => p.market === marketId) || null;
}

// Compute dashboard statistics
export function computeDashboardStats(
  markets: Market[],
  picks: UserPick[]
): {
  total_winner: number;
  total_crystal: number;
  answered_winner: number;
  answered_crystal: number;
  current_points: number;
  one_173_points: number;
  resolved_winner: number;
  resolved_crystal: number;
  correct_winner: number;
  correct_crystal: number;
} {
  const winnerMarkets = markets.filter(m => m.market_type === 'winner');
  const crystalMarkets = markets.filter(m => m.market_type === 'crystal');

  // Debug: Log market IDs and pick market IDs to identify mismatches
  if (winnerMarkets.length > 0) {
    const marketIds = new Set(winnerMarkets.map(m => m.id));
    const pickMarketIds = new Set(picks.map(p => p.market));
    const unmatchedMarkets = winnerMarkets.filter(m => !pickMarketIds.has(m.id));
    const unmatchedPicks = picks.filter(p => p.market && !marketIds.has(p.market));
    
    if (unmatchedMarkets.length > 0) {
      console.log(`[computeDashboardStats] ${unmatchedMarkets.length} winner markets without picks:`, 
        unmatchedMarkets.map(m => ({ id: m.id, question: m.question })));
    }
    if (unmatchedPicks.length > 0) {
      console.log(`[computeDashboardStats] ${unmatchedPicks.length} picks without matching markets:`, 
        unmatchedPicks.map(p => ({ market: p.market })));
    }
    console.log(`[computeDashboardStats] Winner markets: ${winnerMarkets.length}, Picks: ${picks.length}, Matched: ${winnerMarkets.filter(m => pickMarketIds.has(m.id)).length}`);
  }

  const answeredWinner = winnerMarkets.filter(m =>
    picks.some(p => p.market === m.id)
  ).length;

  const answeredCrystal = crystalMarkets.filter(m =>
    picks.some(p => p.market === m.id)
  ).length;

  // Count resolved markets
  const resolvedWinner = winnerMarkets.filter(m => m.resolved).length;
  const resolvedCrystal = crystalMarkets.filter(m => m.resolved).length;

  // Count correct picks
  const correctWinner = winnerMarkets.filter(m => {
    if (!m.resolved) return false;
    const pick = picks.find(p => p.market === m.id);
    return pick && pick.answer === m.correct_answer;
  }).length;

  const correctCrystal = crystalMarkets.filter(m => {
    if (!m.resolved) return false;
    const pick = picks.find(p => p.market === m.id);
    return pick && pick.answer === m.correct_answer;
  }).length;

  const current_points = picks.reduce((sum, p) => sum + parseInt(p.total_points || '0'), 0);
  const one_173_points = picks.reduce((sum, p) => sum + parseInt(p.one_173_points || '0'), 0);

  return {
    total_winner: winnerMarkets.length,
    total_crystal: crystalMarkets.length,
    answered_winner: answeredWinner,
    answered_crystal: answeredCrystal,
    current_points,
    one_173_points,
    resolved_winner: resolvedWinner,
    resolved_crystal: resolvedCrystal,
    correct_winner: correctWinner,
    correct_crystal: correctCrystal,
  };
}

// Fetch user's Passport NFT
export async function fetchPassportNFT(address: string): Promise<PassportNFT | null> {
  try {
    const objects = await suiClient.getOwnedObjects({
      owner: address,
      filter: {
        StructType: `${PACKAGE_ID}::prediction::PassportNFT`,
      },
      options: {
        showContent: true,
      },
    });

    if (objects.data.length > 0 && objects.data[0].data?.content && 'fields' in objects.data[0].data.content) {
      const fields = objects.data[0].data.content.fields as any;
      
      // Convert vector<u8> to string if present
      let imageUrl: string | undefined;
      if (fields.image_url && Array.isArray(fields.image_url)) {
        imageUrl = new TextDecoder().decode(new Uint8Array(fields.image_url));
      }
      
      // Handle minted_at - it might be a number (epoch) or string
      let mintedAt = '0';
      if (fields.minted_at !== undefined) {
        if (typeof fields.minted_at === 'number') {
          mintedAt = fields.minted_at.toString();
        } else if (typeof fields.minted_at === 'string') {
          mintedAt = fields.minted_at;
        }
      }
      
      return {
        id: objects.data[0].data.objectId,
        owner: fields.owner || address,
        minted_at: mintedAt,
        image_url: imageUrl,
      };
    }

    return null;
  } catch (error) {
    console.error('Error fetching Passport NFT:', error);
    return null;
  }
}

// Fetch user's Achievement NFT
export async function fetchAchievementNFT(address: string): Promise<AchievementNFT | null> {
  try {
    const objects = await suiClient.getOwnedObjects({
      owner: address,
      filter: {
        StructType: `${PACKAGE_ID}::prediction::AchievementNFT`,
      },
      options: {
        showContent: true,
      },
    });

    if (objects.data.length > 0 && objects.data[0].data?.content && 'fields' in objects.data[0].data.content) {
      const fields = objects.data[0].data.content.fields as any;
      return {
        id: objects.data[0].data.objectId,
        owner: fields.owner || address,
        tier: fields.tier || 1,
        total_points: fields.total_points || '0',
        event_id: fields.event_id || '0',
        minted_at: fields.minted_at || '0',
      };
    }

    return null;
  } catch (error) {
    console.error('Error fetching Achievement NFT:', error);
    return null;
  }
}

// Check if all markets for an event are resolved
export function checkAllMarketsResolved(markets: Market[]): boolean {
  if (markets.length === 0) return false;
  return markets.every(m => m.resolved);
}

// Determine tier based on points
export function determineTier(points: number): number {
  if (points >= 100) return 5;
  if (points >= 75) return 4;
  if (points >= 50) return 3;
  if (points >= 25) return 2;
  return 1;
}
