/**
 * Create crystal markets from config/markets.crystal.json
 * Each market represents a question with multiple choice options
 */

import { TransactionBlock } from '@mysten/sui.js/transactions';
import { signAndExecuteTransaction, waitForTransaction } from '../client/index';
import { PACKAGE_ID, MODULE_NAME, readMarketConfig, validateConfig } from '../config/config';

interface CrystalMarketConfig {
  event_id: number;
  question: string;
  options: string[];
}

async function createCrystalMarkets() {
  try {
    validateConfig();
    
    if (!PACKAGE_ID) {
      throw new Error('PACKAGE_ID environment variable is required');
    }

    console.log('Reading crystal markets configuration...');
    const markets = readMarketConfig('markets.crystal.json') as CrystalMarketConfig[];
    
    if (!Array.isArray(markets) || markets.length === 0) {
      throw new Error('Invalid or empty markets configuration');
    }

    console.log(`Found ${markets.length} crystal markets to create\n`);

    // Get admin cap
    const ADMIN_CAP_ID = process.env.ADMIN_CAP_ID;
    if (!ADMIN_CAP_ID) {
      throw new Error('ADMIN_CAP_ID environment variable is required');
    }

    const createdMarkets: Array<{ config: CrystalMarketConfig; marketId: string }> = [];

    for (let i = 0; i < markets.length; i++) {
      const market = markets[i];
      
      console.log(`Creating market ${i + 1}/${markets.length}:`);
      console.log(`  Event ID: ${market.event_id}`);
      console.log(`  Question: ${market.question}`);
      console.log(`  Options: ${market.options.join(', ')}`);

      const tx = new TransactionBlock();

      // Call create_market
      // Note: The current Move implementation only takes event_id
      // Question and options would need to be stored off-chain or in extended Market struct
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
        
        await waitForTransaction(digest);
        
        // Get the created market object ID
        const { suiClient } = await import('../client/index');
        const result = await suiClient.getTransactionBlock({
          digest,
          options: {
            showObjectChanges: true,
            showEffects: true,
          },
        });
        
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
    console.log(`Successfully created ${createdMarkets.length} crystal markets:\n`);
    createdMarkets.forEach((m, i) => {
      console.log(`${i + 1}. ${m.config.question}`);
      console.log(`   Market ID: ${m.marketId}\n`);
    });

    console.log('\n=== Market IDs (for resolveMarkets.ts) ===');
    console.log(JSON.stringify(
      createdMarkets.map(m => ({ market_id: m.marketId, question: m.config.question })),
      null,
      2
    ));

    // Save market IDs to a file for frontend use
    const fs = await import('fs');
    const path = await import('path');
    const { fileURLToPath } = await import('url');
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const outputPath = path.join(__dirname, '..', '..', '..', 'web', 'public', 'config', 'markets.crystal.ids.json');
    const marketIdsData = createdMarkets.map(m => ({
      ...m.config,
      object_id: m.marketId, // Add the actual Sui object ID
    }));
    
    fs.writeFileSync(outputPath, JSON.stringify(marketIdsData, null, 2));
    console.log(`\n✓ Market IDs saved to: ${outputPath}`);

  } catch (error) {
    console.error('Error creating crystal markets:', error);
    process.exit(1);
  }
}

createCrystalMarkets();

