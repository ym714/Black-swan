import { SuiClient, getFullnodeUrl } from '@mysten/sui.js/client';
import { Ed25519Keypair } from '@mysten/sui.js/keypairs/ed25519';
import { TransactionBlock } from '@mysten/sui.js/transactions';
import { bcs } from '@mysten/sui.js/bcs';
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
  
  // Handle both hex string and array format
  let secretKey: Uint8Array;
  if (ADMIN_SECRET_KEY.startsWith('0x')) {
    secretKey = Uint8Array.from(Buffer.from(ADMIN_SECRET_KEY.slice(2), 'hex'));
  } else {
    secretKey = Uint8Array.from(JSON.parse(ADMIN_SECRET_KEY));
  }
  
  return Ed25519Keypair.fromSecretKey(secretKey);
}

// Sign and execute transaction
export async function signAndExecuteTransaction(tx: TransactionBlock): Promise<string> {
  const keypair = getAdminKeypair();
  const txBytes = await tx.build({ client: suiClient });
  
  const signature = await keypair.signTransactionBlock(txBytes);
  
  const result = await suiClient.executeTransactionBlock({
    transactionBlock: txBytes,
    signature,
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
  await suiClient.waitForTransaction({
    digest,
    options: {
      showEffects: true,
      showEvents: true,
      showObjectChanges: true,
    },
  });
}
