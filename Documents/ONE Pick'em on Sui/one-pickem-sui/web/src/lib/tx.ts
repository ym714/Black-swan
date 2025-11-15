/**
 * Transaction Builders
 * 
 * Centralized transaction building functions for contract calls.
 * Each function creates a TransactionBlock instance for a specific contract operation.
 */

import { Transaction } from '@mysten/sui/transactions';
import { PACKAGE_ID, GLOBAL_STATE_ID } from './config';

/**
 * Builds a transaction to create a Fan Passport (user self-mint)
 * 
 * @param imageUrl - IPFS URL or image URL for the PassportNFT (defaults to local image)
 * @param senderAddress - Optional sender address. If provided, sets the transaction sender explicitly.
 *                        This ensures the passport is owned by the correct address.
 * @returns TransactionBlock for create_passport call
 */
export function buildMintPassportTx(imageUrl?: string, senderAddress?: string): Transaction {
  const tx = new Transaction();
  
  // Set sender explicitly if provided - this ensures ownership is transferred to the correct address
  if (senderAddress) {
    tx.setSender(senderAddress);
    console.log('buildMintPassportTx: Set sender to', senderAddress);
  }
  
  // Validate GLOBAL_STATE_ID
  if (!GLOBAL_STATE_ID || GLOBAL_STATE_ID === '') {
    throw new Error('GLOBAL_STATE_ID is not set. Please check your environment variables.');
  }
  
  console.log('buildMintPassportTx: GLOBAL_STATE_ID =', GLOBAL_STATE_ID);
  
  // Default to local image if no URL provided
  const defaultImageUrl = imageUrl || '/images/one173.png';
  
  // Convert string to vector<u8> for Move
  // Sui SDK automatically handles Uint8Array as vector<u8> when passed to tx.pure()
  const imageUrlBytes = new TextEncoder().encode(defaultImageUrl);
  
  console.log('buildMintPassportTx: Image URL:', defaultImageUrl);
  console.log('buildMintPassportTx: Image URL bytes length =', imageUrlBytes.length);
  
  tx.moveCall({
    target: `${PACKAGE_ID}::prediction::create_passport`,
    arguments: [
      // @ts-ignore - Sui SDK's tx.pure() accepts Uint8Array for vector<u8> - type inference handles it automatically
      tx.pure(imageUrlBytes), // Pass Uint8Array directly - SDK will serialize as vector<u8>
      tx.object(GLOBAL_STATE_ID), // GlobalState is a shared object, but tx.object() handles it automatically
    ],
  });
  
  return tx;
}

/**
 * Validates that a string is a valid Sui object ID
 * Sui object IDs are 64-character hex strings starting with 0x
 * 
 * @param objectId - The object ID to validate
 * @returns true if valid, false otherwise
 */
function isValidObjectId(objectId: string): boolean {
  return typeof objectId === 'string' && /^0x[a-fA-F0-9]{64}$/.test(objectId);
}

/**
 * Builds a transaction to answer a market
 * 
 * @param passportId - The passport object ID (owned by user)
 * @param marketId - The market object ID to answer (shared object)
 * @param choiceIndex - The choice index (0-based) as u8
 * @returns TransactionBlock for answer_market call
 */
export function buildAnswerMarketTx(
  passportId: string,
  marketId: string,
  choiceIndex: number
): Transaction {
  // Validate object IDs
  if (!isValidObjectId(passportId)) {
    throw new Error(`Invalid passport ID: ${passportId}. Must be a valid Sui object ID (0x followed by 64 hex characters)`);
  }
  
  if (!isValidObjectId(marketId)) {
    throw new Error(`Invalid market ID: ${marketId}. Must be a valid Sui object ID (0x followed by 64 hex characters)`);
  }
  
  if (!GLOBAL_STATE_ID || !isValidObjectId(GLOBAL_STATE_ID)) {
    throw new Error(`Invalid GLOBAL_STATE_ID: ${GLOBAL_STATE_ID}. Must be a valid Sui object ID`);
  }
  
  // Validate choiceIndex is a valid u8 (0-255)
  if (typeof choiceIndex !== 'number' || choiceIndex < 0 || choiceIndex > 255 || !Number.isInteger(choiceIndex)) {
    throw new Error(`Invalid choiceIndex: ${choiceIndex}. Must be an integer between 0 and 255`);
  }
  
  const tx = new Transaction();
  
  tx.moveCall({
    target: `${PACKAGE_ID}::prediction::answer_market`,
    arguments: [
      tx.object(passportId),              // passport - owned object
      tx.object(marketId),                 // market - shared object (tx.object() handles both owned and shared)
      tx.pure.u8(choiceIndex),            // answer
      tx.object(GLOBAL_STATE_ID),          // global_state - shared object (tx.object() handles both owned and shared)
    ],
  });
  
  return tx;
}

