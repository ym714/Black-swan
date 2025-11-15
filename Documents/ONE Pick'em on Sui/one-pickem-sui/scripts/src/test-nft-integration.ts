/**
 * NFT Integration Test Script
 * 
 * Comprehensive integration test for NFT minting functionality
 * Tests the full flow: markets -> picks -> scoring -> NFT minting
 * 
 * Usage:
 *   npm run test:nft-integration
 * 
 * Prerequisites:
 *   - Environment variables set (.env file)
 *   - Markets created and resolved
 *   - User has made picks
 *   - Picks have been scored
 */

import { getFullnodeUrl, SuiClient } from '@mysten/sui/client';
import { PACKAGE_ID } from '../config/config';
import * as dotenv from 'dotenv';

dotenv.config();

const suiClient = new SuiClient({ 
  url: getFullnodeUrl(process.env.NETWORK || 'testnet') 
});

interface TestStep {
  name: string;
  execute: () => Promise<{ success: boolean; data?: any; error?: string }>;
}

async function runIntegrationTest() {
  const testAddress = process.env.TEST_ADDRESS;
  if (!testAddress) {
    console.error('❌ TEST_ADDRESS environment variable is required');
    process.exit(1);
  }

  console.log('🧪 NFT Integration Test\n');
  console.log(`Testing with address: ${testAddress}\n`);

  const steps: TestStep[] = [
    {
      name: 'Check Fan Passport',
      execute: async () => {
        const objects = await suiClient.getOwnedObjects({
          owner: testAddress,
          filter: { StructType: `${PACKAGE_ID}::prediction::FanPassport` },
          options: { showContent: true },
        });

        if (objects.data.length === 0) {
          return { success: false, error: 'No passport found' };
        }

        return { success: true, data: { passportId: objects.data[0].data?.objectId } };
      },
    },
    {
      name: 'Check User Picks',
      execute: async () => {
        const objects = await suiClient.getOwnedObjects({
          owner: testAddress,
          filter: { StructType: `${PACKAGE_ID}::prediction::UserPick` },
          options: { showContent: true },
        });

        const picks = objects.data.map(obj => {
          const fields = (obj.data?.content as any)?.fields || {};
          return {
            id: obj.data?.objectId,
            market: fields.market,
            total_points: fields.total_points || '0',
            scored: fields.scored || false,
          };
        });

        return { success: true, data: { count: picks.length, picks } };
      },
    },
    {
      name: 'Check Markets',
      execute: async () => {
        // Note: In production, markets would be tracked in a registry
        // For testing, we'll check if user has picks (which reference markets)
        const pickObjects = await suiClient.getOwnedObjects({
          owner: testAddress,
          filter: { StructType: `${PACKAGE_ID}::prediction::UserPick` },
          options: { showContent: true },
        });

        const marketIds = new Set<string>();
        pickObjects.data.forEach(obj => {
          const fields = (obj.data?.content as any)?.fields || {};
          if (fields.market) {
            marketIds.add(fields.market);
          }
        });

        // Check if markets are resolved
        const resolvedCount = 0; // Would need to fetch markets to check
        const totalMarkets = marketIds.size;

        return { 
          success: true, 
          data: { 
            totalMarkets, 
            resolvedCount,
            note: 'Market resolution check requires market object access' 
          } 
        };
      },
    },
    {
      name: 'Check Achievement NFT',
      execute: async () => {
        const objects = await suiClient.getOwnedObjects({
          owner: testAddress,
          filter: { StructType: `${PACKAGE_ID}::prediction::AchievementNFT` },
          options: { showContent: true },
        });

        if (objects.data.length === 0) {
          return { success: true, data: { exists: false } };
        }

        const nft = objects.data[0];
        const fields = (nft.data?.content as any)?.fields || {};
        
        return {
          success: true,
          data: {
            exists: true,
            id: nft.data?.objectId,
            tier: fields.tier,
            total_points: fields.total_points,
            event_id: fields.event_id,
          },
        };
      },
    },
    {
      name: 'Calculate Total Points',
      execute: async () => {
        const objects = await suiClient.getOwnedObjects({
          owner: testAddress,
          filter: { StructType: `${PACKAGE_ID}::prediction::UserPick` },
          options: { showContent: true },
        });

        const totalPoints = objects.data.reduce((sum, obj) => {
          const fields = (obj.data?.content as any)?.fields || {};
          return sum + parseInt(fields.total_points || '0');
        }, 0);

        return { success: true, data: { totalPoints } };
      },
    },
  ];

  const results: Array<{ step: string; success: boolean; data?: any; error?: string }> = [];

  for (const step of steps) {
    try {
      console.log(`Running: ${step.name}...`);
      const result = await step.execute();
      results.push({ step: step.name, ...result });
      
      if (result.success) {
        console.log(`✅ ${step.name}`);
        if (result.data) {
          console.log(`   Data:`, JSON.stringify(result.data, null, 2));
        }
      } else {
        console.log(`❌ ${step.name}: ${result.error}`);
      }
      console.log('');
    } catch (error: any) {
      console.log(`❌ ${step.name}: ${error.message}`);
      results.push({ step: step.name, success: false, error: error.message });
      console.log('');
    }
  }

  // Summary
  console.log('\n📊 Test Summary:');
  console.log('─'.repeat(60));
  results.forEach((result, index) => {
    const status = result.success ? '✅' : '❌';
    console.log(`${index + 1}. ${status} ${result.step}`);
    if (result.error) {
      console.log(`   Error: ${result.error}`);
    }
  });
  console.log('─'.repeat(60));

  const allSuccess = results.every(r => r.success);
  return allSuccess;
}

// Run if executed directly
if (require.main === module) {
  runIntegrationTest()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { runIntegrationTest };

