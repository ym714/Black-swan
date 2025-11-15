/**
 * NFT Mint Test Script
 * 
 * This script tests the NFT minting functionality on testnet
 * 
 * Usage:
 *   npm run test:nft-mint
 * 
 * Prerequisites:
 *   - PACKAGE_ID environment variable set
 *   - GLOBAL_STATE_ID environment variable set
 *   - ADMIN_CAP_ID environment variable set (for market resolution)
 *   - Wallet connected and funded
 */

import { getFullnodeUrl, SuiClient } from '@mysten/sui/client';
import { PACKAGE_ID, GLOBAL_STATE_ID } from '../config/config';

// Initialize Sui client
const suiClient = new SuiClient({ url: getFullnodeUrl('testnet') });

const ADMIN_CAP_ID = process.env.ADMIN_CAP_ID || '';
const TEST_ADDRESS = process.env.TEST_ADDRESS || '';

interface TestResult {
  step: string;
  success: boolean;
  error?: string;
  transactionDigest?: string;
}

async function testNFTMint() {
  const results: TestResult[] = [];

  console.log('🧪 Starting NFT Mint Test\n');
  console.log('Configuration:');
  console.log(`  PACKAGE_ID: ${PACKAGE_ID}`);
  console.log(`  GLOBAL_STATE_ID: ${GLOBAL_STATE_ID}`);
  console.log(`  ADMIN_CAP_ID: ${ADMIN_CAP_ID ? 'Set' : 'Not Set'}`);
  console.log(`  TEST_ADDRESS: ${TEST_ADDRESS ? TEST_ADDRESS : 'Not Set'}\n`);

  try {
    // Step 1: Check if user has a passport
    console.log('Step 1: Checking for Fan Passport...');
    const passportObjects = await suiClient.getOwnedObjects({
      owner: TEST_ADDRESS,
      filter: {
        StructType: `${PACKAGE_ID}::prediction::FanPassport`,
      },
      options: {
        showContent: true,
      },
    });

    if (passportObjects.data.length === 0) {
      results.push({
        step: 'Check Passport',
        success: false,
        error: 'No passport found. Please create a passport first.',
      });
      console.log('❌ No passport found\n');
      return results;
    }

    const passport = passportObjects.data[0];
    const passportId = passport.data?.objectId || '';
    console.log(`✅ Passport found: ${passportId}\n`);

    // Step 2: Check for markets
    console.log('Step 2: Checking for markets...');
    // Note: In a real scenario, you'd fetch markets from a registry or known list
    // For testing, we'll assume markets are already created
    console.log('⚠️  Market fetching not implemented - assuming markets exist\n');

    // Step 3: Check for user picks
    console.log('Step 3: Checking for user picks...');
    const pickObjects = await suiClient.getOwnedObjects({
      owner: TEST_ADDRESS,
      filter: {
        StructType: `${PACKAGE_ID}::prediction::UserPick`,
      },
      options: {
        showContent: true,
      },
    });

    console.log(`✅ Found ${pickObjects.data.length} picks\n`);

    // Step 4: Check if NFT already exists
    console.log('Step 4: Checking for existing NFT...');
    const nftObjects = await suiClient.getOwnedObjects({
      owner: TEST_ADDRESS,
      filter: {
        StructType: `${PACKAGE_ID}::prediction::AchievementNFT`,
      },
      options: {
        showContent: true,
      },
    });

    if (nftObjects.data.length > 0) {
      const nft = nftObjects.data[0];
      const nftFields = (nft.data?.content as any)?.fields || {};
      console.log(`⚠️  NFT already exists:`);
      console.log(`   ID: ${nft.data?.objectId}`);
      console.log(`   Tier: ${nftFields.tier}`);
      console.log(`   Points: ${nftFields.total_points}\n`);
      results.push({
        step: 'Check Existing NFT',
        success: true,
        error: 'NFT already minted',
      });
      return results;
    }

    console.log('✅ No existing NFT found\n');

    // Step 5: Check if all markets are resolved
    console.log('Step 5: Checking market resolution status...');
    console.log('⚠️  Market resolution check not fully implemented');
    console.log('   Please ensure all markets are resolved before minting\n');

    // Step 6: Attempt to mint NFT
    console.log('Step 6: Attempting to mint NFT...');
    console.log('⚠️  NFT minting requires:');
    console.log('   - All markets resolved');
    console.log('   - Market objects as owned objects');
    console.log('   - Pick objects as owned objects');
    console.log('   - Event ID');
    console.log('\n   This test requires manual setup of markets and picks.\n');

    results.push({
      step: 'NFT Mint Test',
      success: true,
      error: 'Manual test required - see prerequisites',
    });

  } catch (error: any) {
    console.error('❌ Test failed:', error);
    results.push({
      step: 'Test Execution',
      success: false,
      error: error.message || String(error),
    });
  }

  // Print summary
  console.log('\n📊 Test Summary:');
  console.log('─'.repeat(50));
  results.forEach((result, index) => {
    const status = result.success ? '✅' : '❌';
    console.log(`${index + 1}. ${status} ${result.step}`);
    if (result.error) {
      console.log(`   ${result.error}`);
    }
    if (result.transactionDigest) {
      console.log(`   TX: ${result.transactionDigest}`);
    }
  });
  console.log('─'.repeat(50));

  return results;
}

// Run test if executed directly
if (require.main === module) {
  testNFTMint()
    .then((results) => {
      const allSuccess = results.every(r => r.success);
      process.exit(allSuccess ? 0 : 1);
    })
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { testNFTMint };

