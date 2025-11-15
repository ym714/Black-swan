/**
 * Example: Calling answer_market from the frontend using @mysten/sui.js
 * 
 * This file demonstrates how to construct and execute a transaction
 * to call the answer_market function in the Move module.
 */

import { Transaction } from '@mysten/sui/transactions';
import { PACKAGE_ID, GLOBAL_STATE_ID } from './config';

/**
 * Example function to call answer_market
 * 
 * @param signAndExecuteTransaction - Function from wallet adapter to sign and execute
 * @param passportId - Object ID of the user's FanPassport
 * @param marketId - Object ID of the Market to answer
 * @param answer - The answer (u8) - e.g., 1 for Fighter 1, 2 for Fighter 2
 * @param globalStateId - Object ID of the GlobalState shared object
 * @returns Transaction result
 */
export async function callAnswerMarket(
  signAndExecuteTransaction: (tx: Transaction) => Promise<any>,
  passportId: string,
  marketId: string,
  answer: number,
  globalStateId: string
) {
  // Create a new transaction block
  const tx = new Transaction();

  // Call the answer_market function
  tx.moveCall({
    target: `${PACKAGE_ID}::prediction::answer_market`,
    arguments: [
      tx.object(passportId),        // FanPassport object (owned by user)
      tx.object(marketId),           // Market object (owned or shared)
      tx.pure(answer, 'u8'),         // Answer as u8
      tx.object(globalStateId),   // GlobalState shared object
    ],
  });

  // Sign and execute the transaction
  // This requires a wallet adapter (e.g., Sui Wallet, Ethos)
  const result = await signAndExecuteTransaction(tx);

  return result;
}

/**
 * Example: Calling answer_market with multiple markets in a batch
 * Only answers markets that haven't been answered yet
 */
export async function callAnswerMarketBatch(
  signAndExecuteTransaction: (tx: Transaction) => Promise<any>,
  passportId: string,
  markets: Array<{ id: string; answer: number }>,
  globalStateId: string
) {
  const tx = new Transaction();

  // Add a moveCall for each market
  for (const market of markets) {
    tx.moveCall({
      target: `${PACKAGE_ID}::prediction::answer_market`,
      arguments: [
        tx.object(passportId),
        tx.object(market.id),
        tx.pure(market.answer, 'u8'),
        tx.object(globalStateId),
      ],
    });
  }

  // Execute all calls in a single transaction
  const result = await signAndExecuteTransaction(tx);
  return result;
}

/**
 * Example integration with Sui Wallet Adapter
 * 
 * This is a conceptual example - actual implementation depends on
 * which wallet adapter you're using (Sui Wallet, Ethos, etc.)
 */
export async function exampleWithWalletAdapter() {
  // Example using a hypothetical wallet adapter
  // const { currentAccount, signAndExecuteTransaction } = useWallet();
  
  // Get the user's passport
  // const passport = await fetchFanPassport(currentAccount.address);
  // if (!passport) {
  //   throw new Error('No passport found');
  // }

  // Example values
  const passportId = '0x...'; // User's passport object ID
  const marketId = '0x...';   // Market object ID
  const answer = 1;            // Answer: 1 or 2 for fighters
  const globalStateId = GLOBAL_STATE_ID; // GlobalState shared object ID from config

  try {
    const result = await callAnswerMarket(
      signAndExecuteTransaction, // From wallet adapter
      passportId,
      marketId,
      answer,
      globalStateId
    );

    console.log('Transaction successful:', result);
    
    // Wait for transaction to be confirmed
    // await suiClient.waitForTransaction({
    //   digest: result.digest,
    // });
    
    return result;
  } catch (error) {
    console.error('Transaction failed:', error);
    throw error;
  }
}

/**
 * Example: Using @mysten/sui.js directly (without wallet adapter)
 * This requires manual signing - not recommended for production
 */
export async function exampleDirectSuiJS() {
  // This is a simplified example - in practice you'd use a wallet adapter
  const tx = new Transaction();

  tx.moveCall({
    target: `${PACKAGE_ID}::prediction::answer_market`,
    arguments: [
      tx.object('PASSPORT_ID'),
      tx.object('MARKET_ID'),
      tx.pure(1, 'u8'),
      tx.object('GLOBAL_STATE_ID'),
    ],
  });

  // You would need to:
  // 1. Build the transaction: const bytes = await tx.build({ client: suiClient });
  // 2. Sign with wallet: const signed = await wallet.signTransaction(bytes);
  // 3. Execute: await suiClient.executeTransactionBlock(signed);
  
  return tx;
}

