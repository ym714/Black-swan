import { SuiClient, getFullnodeUrl } from '@mysten/sui.js/client';
import { Ed25519Keypair } from '@mysten/sui.js/keypairs/ed25519';
import { TransactionBlock } from '@mysten/sui.js/transactions';
import { bcs } from '@mysten/sui.js/bcs';
import { decodeSuiPrivateKey } from '@mysten/sui.js/cryptography';
import { ADMIN_SECRET_KEY, NETWORK } from '../config/config';

// Initialize Sui client
export const suiClient = new SuiClient({
  url: getFullnodeUrl(NETWORK as 'testnet' | 'mainnet' | 'devnet' | 'localnet'),
});

// Get admin keypair from secret key
export function getAdminKeypair(): Ed25519Keypair {
  if (!ADMIN_SECRET_KEY) {
    throw new Error('ADMIN_SECRET_KEY environment variable is required');
  }
  
  // Handle suiprivkey format (Bech32 encoded)
  if (ADMIN_SECRET_KEY.startsWith('suiprivkey')) {
    const { secretKey } = decodeSuiPrivateKey(ADMIN_SECRET_KEY);
    return Ed25519Keypair.fromSecretKey(secretKey);
  }
  
  // Handle hex string format
  if (ADMIN_SECRET_KEY.startsWith('0x')) {
    const secretKey = Uint8Array.from(Buffer.from(ADMIN_SECRET_KEY.slice(2), 'hex'));
    return Ed25519Keypair.fromSecretKey(secretKey);
  }
  
  // Handle array format (JSON string)
  try {
    const secretKey = Uint8Array.from(JSON.parse(ADMIN_SECRET_KEY));
    return Ed25519Keypair.fromSecretKey(secretKey);
  } catch {
    // If all else fails, try as raw string
    return Ed25519Keypair.fromSecretKey(ADMIN_SECRET_KEY);
  }
}

// Sign and execute transaction
export async function signAndExecuteTransaction(tx: TransactionBlock): Promise<string> {
  const keypair = getAdminKeypair();
  
  // Set sender if not already set
  if (!tx.blockData.sender) {
    tx.setSender(keypair.toSuiAddress());
  }
  
  const txBytes = await tx.build({ client: suiClient });
  
  const signatureResult = await keypair.signTransactionBlock(txBytes);
  
  // signatureResult is SignatureWithBytes, extract signature string
  const signature = typeof signatureResult === 'string' 
    ? signatureResult 
    : signatureResult.signature;
  
  const result = await suiClient.executeTransactionBlock({
    transactionBlock: Array.from(txBytes),
    signature: signature,
    options: {
      showEffects: true,
      showEvents: true,
      showObjectChanges: true,
    },
  });
  
  if (result.effects?.status?.status === 'failure') {
    throw new Error(`Transaction failed: ${result.effects.status.error}`);
  }
  
  return result.digest;
}

// Wait for transaction to be confirmed
export async function waitForTransaction(digest: string): Promise<void> {
  // Poll for transaction until it's available
  let retries = 10;
  while (retries > 0) {
    try {
      const result = await suiClient.getTransactionBlock({
        digest,
        options: {
          showEffects: true,
          showEvents: true,
          showObjectChanges: true,
        },
      });
      if (result) {
        return;
      }
    } catch (error) {
      // Transaction not found yet, wait and retry
      await new Promise(resolve => setTimeout(resolve, 1000));
      retries--;
    }
  }
  throw new Error(`Transaction ${digest} not found after retries`);
}
