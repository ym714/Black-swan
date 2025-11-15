/**
 * Create winner markets from config/markets.winner.json
 * Each market represents a fight with two fighters
 */

import { TransactionBlock } from '@mysten/sui.js/transactions';
import { signAndExecuteTransaction, waitForTransaction } from '../client/index';
import { PACKAGE_ID, MODULE_NAME, readMarketConfig, validateConfig } from '../config/config';

interface WinnerMarketConfig {
  event_id: number;
  fighter1: string;
  fighter2: string;
  description?: string;
}

async function createWinnerMarkets() {
  try {
    validateConfig();
    
    if (!PACKAGE_ID) {
      throw new Error('PACKAGE_ID environment variable is required');
    }

    console.log('Reading winner markets configuration...');
    const markets = readMarketConfig('markets.winner.json') as WinnerMarketConfig[];
    
    if (!Array.isArray(markets) || markets.length === 0) {
      throw new Error('Invalid or empty markets configuration');
    }

    console.log(`Found ${markets.length} winner markets to create\n`);

    // Get admin cap - in practice, you'd need to pass this or get it from owned objects
    const ADMIN_CAP_ID = process.env.ADMIN_CAP_ID;
    if (!ADMIN_CAP_ID) {
      throw new Error('ADMIN_CAP_ID environment variable is required');
    }

    const createdMarkets: Array<{ config: WinnerMarketConfig; marketId: string }> = [];

    for (let i = 0; i < markets.length; i++) {
      const market = markets[i];
      
      console.log(`Creating market ${i + 1}/${markets.length}:`);
      console.log(`  Event ID: ${market.event_id}`);
      console.log(`  ${market.fighter1} vs ${market.fighter2}`);
      if (market.description) {
        console.log(`  Description: ${market.description}`);
      }

      const tx = new TransactionBlock();

      // Call create_market
      // Note: The current Move implementation only takes event_id
      // If you need to store fighter names, question, options, etc., you'll need to:
      // 1. Extend the Market struct in Move, or
      // 2. Store metadata off-chain (IPFS, database)
      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::create_market`,
        arguments: [
          tx.object(ADMIN_CAP_ID), // AdminCap
          tx.pure(market.event_id, 'u64'), // event_id
        ],
      });

      try {
        const digest = await signAndExecuteTransaction(tx);
        console.log(`  Transaction: ${digest}`);
        
        // Wait for transaction to complete
        await waitForTransaction(digest);
        
        // Get the created market object ID from transaction effects
        // In practice, you'd parse the transaction result to get the created object
        const { suiClient } = await import('../client/index');
        const result = await suiClient.getTransactionBlock({
          digest,
          options: {
            showObjectChanges: true,
            showEffects: true,
          },
        });
        
        // Find the created Market object
        const createdObject = result.objectChanges?.find(
          change => change.type === 'created' && change.objectType?.includes('Market')
        );
        
        if (createdObject && 'objectId' in createdObject) {
          const marketId = createdObject.objectId;
          createdMarkets.push({ config: market, marketId });
          console.log(`  ✓ Market created: ${marketId}\n`);
        } else {
          console.log(`  ⚠ Market created but ID not found in transaction\n`);
        }
      } catch (error) {
        console.error(`  ✗ Failed to create market: ${error}\n`);
        throw error;
      }
    }

    console.log('\n=== Summary ===');
    console.log(`Successfully created ${createdMarkets.length} winner markets:\n`);
    createdMarkets.forEach((m, i) => {
      console.log(`${i + 1}. ${m.config.fighter1} vs ${m.config.fighter2}`);
      console.log(`   Market ID: ${m.marketId}\n`);
    });

    console.log('\n=== Market IDs (for resolveMarkets.ts) ===');
    console.log(JSON.stringify(
      createdMarkets.map(m => ({ market_id: m.marketId, fighter1: m.config.fighter1, fighter2: m.config.fighter2 })),
      null,
      2
    ));

    // Save market IDs to a file for frontend use
    const fs = await import('fs');
    const path = await import('path');
    const { fileURLToPath } = await import('url');
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const outputPath = path.join(__dirname, '..', '..', '..', 'web', 'public', 'config', 'markets.winner.ids.json');
    const marketIdsData = createdMarkets.map(m => ({
      ...m.config,
      object_id: m.marketId, // Add the actual Sui object ID
    }));
    
    fs.writeFileSync(outputPath, JSON.stringify(marketIdsData, null, 2));
    console.log(`\n✓ Market IDs saved to: ${outputPath}`);

  } catch (error) {
    console.error('Error creating winner markets:', error);
    process.exit(1);
  }
}

createWinnerMarkets();

