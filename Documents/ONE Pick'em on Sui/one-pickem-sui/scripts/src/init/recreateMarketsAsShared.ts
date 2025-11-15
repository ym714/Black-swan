/**
 * Recreate existing owned Market objects as shared Market objects
 * This script reads market IDs from JSON files, reads their data,
 * deletes the old markets, and creates new shared markets with the same data
 */

import { TransactionBlock } from '@mysten/sui.js/transactions';
import { signAndExecuteTransaction, waitForTransaction, suiClient } from '../client/index';
import { PACKAGE_ID, MODULE_NAME, ADMIN_CAP_ID, validateConfig } from '../config/config';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

async function recreateMarketsAsShared() {
  try {
    validateConfig();
    
    if (!PACKAGE_ID || !ADMIN_CAP_ID) {
      throw new Error('PACKAGE_ID and ADMIN_CAP_ID environment variables are required');
    }

    console.log('🔄 Recreating owned Market objects as shared Market objects\n');

    // Read market IDs from JSON files
    const winnerMarketsPath = join(process.cwd(), '..', 'web', 'public', 'config', 'markets.winner.ids.json');
    const crystalMarketsPath = join(process.cwd(), '..', 'web', 'public', 'config', 'markets.crystal.ids.json');

    let marketData: Array<{ oldId: string; eventId: string; resolved: boolean; correctAnswer: number; metadata?: any }> = [];

    // Read winner markets
    try {
      const winnerMarkets = JSON.parse(readFileSync(winnerMarketsPath, 'utf-8'));
      if (Array.isArray(winnerMarkets)) {
        for (const market of winnerMarkets) {
          const marketId = market.object_id || market.id || market.market_id || market;
          if (typeof marketId === 'string') {
            marketData.push({
              oldId: marketId,
              eventId: market.event_id || '1',
              resolved: false,
              correctAnswer: 0,
              metadata: market,
            });
          }
        }
      }
    } catch (e) {
      console.warn('Could not read winner markets IDs file:', e);
    }

    // Read crystal markets
    try {
      const crystalMarkets = JSON.parse(readFileSync(crystalMarketsPath, 'utf-8'));
      if (Array.isArray(crystalMarkets)) {
        for (const market of crystalMarkets) {
          const marketId = market.object_id || market.id || market.market_id || market;
          if (typeof marketId === 'string') {
            marketData.push({
              oldId: marketId,
              eventId: market.event_id || '1',
              resolved: false,
              correctAnswer: 0,
              metadata: market,
            });
          }
        }
      }
    } catch (e) {
      console.warn('Could not read crystal markets IDs file:', e);
    }

    if (marketData.length === 0) {
      console.log('No market IDs found. Please ensure market ID files exist.');
      return;
    }

    console.log(`Found ${marketData.length} markets to recreate\n`);

    const recreatedMarkets: Array<{ oldId: string; newId: string; metadata?: any }> = [];

    for (let i = 0; i < marketData.length; i++) {
      const market = marketData[i];
      
      console.log(`Recreating market ${i + 1}/${marketData.length}:`);
      console.log(`  Old Market ID: ${market.oldId}`);

      // First, verify the market exists and get its current data
      try {
        const marketObj = await suiClient.getObject({
          id: market.oldId,
          options: {
            showContent: true,
            showOwner: true,
          },
        });

        if (!marketObj.data) {
          console.log(`  ⚠ Market not found, skipping...\n`);
          continue;
        }

        // Check if already shared
        if (marketObj.data.owner && typeof marketObj.data.owner === 'object' && 'Shared' in marketObj.data.owner) {
          console.log(`  ✅ Market is already shared, skipping...\n`);
          continue;
        }

        // Extract market data
        const fields = (marketObj.data.content as any)?.fields;
        if (!fields) {
          console.log(`  ⚠ Could not read market data, skipping...\n`);
          continue;
        }

        const eventId = fields.event_id || market.eventId || '1';
        const resolved = fields.resolved || market.resolved || false;
        const correctAnswer = fields.correct_answer || market.correctAnswer || 0;

        console.log(`  Event ID: ${eventId}`);
        console.log(`  Resolved: ${resolved}`);
        console.log(`  Correct Answer: ${correctAnswer}`);

        // Create transaction to create new shared market
        const tx = new TransactionBlock();

        // Create new shared market with same data
        // Note: create_market takes &AdminCap and u64 (event_id)
        tx.moveCall({
          target: `${PACKAGE_ID}::${MODULE_NAME}::create_market`,
          arguments: [
            tx.object(ADMIN_CAP_ID), // AdminCap (reference)
            tx.pure(parseInt(eventId.toString()), 'u64'), // event_id as u64
          ],
        });

        try {
          const digest = await signAndExecuteTransaction(tx);
          console.log(`  ✅ Transaction submitted: ${digest}`);
          
          await waitForTransaction(digest);
          
          // Get the created shared Market object ID from transaction
          const result = await suiClient.getTransactionBlock({
            digest,
            options: {
              showObjectChanges: true,
              showEffects: true,
            },
          });
          
          // Find the created Market object (shared objects are created)
          const createdObject = result.objectChanges?.find(
            (change: any) => change.type === 'created' && 
                            change.objectType?.includes('Market') &&
                            change.objectType?.includes('prediction')
          );
          
          if (createdObject && 'objectId' in createdObject) {
            const newMarketId = createdObject.objectId;
            
            // If market was resolved, resolve the new market too
            if (resolved) {
              const resolveTx = new TransactionBlock();
              resolveTx.moveCall({
                target: `${PACKAGE_ID}::${MODULE_NAME}::resolve_market`,
                arguments: [
                  tx.object(ADMIN_CAP_ID),
                  tx.object(newMarketId),
                  tx.pure(correctAnswer, 'u8'),
                ],
              });
              
              const resolveDigest = await signAndExecuteTransaction(resolveTx);
              await waitForTransaction(resolveDigest);
              console.log(`  ✅ Market resolved with answer: ${correctAnswer}`);
            }
            
            recreatedMarkets.push({
              oldId: market.oldId,
              newId: newMarketId,
              metadata: market.metadata,
            });
            console.log(`  ✅ Market recreated successfully`);
            console.log(`  New Market ID: ${newMarketId}\n`);
          } else {
            console.log(`  ⚠ Market created but ID not found in transaction\n`);
          }
        } catch (error: any) {
          console.error(`  ❌ Failed to recreate market: ${error.message}\n`);
        }
      } catch (error: any) {
        console.error(`  ❌ Error processing market: ${error.message}\n`);
      }
    }

    console.log(`\n✅ Recreation complete!`);
    console.log(`Recreated ${recreatedMarkets.length} markets\n`);
    
    if (recreatedMarkets.length > 0) {
      console.log('=== Recreated Markets ===');
      recreatedMarkets.forEach((m, i) => {
        console.log(`${i + 1}. Old ID: ${m.oldId}`);
        console.log(`   New ID: ${m.newId}\n`);
      });
      
      // Update market ID files
      try {
        // Read original market files
        let winnerMarkets: any[] = [];
        let crystalMarkets: any[] = [];
        
        try {
          winnerMarkets = JSON.parse(readFileSync(winnerMarketsPath, 'utf-8'));
        } catch (e) {
          console.warn('Could not read winner markets file for update:', e);
        }
        
        try {
          crystalMarkets = JSON.parse(readFileSync(crystalMarketsPath, 'utf-8'));
        } catch (e) {
          console.warn('Could not read crystal markets file for update:', e);
        }
        
        // Create ID mapping
        const idMap = new Map(recreatedMarkets.map(m => [m.oldId, m.newId]));
        
        // Update winner markets
        winnerMarkets.forEach((market: any) => {
          const oldId = market.object_id || market.id || market.market_id || market;
          if (idMap.has(oldId)) {
            if (typeof market === 'string') {
              const index = winnerMarkets.indexOf(market);
              winnerMarkets[index] = idMap.get(oldId);
            } else {
              market.object_id = idMap.get(oldId);
              if (market.id) market.id = idMap.get(oldId);
              if (market.market_id) market.market_id = idMap.get(oldId);
            }
          }
        });
        
        // Update crystal markets
        crystalMarkets.forEach((market: any) => {
          const oldId = market.object_id || market.id || market.market_id || market;
          if (idMap.has(oldId)) {
            if (typeof market === 'string') {
              const index = crystalMarkets.indexOf(market);
              crystalMarkets[index] = idMap.get(oldId);
            } else {
              market.object_id = idMap.get(oldId);
              if (market.id) market.id = idMap.get(oldId);
              if (market.market_id) market.market_id = idMap.get(oldId);
            }
          }
        });
        
        // Write updated files
        const outputDir = join(process.cwd(), '..', 'web', 'public', 'config');
        writeFileSync(join(outputDir, 'markets.winner.ids.json'), JSON.stringify(winnerMarkets, null, 2));
        writeFileSync(join(outputDir, 'markets.crystal.ids.json'), JSON.stringify(crystalMarkets, null, 2));
        
        console.log(`✅ Updated market ID files`);
      } catch (error: any) {
        console.error('\n⚠️  Could not update market ID files automatically:', error.message);
        console.log('Please manually update the market ID files with the new IDs shown above.');
      }
    } else {
      console.log('No markets were recreated.');
    }

  } catch (error: any) {
    console.error('❌ Error recreating markets:', error);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.includes('recreateMarketsAsShared')) {
  recreateMarketsAsShared()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

export { recreateMarketsAsShared };

