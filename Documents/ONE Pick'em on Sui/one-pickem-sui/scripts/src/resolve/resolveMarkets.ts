/**
 * Resolve markets with correct answers
 * Reads a JSON file mapping market IDs to correct_index (answer)
 * 
 * Usage: Create a resolve.json file with format:
 * [
 *   { "market_id": "0x...", "correct_index": 1 },
 *   { "market_id": "0x...", "correct_index": 2 }
 * ]
 */

import { TransactionBlock } from '@mysten/sui.js/transactions';
import { signAndExecuteTransaction, waitForTransaction, suiClient } from '../client/index';
import { PACKAGE_ID, MODULE_NAME, validateConfig, readMarketConfig } from '../config/config';
import { readFileSync } from 'fs';
import { join } from 'path';

interface ResolveConfig {
  market_id: string;
  correct_index: number; // u8: 1 or 2 for fighters, or option index for crystal
}

async function resolveMarkets() {
  try {
    validateConfig();
    
    if (!PACKAGE_ID) {
      throw new Error('PACKAGE_ID environment variable is required');
    }

    // Read resolve configuration
    // Default to config/resolve.json, but allow override via command line arg
    const resolveFile = process.argv[2] || 'resolve.json';
    const resolvePath = join(process.cwd(), '..', 'config', resolveFile);
    
    console.log(`Reading resolve configuration from ${resolveFile}...`);
    let resolves: ResolveConfig[];
    
    try {
      const content = readFileSync(resolvePath, 'utf-8');
      resolves = JSON.parse(content);
    } catch (error) {
      throw new Error(`Failed to read resolve file: ${error}`);
    }

    if (!Array.isArray(resolves) || resolves.length === 0) {
      throw new Error('Invalid or empty resolve configuration');
    }

    console.log(`Found ${resolves.length} markets to resolve\n`);

    // Get admin cap
    const ADMIN_CAP_ID = process.env.ADMIN_CAP_ID;
    if (!ADMIN_CAP_ID) {
      throw new Error('ADMIN_CAP_ID environment variable is required');
    }

    const resolvedMarkets: Array<{ marketId: string; correctAnswer: number }> = [];

    for (let i = 0; i < resolves.length; i++) {
      const resolve = resolves[i];
      
      // Validate correct_index (should be u8, typically 1 or 2 for fighters)
      if (resolve.correct_index < 0 || resolve.correct_index > 255) {
        throw new Error(`Invalid correct_index for market ${resolve.market_id}: must be 0-255`);
      }

      console.log(`Resolving market ${i + 1}/${resolves.length}:`);
      console.log(`  Market ID: ${resolve.market_id}`);
      console.log(`  Correct Answer: ${resolve.correct_index}`);

      // First, verify the market exists and is not already resolved
      try {
        const market = await suiClient.getObject({
          id: resolve.market_id,
          options: {
            showContent: true,
          },
        });

        if (!market.data) {
          throw new Error(`Market ${resolve.market_id} not found`);
        }

        if (market.data.content && 'fields' in market.data.content) {
          const fields = market.data.content.fields as any;
          if (fields.resolved === true) {
            console.log(`  ⚠ Market is already resolved, skipping...\n`);
            continue;
          }
        }
      } catch (error) {
        console.error(`  ✗ Failed to verify market: ${error}\n`);
        throw error;
      }

      const tx = new TransactionBlock();

      // Call resolve_market
      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::resolve_market`,
        arguments: [
          tx.object(ADMIN_CAP_ID), // AdminCap
          tx.object(resolve.market_id), // Market (mutable reference)
          tx.pure(resolve.correct_index, 'u8'), // correct_answer
        ],
      });

      try {
        const digest = await signAndExecuteTransaction(tx);
        console.log(`  Transaction: ${digest}`);
        
        await waitForTransaction(digest);
        
        resolvedMarkets.push({
          marketId: resolve.market_id,
          correctAnswer: resolve.correct_index,
        });
        
        console.log(`  ✓ Market resolved\n`);
      } catch (error) {
        console.error(`  ✗ Failed to resolve market: ${error}\n`);
        throw error;
      }
    }

    console.log('\n=== Summary ===');
    console.log(`Successfully resolved ${resolvedMarkets.length} markets:\n`);
    resolvedMarkets.forEach((m, i) => {
      console.log(`${i + 1}. Market ${m.marketId}`);
      console.log(`   Correct Answer: ${m.correctAnswer}\n`);
    });

  } catch (error) {
    console.error('Error resolving markets:', error);
    process.exit(1);
  }
}

resolveMarkets();

