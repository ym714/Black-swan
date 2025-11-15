/**
 * Wallet Context (Compatibility Layer)
 * 
 * Provides backward compatibility with existing walletContext API
 * while using @mysten/dapp-kit under the hood.
 * 
 * This allows existing pages to continue using useWallet() without modification
 * while transitioning to the new dapp-kit implementation.
 */

import React, { createContext, useContext, ReactNode } from 'react';
import { useCurrentAccount, useSignAndExecuteTransaction, useDisconnectWallet } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { setCurrentAddress, clearCurrentAddress, suiClient } from './suiClient';

interface WalletContextType {
  connected: boolean;
  connecting: boolean;
  address: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  signAndExecuteTransaction?: (params: { transactionBlock: Uint8Array }) => Promise<any>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

interface WalletProviderProps {
  children: ReactNode;
}

/**
 * WalletProvider - Compatibility wrapper
 * 
 * This provider uses dapp-kit's hooks internally but provides
 * the same API as the old walletContext for backward compatibility.
 */
export function WalletProvider({ children }: WalletProviderProps) {
  const account = useCurrentAccount();
  const { mutateAsync: signAndExecuteAsync } = useSignAndExecuteTransaction();
  const { mutate: disconnectWallet } = useDisconnectWallet();

  const address = account?.address ?? null;
  const connected = !!address;

  // Track previous address to detect changes
  const prevAddressRef = React.useRef<string | null>(null);

  // Update suiClient's current address when account changes
  React.useEffect(() => {
    const prevAddress = prevAddressRef.current;
    
    // If address changed (not just initial load), clear old address from localStorage
    if (prevAddress !== null && prevAddress !== address) {
      console.log('⚠️ Wallet address changed - clearing old address from localStorage');
      console.log('Previous address:', prevAddress);
      console.log('New address:', address);
      // Clear the old address
      clearCurrentAddress();
    }
    
    // Update to new address
    if (address) {
      setCurrentAddress(address);
      console.log('✅ Updated current address in localStorage:', address);
    } else {
      clearCurrentAddress();
    }
    
    // Update ref for next comparison
    prevAddressRef.current = address;
  }, [address]);

  // Compatibility: connect function (no-op for dapp-kit, handled by ConnectButton)
  const connect = async () => {
    // dapp-kit handles connection through ConnectButton
    // This is kept for API compatibility but does nothing
    console.warn('connect() called but dapp-kit handles connection through ConnectButton');
  };

  // Compatibility: disconnect function - now actually disconnects
  const disconnect = () => {
    console.log('Disconnecting wallet...');
    disconnectWallet();
  };

  // Compatibility: signAndExecuteTransaction wrapper
  // Provide a function that wallet.ts can use
  // wallet.ts will detect mutateAsync property and use Transaction directly
  const signAndExecuteTransaction = connected
    ? (() => {
        // Create a function that has mutateAsync attached
        const fn = async (_params: { transactionBlock: Uint8Array | Transaction }) => {
          // This should not be called directly - wallet.ts will use mutateAsync
          throw new Error('This function should not be called directly. wallet.ts will use mutateAsync.');
        };
        // Attach mutateAsync so wallet.ts can detect it
        (fn as any).mutateAsync = async (params: { transaction: Transaction }) => {
          console.log('WalletContext: Calling dapp-kit signAndExecuteAsync - this will trigger wallet popup');
          // dapp-kit uses 'transaction' parameter (not transactionBlock)
          // This call will trigger the wallet extension popup for user approval
          try {
            // CRITICAL: Ensure the transaction sender is set to the current account address
            // This is critical when the transaction uses objects owned by this address
            // For imported addresses, make sure the wallet extension has the correct account selected
            if (!account?.address) {
              throw new Error('No account connected. Please connect your wallet first.');
            }
            
            const currentAddress = account.address;
            
            // IMPORTANT: For imported addresses, verify that the transaction objects are owned by current account
            // Extract object IDs from transaction to verify ownership before signing
            try {
              const txData = (params.transaction as any).blockData;
              if (txData?.transactions) {
                const objectIds: string[] = [];
                
                // Extract object IDs from transaction calls
                for (const tx of txData.transactions) {
                  if (tx.kind === 'MoveCall' && tx.data?.arguments) {
                    for (const arg of tx.data.arguments) {
                      if (arg.kind === 'Input' && arg.type === 'object') {
                        const inputIndex = arg.index;
                        const input = txData.inputs?.[inputIndex];
                        if (input?.type === 'object' && input.objectId) {
                          objectIds.push(input.objectId);
                        }
                      }
                    }
                  }
                }
                
                // Verify ownership of objects before signing
                if (objectIds.length > 0) {
                  console.log('WalletContext: Verifying ownership of objects:', objectIds);
                  for (const objectId of objectIds) {
                    try {
                      const obj = await suiClient.getObject({
                        id: objectId,
                        options: { showOwner: true },
                      });
                      
                      if (obj.data?.owner) {
                        let ownerAddress: string | null = null;
                        if (typeof obj.data.owner === 'string') {
                          ownerAddress = obj.data.owner;
                        } else if ('AddressOwner' in obj.data.owner) {
                          ownerAddress = (obj.data.owner as any).AddressOwner;
                        }
                        
                        if (ownerAddress && ownerAddress.toLowerCase() !== currentAddress.toLowerCase()) {
                          console.error('❌ Object ownership mismatch detected before signing:');
                          console.error('Object ID:', objectId);
                          console.error('Object owner:', ownerAddress);
                          console.error('Current account:', currentAddress);
                          
                          throw new Error(
                            `⚠️ Account Mismatch Detected!\n\n` +
                            `The object you're trying to use (${objectId.slice(0, 6)}...${objectId.slice(-4)}) is owned by:\n` +
                            `${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)}\n\n` +
                            `But your current account is:\n` +
                            `${currentAddress.slice(0, 6)}...${currentAddress.slice(-4)}\n\n` +
                            `🔧 Solution for Imported Addresses:\n` +
                            `1. Open your Sui wallet extension\n` +
                            `2. Switch to the account that owns the object (${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)})\n` +
                            `3. Make sure this imported address is selected as the ACTIVE account\n` +
                            `4. Refresh this page\n` +
                            `5. Try the transaction again\n\n` +
                            `Note: For imported addresses, you must manually select them as active in your wallet extension.`
                          );
                        }
                      }
                    } catch (objError: any) {
                      // If it's our custom error, re-throw it
                      if (objError.message?.includes('Account Mismatch')) {
                        throw objError;
                      }
                      // Otherwise, log and continue (object might not exist or be shared)
                      console.warn('Could not verify ownership of object:', objectId, objError);
                    }
                  }
                  console.log('✅ All object ownership verified');
                }
              }
            } catch (verifyError: any) {
              // If it's our custom ownership error, throw it
              if (verifyError.message?.includes('Account Mismatch')) {
                throw verifyError;
              }
              // Otherwise, log and continue (verification failed but don't block transaction)
              console.warn('Object ownership verification failed, continuing anyway:', verifyError);
            }
            
            // Set sender before signing - this ensures the transaction uses the correct account
            params.transaction.setSender(currentAddress);
            console.log('WalletContext: Set transaction sender to:', currentAddress);
            console.log('WalletContext: Current account:', {
              address: currentAddress,
              chains: account.chains,
            });
            
            // IMPORTANT: For imported addresses, the wallet extension must have this account selected
            // as the active account. If you're using an imported address, make sure to:
            // 1. Open your wallet extension
            // 2. Switch to the account that owns the objects you're trying to use
            // 3. Then try the transaction again
            
            const result = await signAndExecuteAsync({
              transaction: params.transaction,
            });
            console.log('WalletContext: Transaction signed and executed successfully');
            return result;
          } catch (error: any) {
            console.error('WalletContext: Error in signAndExecuteAsync:', error);
            
            // Get full error message (could be in error.message or error.toString())
            const errorMsg = error?.message || error?.toString() || String(error) || '';
            console.log('Full error message:', errorMsg);
            
            // Provide helpful error message for address mismatch
            // Check for various error message patterns
            const isAddressMismatchError = 
              errorMsg.includes('not signed by the correct sender') || 
              errorMsg.includes('Transaction was not signed') ||
              errorMsg.includes('Error checking transaction input objects') ||
              errorMsg.includes('is owned by account address') ||
              errorMsg.includes('given owner/signer address');
            
            if (isAddressMismatchError) {
              // Try multiple regex patterns to extract addresses
              const ownerMatch = errorMsg.match(/owned by account address (0x[a-fA-F0-9]+)/i) ||
                                errorMsg.match(/is owned by account address (0x[a-fA-F0-9]+)/i);
              const signerMatch = errorMsg.match(/given owner\/signer address is (0x[a-fA-F0-9]+)/i) ||
                                 errorMsg.match(/but given owner\/signer address is (0x[a-fA-F0-9]+)/i);
              
              if (ownerMatch && signerMatch) {
                const ownerAddress = ownerMatch[1];
                const signerAddress = signerMatch[1];
                const currentAddress = account?.address;
                
                console.error('❌ Address mismatch detected:');
                console.error('Object owner (who owns the object):', ownerAddress);
                console.error('Signer address (who actually signed):', signerAddress);
                console.error('Current account (what useCurrentAccount() returns):', currentAddress);
                
                // The problem: useCurrentAccount() returns one address, but wallet extension signs with another
                // This happens when:
                // 1. useCurrentAccount() returns a stale/old account (e.g., imported address that was previously active)
                // 2. Wallet extension has switched to a different active account
                // 3. The app thinks one account is active, but wallet extension uses another
                
                if (ownerAddress === currentAddress && signerAddress !== currentAddress) {
                  // This is the key issue: app thinks currentAddress is active, but wallet signed with signerAddress
                  throw new Error(
                    `⚠️ Wallet Account Mismatch!\n\n` +
                    `The app thinks this account is active:\n${currentAddress?.slice(0, 6)}...${currentAddress?.slice(-4)}\n\n` +
                    `But your wallet extension actually signed with:\n${signerAddress.slice(0, 6)}...${signerAddress.slice(-4)}\n\n` +
                    `The object is owned by:\n${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)}\n\n` +
                    `🔧 Solution:\n` +
                    `1. Open your Sui wallet extension\n` +
                    `2. Check which account is currently ACTIVE (selected) in the extension\n` +
                    `3. If you want to use ${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)}, switch to that account\n` +
                    `4. If using an imported address, make sure it's selected as active\n` +
                    `5. REFRESH THIS PAGE (important!)\n` +
                    `6. Try the transaction again\n\n` +
                    `Note: The app may be showing an old account. Refresh the page after switching accounts in your wallet.`
                  );
                } else if (ownerAddress !== currentAddress) {
                  // Object is owned by a different address than current account
                  // Check if this is a Market object (which should be owned by admin, not user)
                  const isMarketObject = errorMsg.includes('Market') || errorMsg.includes('market');
                  
                  if (isMarketObject) {
                    // Market objects are owned by admin, but user is trying to use them
                    // This suggests the user needs to use a different Market or the Market needs to be shared
                    throw new Error(
                      `⚠️ Market Object Ownership Issue!\n\n` +
                      `The Market object you're trying to use is owned by:\n${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)}\n\n` +
                      `But you're currently connected with:\n${signerAddress.slice(0, 6)}...${signerAddress.slice(-4)}\n\n` +
                      `Market objects are typically owned by the admin account that created them.\n\n` +
                      `🔧 Solutions:\n\n` +
                      `Option 1: Use a Market that is shared or accessible to all users\n` +
                      `- Market objects should ideally be shared objects, not owned objects\n` +
                      `- Contact the admin to recreate markets as shared objects\n\n` +
                      `Option 2: Switch to the admin account (if you have access)\n` +
                      `1. Open your Sui wallet extension\n` +
                      `2. Switch to the account ${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)}\n` +
                      `3. Make sure this account is selected as active\n` +
                      `4. REFRESH THIS PAGE\n` +
                      `5. Try the transaction again\n\n` +
                      `Note: This is likely a configuration issue. Market objects should be shared, not owned.`
                    );
                  } else {
                    // Other objects (like Passport)
                    throw new Error(
                      `⚠️ Account Mismatch!\n\n` +
                      `The object you're trying to use is owned by:\n${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)}\n\n` +
                      `But you're currently connected with:\n${signerAddress.slice(0, 6)}...${signerAddress.slice(-4)}\n\n` +
                      `🔧 You have two options:\n\n` +
                      `Option 1: Switch to the account that owns the object\n` +
                      `1. Open your Sui wallet extension\n` +
                      `2. Switch to the account ${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)}\n` +
                      `3. Make sure this account is selected as active\n` +
                      `4. REFRESH THIS PAGE\n` +
                      `5. Try the transaction again\n\n` +
                      `Option 2: Create a new passport for your current account\n` +
                      `1. Go to Dashboard\n` +
                      `2. Click "Create My Fan Passport"\n` +
                      `3. This will create a new passport for ${signerAddress.slice(0, 6)}...${signerAddress.slice(-4)}\n` +
                      `4. You can have multiple passports for different addresses!\n\n` +
                      `Note: Each address can have its own passport. You don't need to use the same address.`
                    );
                  }
                } else {
                  throw new Error(
                    `⚠️ Signing Account Mismatch!\n\n` +
                    `Your wallet extension signed with a different account than expected.\n\n` +
                    `Expected: ${currentAddress?.slice(0, 6)}...${currentAddress?.slice(-4)}\n` +
                    `Actual signer: ${signerAddress.slice(0, 6)}...${signerAddress.slice(-4)}\n\n` +
                    `🔧 Solution:\n` +
                    `1. Open your Sui wallet extension\n` +
                    `2. Make sure the correct account is selected as active\n` +
                    `3. If using an imported address, ensure it's selected\n` +
                    `4. REFRESH THIS PAGE\n` +
                    `5. Try the transaction again\n\n` +
                    `Or create a new passport for your current account from the Dashboard.`
                  );
                }
              } else {
                // Couldn't parse addresses, but we know it's an address mismatch error
                console.warn('Could not parse addresses from error message, but detected address mismatch error');
                throw new Error(
                  `⚠️ Account Mismatch Error!\n\n` +
                  `The transaction failed because the object you're trying to use is owned by a different wallet address than the one you're currently connected with.\n\n` +
                  `🔧 Solutions:\n` +
                  `1. Open your Sui wallet extension\n` +
                  `2. Switch to the account that owns the object (passport)\n` +
                  `3. Make sure this account is selected as active\n` +
                  `4. REFRESH THIS PAGE\n` +
                  `5. Try the transaction again\n\n` +
                  `Or create a new passport for your current account from the Dashboard.\n\n` +
                  `Original error: ${errorMsg.slice(0, 200)}`
                );
              }
            }
            
            throw error;
          }
        };
        return fn as any;
      })()
    : undefined;

  const value: WalletContextType = {
    connected,
    connecting: false, // dapp-kit handles this internally
    address,
    connect,
    disconnect,
    signAndExecuteTransaction: signAndExecuteTransaction as any,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
}

/**
 * useWallet hook - Backward compatible API
 * 
 * Use this hook in existing pages. For new code, prefer useAppSession.
 */
export function useWallet(): WalletContextType {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}
