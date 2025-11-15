/**
 * Initialize the prediction module on-chain
 * Calls the init function and prints out created object IDs
 */

import { TransactionBlock } from '@mysten/sui.js/transactions';
import { suiClient, signAndExecuteTransaction, waitForTransaction } from '../client/index';
import { PACKAGE_ID, MODULE_NAME, validateConfig } from '../config/config';

async function runInit() {
  try {
    validateConfig();
    
    if (!PACKAGE_ID) {
      throw new Error('PACKAGE_ID environment variable is required');
    }

    console.log('Initializing prediction module...');
    console.log(`Package ID: ${PACKAGE_ID}`);
    console.log(`Network: ${process.env.NETWORK || 'testnet'}\n`);

    // Note: In Sui, the init function is called automatically when the module is published
    // However, if you need to call it manually or if it's a public function, you would do:
    
    // For now, we'll assume init was called during deployment
    // If you need to call it manually, uncomment below:
    
    /*
    const tx = new TransactionBlock();
    
    // Call init function
    tx.moveCall({
      target: `${PACKAGE_ID}::${MODULE_NAME}::init`,
      arguments: [],
    });

    const digest = await signAndExecuteTransaction(tx);
    console.log(`Transaction submitted: ${digest}`);
    await waitForTransaction(digest);
    */

    // After init, we need to find the created objects
    // In practice, you would get these from the deployment output or query for them
    
    console.log('\n=== Object IDs ===');
    console.log('After deployment, you should have:');
    console.log(`- GlobalState (shared object): Check deployment output`);
    console.log(`- AdminCap (owned by deployer): Check your owned objects`);
    console.log(`- Config (inside GlobalState): Check GlobalState fields`);
    console.log(`- FanRegistry (inside GlobalState): Check GlobalState fields`);
    
    console.log('\nTo find these objects:');
    console.log('1. Check the deployment transaction output');
    console.log('2. Query for GlobalState shared object');
    console.log('3. Query for AdminCap in your owned objects');
    
    // Try to find GlobalState if GLOBAL_STATE_ID is set
    if (process.env.GLOBAL_STATE_ID) {
      try {
        const globalState = await suiClient.getObject({
          id: process.env.GLOBAL_STATE_ID,
          options: {
            showContent: true,
            showType: true,
          },
        });
        
        console.log('\n=== Found GlobalState ===');
        console.log(`GlobalState ID: ${globalState.data?.objectId}`);
        
        if (globalState.data?.content && 'fields' in globalState.data.content) {
          const fields = globalState.data.content.fields as any;
          if (fields.config) {
            console.log(`Config ID: ${fields.config.id?.id || fields.config.id}`);
          }
          if (fields.fan_registry) {
            console.log(`FanRegistry ID: ${fields.fan_registry.id?.id || fields.fan_registry.id}`);
          }
        }
      } catch (error) {
        console.log('\nCould not fetch GlobalState. Make sure GLOBAL_STATE_ID is set correctly.');
      }
    }

    console.log('\n=== Environment Variables to Set ===');
    console.log('Add these to your .env file:');
    console.log(`PACKAGE_ID=${PACKAGE_ID}`);
    if (process.env.GLOBAL_STATE_ID) {
      console.log(`GLOBAL_STATE_ID=${process.env.GLOBAL_STATE_ID}`);
    }
    console.log('ADMIN_SECRET_KEY=your_secret_key_here');
    console.log('NETWORK=testnet');

  } catch (error) {
    console.error('Error initializing:', error);
    process.exit(1);
  }
}

runInit();

