/**
 * Score picks for an event
 * 
 * Policy:
 * - For each (event_id, passport, market) combination, find the UserPick
 * - If multiple UserPick exist for the same (owner, market), only score the earliest one
 * - Call score_pick_for_event for each valid pick
 */

import { TransactionBlock } from '@mysten/sui.js/transactions';
import { signAndExecuteTransaction, waitForTransaction, suiClient } from '../client/index';
import { PACKAGE_ID, MODULE_NAME, GLOBAL_STATE_ID, validateConfig } from '../config/config';

interface PickToScore {
  pickId: string;
  passportId: string;
  marketId: string;
  eventId: number;
  owner: string;
  answer: number;
  createdAt: string; // Transaction digest when pick was created
}

async function scorePicks() {
  try {
    validateConfig();
    
    if (!PACKAGE_ID || !GLOBAL_STATE_ID) {
      throw new Error('PACKAGE_ID and GLOBAL_STATE_ID environment variables are required');
    }

    const ADMIN_CAP_ID = process.env.ADMIN_CAP_ID;
    if (!ADMIN_CAP_ID) {
      throw new Error('ADMIN_CAP_ID environment variable is required');
    }

    const eventId = parseInt(process.argv[2] || '1');
    console.log(`Scoring picks for event ${eventId}...\n`);

    // Get admin cap
    console.log('Fetching UserPick objects...');
    
    // Strategy: Query for all UserPick objects
    // In practice, you might use an indexer or paginate through all objects
    // For now, we'll query owned objects (but this only gets picks owned by specific addresses)
    // A better approach would be to use dynamic fields or an indexer
    
    // Alternative: Query all UserPick objects by type
    // Note: This is a simplified approach - in production you'd use an indexer
    console.log('Note: This script requires an indexer or manual input of pick IDs.');
    console.log('For now, we\'ll demonstrate the scoring logic.\n');

    // Mock data structure for demonstration
    // In practice, you would:
    // 1. Query an indexer for all UserPick objects
    // 2. Filter by event_id (via market.event_id)
    // 3. Group by (passport, market) and take earliest
    
    const picksToScore: PickToScore[] = [];
    
    // TODO: Replace with actual indexer query
    // Example query structure:
    /*
    const allPicks = await indexer.queryObjects({
      filter: { StructType: `${PACKAGE_ID}::${MODULE_NAME}::UserPick` },
    });
    
    // Process picks
    for (const pickObj of allPicks) {
      const pick = pickObj.data as UserPick;
      const market = await suiClient.getObject({ id: pick.market });
      
      if (market.data?.content && 'fields' in market.data.content) {
        const marketFields = market.data.content.fields as any;
        if (marketFields.event_id === eventId.toString() && marketFields.resolved) {
          picksToScore.push({
            pickId: pick.id,
            passportId: await getPassportIdForOwner(pick.owner),
            marketId: pick.market,
            eventId: parseInt(marketFields.event_id),
            owner: pick.owner,
            answer: pick.answer,
            createdAt: pickObj.createdAt, // From indexer
          });
        }
      }
    }
    */

    // For demonstration, we'll show the logic:
    console.log('Scoring policy:');
    console.log('- Only score picks for resolved markets');
    console.log('- Only score picks that haven\'t been scored yet (pick.scored === false)');
    console.log('- If multiple picks exist for same (owner, market), score only the earliest');
    console.log('- Match event_id between market and the event being scored\n');

    if (picksToScore.length === 0) {
      console.log('No picks found to score.');
      console.log('\nTo use this script:');
      console.log('1. Set up an indexer (e.g., Sui Indexer)');
      console.log('2. Query all UserPick objects');
      console.log('3. Filter by event_id and resolved markets');
      console.log('4. Group by (owner, market) and take earliest');
      console.log('5. Call score_pick_for_event for each');
      return;
    }

    // Group picks by (owner, market) and keep only the earliest
    const pickMap = new Map<string, PickToScore>();
    
    for (const pick of picksToScore) {
      const key = `${pick.owner}:${pick.marketId}`;
      const existing = pickMap.get(key);
      
      if (!existing || pick.createdAt < existing.createdAt) {
        pickMap.set(key, pick);
      }
    }

    const uniquePicks = Array.from(pickMap.values());
    console.log(`Found ${uniquePicks.length} unique picks to score (after deduplication)\n`);

    // Verify markets are resolved before scoring
    const resolvedMarkets = new Set<string>();
    for (const pick of uniquePicks) {
      try {
        const market = await suiClient.getObject({
          id: pick.marketId,
          options: { showContent: true },
        });

        if (market.data?.content && 'fields' in market.data.content) {
          const fields = market.data.content.fields as any;
          if (fields.resolved === true) {
            resolvedMarkets.add(pick.marketId);
          } else {
            console.log(`⚠ Skipping pick ${pick.pickId}: market ${pick.marketId} not resolved`);
          }
        }
      } catch (error) {
        console.error(`Error checking market ${pick.marketId}: ${error}`);
      }
    }

    const validPicks = uniquePicks.filter(p => resolvedMarkets.has(p.marketId));
    console.log(`Found ${validPicks.length} picks with resolved markets\n`);

    // Score each pick
    let scoredCount = 0;
    for (let i = 0; i < validPicks.length; i++) {
      const pick = validPicks[i];
      
      console.log(`Scoring pick ${i + 1}/${validPicks.length}:`);
      console.log(`  Pick ID: ${pick.pickId}`);
      console.log(`  Market ID: ${pick.marketId}`);
      console.log(`  Owner: ${pick.owner}`);

      // Check if already scored
      try {
        const pickObj = await suiClient.getObject({
          id: pick.pickId,
          options: { showContent: true },
        });

        if (pickObj.data?.content && 'fields' in pickObj.data.content) {
          const fields = pickObj.data.content.fields as any;
          if (fields.scored === true) {
            console.log(`  ⚠ Already scored, skipping...\n`);
            continue;
          }
        }
      } catch (error) {
        console.error(`  ✗ Error checking pick: ${error}\n`);
        continue;
      }

      const tx = new TransactionBlock();

      // Get market object for the call
      const marketObj = tx.object(pick.marketId);
      const pickObj = tx.object(pick.pickId);

      // Call score_pick_for_event
      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::score_pick_for_event`,
        arguments: [
          tx.object(ADMIN_CAP_ID), // AdminCap
          pickObj, // UserPick (mutable)
          marketObj, // Market (reference)
          tx.pure(eventId, 'u64'), // event_id
          tx.object(GLOBAL_STATE_ID), // GlobalState (mutable)
        ],
      });

      try {
        const digest = await signAndExecuteTransaction(tx);
        console.log(`  Transaction: ${digest}`);
        
        await waitForTransaction(digest);
        
        scoredCount++;
        console.log(`  ✓ Pick scored\n`);
      } catch (error) {
        console.error(`  ✗ Failed to score pick: ${error}\n`);
        // Continue with next pick instead of failing completely
      }
    }

    console.log('\n=== Summary ===');
    console.log(`Successfully scored ${scoredCount} picks`);

  } catch (error) {
    console.error('Error scoring picks:', error);
    process.exit(1);
  }
}

scorePicks();