/**
 * Builds a transaction to answer multiple markets in a single batch
 * 
 * @param passportId - The passport object ID (owned by user)
 * @param marketAnswers - Map of market ID -> answer (choice index)
 * @param packageId - Optional package ID. If not provided, uses PACKAGE_ID from config
 * @returns TransactionBlock with multiple answer_market calls
 */
export function buildBatchAnswerMarketsTx(
  passportId: string,
  marketAnswers: Map<string, number>,
  packageId?: string
): Transaction {
  const packageIdToUse = packageId || PACKAGE_ID;
  // Validate passport ID
  if (!isValidObjectId(passportId)) {
    throw new Error(`Invalid passport ID: ${passportId}. Must be a valid Sui object ID (0x followed by 64 hex characters)`);
  }
  
  if (!GLOBAL_STATE_ID || !isValidObjectId(GLOBAL_STATE_ID)) {
    throw new Error(`Invalid GLOBAL_STATE_ID: ${GLOBAL_STATE_ID}. Must be a valid Sui object ID`);
  }
  
  // Filter and validate market IDs and answers
  const validMarkets: Array<{ marketId: string; answer: number }> = [];
  const invalidMarkets: string[] = [];
  
  for (const [marketId, answer] of marketAnswers.entries()) {
    // Validate market ID format
    if (!isValidObjectId(marketId)) {
      invalidMarkets.push(marketId);
      continue;
    }
    
    // Validate answer is a valid u8 (0-255)
    if (typeof answer !== 'number' || answer < 0 || answer > 255 || !Number.isInteger(answer)) {
      invalidMarkets.push(`${marketId} (invalid answer: ${answer})`);
      continue;
    }
    
    validMarkets.push({ marketId, answer });
  }
  
  // Log warnings for invalid markets
  if (invalidMarkets.length > 0) {
    console.warn('⚠️ Filtered out invalid markets:', invalidMarkets);
  }
  
  // Ensure we have at least one valid market
  if (validMarkets.length === 0) {
    throw new Error('No valid markets to answer. All market IDs must be valid Sui object IDs (0x followed by 64 hex characters)');
  }
  
  const tx = new Transaction();
  
  // Log transaction details for debugging
  console.log('🔨 Building batch transaction:');
  console.log('  Passport ID:', passportId);
  console.log('  GlobalState ID:', GLOBAL_STATE_ID);
  console.log('  Valid markets count:', validMarkets.length);
  console.log('  Market IDs:', validMarkets.map(m => m.marketId));
  
  // Add all valid market answers to the transaction
  // Each moveCall will reference the same GlobalState shared object
  // The Transaction SDK handles shared object references correctly
  for (const { marketId, answer } of validMarkets) {
    console.log(`  Adding moveCall for market ${marketId} with answer ${answer}`);
    
    tx.moveCall({
      target: `${packageIdToUse}::prediction::answer_market`,
      arguments: [
        tx.object(passportId),        // passport - owned object (same for all calls)
        tx.object(marketId),           // market - shared object (different for each call)
        tx.pure.u8(answer),           // answer - u8 value
        tx.object(GLOBAL_STATE_ID),    // global_state - shared object (same for all calls)
      ],
    });
  }
  
  console.log('✅ Transaction built successfully');
  return tx;
}

