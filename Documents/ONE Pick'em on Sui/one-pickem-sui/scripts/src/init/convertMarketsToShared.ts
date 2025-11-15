/**
 * Convert existing owned Market objects to shared Market objects
 * This script reads market IDs from JSON files and converts them to shared objects
 */

import { TransactionBlock } from '@mysten/sui.js/transactions';
import { signAndExecuteTransaction, waitForTransaction, suiClient } from '../client/index';
import { PACKAGE_ID, MODULE_NAME, ADMIN_CAP_ID, validateConfig } from '../config/config';
import { readFileSync } from 'fs';
import { join } from 'path';

interface MarketIdConfig {
  market_id: string;
}

async function convertMarketsToShared() {
  try {
    validateConfig();
    
    if (!PACKAGE_ID || !ADMIN_CAP_ID) {
      throw new Error('PACKAGE_ID and ADMIN_CAP_ID environment variables are required');
    }

    console.log('🔄 Converting owned Market objects to shared Market objects\n');

    // Read market IDs from JSON files
    const winnerMarketsPath = join(process.cwd(), '..', 'web', 'public', 'config', 'markets.winner.ids.json');
    const crystalMarketsPath = join(process.cwd(), '..', 'web', 'public', 'config', 'markets.crystal.ids.json');

    let marketIds: string[] = [];

    try {
      const winnerMarkets = JSON.parse(readFileSync(winnerMarketsPath, 'utf-8'));
      if (Array.isArray(winnerMarkets)) {
        marketIds.push(...winnerMarkets.map((m: any) => {
          // Handle different ID field names: object_id, id, market_id, or direct string
          if (typeof m === 'string') return m;
          return m.object_id || m.id || m.market_id || m;
        }).filter((id: any) => id && typeof id === 'string'));
      }
    } catch (e) {
      console.warn('Could not read winner markets IDs file:', e);
    }

    try {
      const crystalMarkets = JSON.parse(readFileSync(crystalMarketsPath, 'utf-8'));
      if (Array.isArray(crystalMarkets)) {
        marketIds.push(...crystalMarkets.map((m: any) => {
          // Handle different ID field names: object_id, id, market_id, or direct string
          if (typeof m === 'string') return m;
          return m.object_id || m.id || m.market_id || m;
        }).filter((id: any) => id && typeof id === 'string'));
      }
    } catch (e) {
      console.warn('Could not read crystal markets IDs file:', e);
    }

    if (marketIds.length === 0) {
      console.log('No market IDs found. Please ensure market ID files exist.');
      return;
    }

    console.log(`Found ${marketIds.length} markets to convert\n`);

    const convertedMarkets: Array<{ oldId: string; newId: string }> = [];

    for (let i = 0; i < marketIds.length; i++) {
      const marketId = marketIds[i];
      
      console.log(`Converting market ${i + 1}/${marketIds.length}:`);
      console.log(`  Market ID: ${marketId}`);

      // First, verify the market exists and get its data
      try {
        const marketObj = await suiClient.getObject({
          id: marketId,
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

        const eventId = fields.event_id || '1';
        const resolved = fields.resolved || false;
        const correctAnswer = fields.correct_answer || 0;

        console.log(`  Event ID: ${eventId}`);
        console.log(`  Resolved: ${resolved}`);
        console.log(`  Correct Answer: ${correctAnswer}`);

        // Create transaction to convert market
        const tx = new TransactionBlock();

        tx.moveCall({
          target: `${PACKAGE_ID}::${MODULE_NAME}::convert_market_to_shared`,
          arguments: [
            tx.object(ADMIN_CAP_ID),
            tx.object(marketId),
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
          
          // Find the created Market object (shared objects are created, not transferred)
          const createdObject = result.objectChanges?.find(
            (change: any) => change.type === 'created' && 
                            change.objectType?.includes('Market') &&
                            change.objectType?.includes('prediction')
          );
          
          if (createdObject && 'objectId' in createdObject) {
            const newMarketId = createdObject.objectId;
            convertedMarkets.push({
              oldId: marketId,
              newId: newMarketId,
            });
            console.log(`  ✅ Market converted successfully`);
            console.log(`  New Market ID: ${newMarketId}\n`);
          } else {
            // Fallback: try to find shared object in objectChanges
            const sharedObject = result.objectChanges?.find(
              (change: any) => change.type === 'published' || 
                              (change.type === 'created' && change.objectType?.includes('Market'))
            );
            
            if (sharedObject && 'objectId' in sharedObject) {
              const newMarketId = sharedObject.objectId;
              convertedMarkets.push({
                oldId: marketId,
                newId: newMarketId,
              });
              console.log(`  ✅ Market converted successfully`);
              console.log(`  New Market ID: ${newMarketId}\n`);
            } else {
              console.log(`  ⚠ Market converted but ID not found in transaction\n`);
              convertedMarkets.push({
                oldId: marketId,
                newId: 'UNKNOWN', // Will need manual update
              });
            }
          }
        } catch (error: any) {
          console.error(`  ❌ Failed to convert market: ${error.message}\n`);
        }
      } catch (error: any) {
        console.error(`  ❌ Error processing market: ${error.message}\n`);
      }
    }

    console.log(`\n✅ Conversion complete!`);
    console.log(`Converted ${convertedMarkets.length} markets\n`);
    
    if (convertedMarkets.length > 0) {
      console.log('=== Converted Markets ===');
      convertedMarkets.forEach((m, i) => {
        console.log(`${i + 1}. Old ID: ${m.oldId}`);
        console.log(`   New ID: ${m.newId}\n`);
      });
      
      // Save updated market IDs to files
      try {
        const fs = await import('fs');
        const path = await import('path');
        
        // Read original market files to preserve metadata
        let winnerMarkets: any[] = [];
        let crystalMarkets: any[] = [];
        
        try {
          const winnerData = JSON.parse(readFileSync(winnerMarketsPath, 'utf-8'));
          if (Array.isArray(winnerData)) {
            winnerMarkets = winnerData;
          }
        } catch (e) {
          console.warn('Could not read winner markets file for update:', e);
        }
        
        try {
          const crystalData = JSON.parse(readFileSync(crystalMarketsPath, 'utf-8'));
          if (Array.isArray(crystalData)) {
            crystalMarkets = crystalData;
          }
        } catch (e) {
          console.warn('Could not read crystal markets file for update:', e);
        }
        
        // Update market IDs in the arrays
        const idMap = new Map(convertedMarkets.map(m => [m.oldId, m.newId]));
        
        winnerMarkets.forEach((market: any) => {
          const oldId = market.id || market.market_id || market;
          if (idMap.has(oldId)) {
            if (typeof market === 'string') {
              // Replace string ID
              const index = winnerMarkets.indexOf(market);
              winnerMarkets[index] = idMap.get(oldId);
            } else {
              market.id = idMap.get(oldId);
              if (market.market_id) {
                market.market_id = idMap.get(oldId);
              }
            }
          }
        });
        
        crystalMarkets.forEach((market: any) => {
          const oldId = market.id || market.market_id || market;
          if (idMap.has(oldId)) {
            if (typeof market === 'string') {
              // Replace string ID
              const index = crystalMarkets.indexOf(market);
              crystalMarkets[index] = idMap.get(oldId);
            } else {
              market.id = idMap.get(oldId);
              if (market.market_id) {
                market.market_id = idMap.get(oldId);
              }
            }
          }
        });
        
        // Write updated files
        const outputDir = join(process.cwd(), '..', 'web', 'public', 'config');
        const winnerOutputPath = join(outputDir, 'markets.winner.ids.json');
        const crystalOutputPath = join(outputDir, 'markets.crystal.ids.json');
        
        fs.writeFileSync(winnerOutputPath, JSON.stringify(winnerMarkets, null, 2));
        console.log(`✅ Updated ${winnerOutputPath}`);
        
        fs.writeFileSync(crystalOutputPath, JSON.stringify(crystalMarkets, null, 2));
        console.log(`✅ Updated ${crystalOutputPath}`);
        
        console.log('\n✅ Market ID files updated successfully!');
      } catch (error: any) {
        console.error('\n⚠️  Could not update market ID files automatically:', error.message);
        console.log('Please manually update the market ID files with the new IDs shown above.');
      }
    } else {
      console.log('No markets were converted.');
    }

  } catch (error: any) {
    console.error('❌ Error converting markets:', error);
    process.exit(1);
  }
}

// Run if called directly
// Check if this is the main module in ES module context
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.includes('convertMarketsToShared')) {
  convertMarketsToShared()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

export { convertMarketsToShared };

