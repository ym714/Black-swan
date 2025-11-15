/**
 * Wallet integration utilities
 * 
 * This module provides functions for signing and executing transactions
 * using the Sui wallet.
 * 
 * Updated to work with both old walletContext and new dapp-kit.
 */

import { Transaction } from '@mysten/sui/transactions';
import { suiClient } from './suiClient';

/**
 * Sign and execute a transaction
 * 
 * This function will prompt the user to sign the transaction using their wallet.
 * 
 * Updated to support both:
 * 1. Old API: signAndExecuteTransactionBlock that accepts Uint8Array
 * 2. New API: signAndExecuteTransaction from dapp-kit that accepts Transaction
 * 
 * @param tx - The transaction to sign and execute
 * @param signAndExecuteTransactionBlock - Function from wallet adapter (old API) or dapp-kit (new API)
 * @returns Transaction result
 */
export async function signAndExecuteTransaction(
  tx: Transaction,
  signAndExecuteTransactionBlock?: ((params: { transactionBlock: Uint8Array | Transaction }) => Promise<any>) | { mutateAsync: (params: { transactionBlock: Transaction; options?: any }) => Promise<any> }
): Promise<any> {
  if (!signAndExecuteTransactionBlock) {
    throw new Error('Wallet not connected. Please connect your wallet first.');
  }

  console.log('Starting transaction signing process...');
  
  try {
    const signFn = signAndExecuteTransactionBlock as any;
    
    // Check if mutateAsync property exists (priority check - works for both objects and functions with mutateAsync)
    if (signFn && 'mutateAsync' in signFn && typeof signFn.mutateAsync === 'function') {
      console.log('Using mutateAsync for signing...');
      console.log('signFn.mutateAsync:', signFn.mutateAsync);
      
      // Note: walletContext should have already set the sender address
      // This is just a fallback, but walletContext's mutateAsync will use the current account
      // which is the correct address from dapp-kit
      
      // dapp-kit API: Pass Transaction directly using 'transaction' parameter
      // This will trigger the wallet popup for user approval
      const result = await signFn.mutateAsync({
        transaction: tx,
        options: {
          showEffects: true,
          showEvents: true,
          showObjectChanges: true,
        },
      });
      
      console.log('Transaction signed and executed:', result.digest);
      
      // Wait for transaction to be confirmed
      if (result.digest) {
        console.log('Waiting for transaction confirmation...');
        await waitForTransaction(result.digest);
        console.log('Transaction confirmed');
      }
      
      return result;
    } else if (typeof signFn === 'function') {
      console.log('Using function-based signing...');
      // Try calling with Transaction first (new dapp-kit compatible wrapper)
      try {
        const result = await signFn({ transactionBlock: tx });
        
        if (result.digest) {
          await waitForTransaction(result.digest);
        }
        
        return result;
      } catch (e) {
        console.log('Trying old API with Uint8Array...');
        // If that fails, try old API with Uint8Array
        // Note: For old API, the sender should be set by the wallet adapter
        // getCurrentAddress() may return stale data, so we rely on the wallet adapter
        const bytes = await tx.build({ client: suiClient });
        const result = await signFn({ transactionBlock: bytes });
        
        if (result.digest) {
          await waitForTransaction(result.digest);
        }
        
        return result;
      }
    } else {
      throw new Error('Invalid signAndExecuteTransactionBlock function');
    }
  } catch (error: any) {
    console.error('Error signing and executing transaction:', error);
    
    // Provide more specific error messages
    if (error?.message?.includes('User rejected')) {
      throw new Error('Transaction was rejected. Please approve the transaction in your wallet.');
    } else if (error?.message?.includes('User cancelled')) {
      throw new Error('Transaction was cancelled. Please try again.');
    } else if (error?.message) {
      throw new Error(`Transaction failed: ${error.message}`);
    } else {
      throw new Error('Failed to sign and execute transaction. Please check your wallet connection and try again.');
    }
  }
}

/**
 * Wait for a transaction to be confirmed
 * 
 * @param digest - Transaction digest
 * @returns Transaction status
 */
export async function waitForTransaction(digest: string) {
  return await suiClient.waitForTransaction({
    digest,
    options: {
      showEffects: true,
      showEvents: true,
    },
  });
}

