import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchMarketsByType, fetchUserPicks, fetchFanPassport, extractOwnerAddress } from '../lib/queries';
import type { Market, UserPick, FanPassport } from '../lib/types';
import { buildBatchAnswerMarketsTx } from '../lib/tx';
import { PACKAGE_ID, GLOBAL_STATE_ID } from '../lib/config';
import { useCurrentAccount, useSignAndExecuteTransaction } from '@mysten/dapp-kit';
import { getFighterImage } from '../lib/fighterImages';
import { suiClient } from '../lib/suiClient';

export default function Picks() {
  const navigate = useNavigate();
  const account = useCurrentAccount();
  const walletAddress = account?.address ?? null;
  const connected = !!walletAddress;
  const { mutateAsync: signAndExecuteTransactionAsync, isPending: isTransactionPending } = useSignAndExecuteTransaction();
  const [loading, setLoading] = useState(true);
  const [passport, setPassport] = useState<FanPassport | null>(null);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [picks, setPicks] = useState<Map<string, number>>(new Map()); // marketId -> answer
  const [selectedPicks, setSelectedPicks] = useState<Map<string, number>>(new Map()); // marketId -> answer
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({
    type: null,
    message: '',
  });
  
  // Use refs to always get the latest values in loadData
  const picksRef = useRef<Map<string, number>>(new Map());
  const selectedPicksRef = useRef<Map<string, number>>(new Map());
  
  // Keep refs in sync with state
  useEffect(() => {
    picksRef.current = picks;
  }, [picks]);
  
  useEffect(() => {
    selectedPicksRef.current = selectedPicks;
  }, [selectedPicks]);

  // Track previous wallet address to detect changes
  const prevWalletAddressRef = useRef<string | null>(null);

  useEffect(() => {
    // If wallet address changed, immediately clear passport to prevent using wrong passport
    if (prevWalletAddressRef.current !== null && prevWalletAddressRef.current !== walletAddress) {
      console.log('⚠️ Wallet address changed - clearing passport state');
      console.log('Previous address:', prevWalletAddressRef.current);
      console.log('New address:', walletAddress);
      setPassport(null);
      setPicks(new Map());
      setSelectedPicks(new Map());
      setSaveStatus({ 
        type: 'error', 
        message: '⚠️ Wallet address changed. Please wait for data to reload...' 
      });
    }
    prevWalletAddressRef.current = walletAddress || null;

    if (walletAddress) {
      loadData();
      
      // Poll for updates every 30 seconds
      const interval = setInterval(() => {
        loadData();
      }, 30000);
      
      return () => clearInterval(interval);
    } else {
      // Clear data when wallet disconnects
      setPassport(null);
      setPicks(new Map());
      setSelectedPicks(new Map());
      setMarkets([]);
      setLoading(false);
    }
  }, [walletAddress]);

  async function loadData() {
    try {
      setLoading(true);
      const address = walletAddress;

      // Preserve unsaved selections before loading - use refs to get latest values
      const currentSelectedPicks = new Map(selectedPicksRef.current);
      const currentPicks = new Map(picksRef.current);
      const unsavedSelections = new Map<string, number>();
      
      // Find selections that haven't been saved yet (not in picks)
      for (const [marketId, answer] of currentSelectedPicks.entries()) {
        if (!currentPicks.has(marketId)) {
          unsavedSelections.set(marketId, answer);
        }
      }

      // Fetch passport (if address exists)
      if (address) {
        const userPassport = await fetchFanPassport(address);
        
        // fetchFanPassport now validates ownership, so if it returns null, 
        // it means either no passport exists or ownership doesn't match
        if (userPassport) {
          // Double-check: verify passport object ownership using getOwnedObjects
          // This is more reliable than getObject for ownership verification
          try {
            const ownedPassports = await suiClient.getOwnedObjects({
              owner: address,
              filter: {
                StructType: `${PACKAGE_ID}::prediction::FanPassport`,
              },
              options: {
                showOwner: true,
              },
            });

            const passportExists = ownedPassports.data.some(
              obj => obj.data?.objectId === userPassport.id
            );

            if (!passportExists) {
              console.warn('⚠️ Passport owner mismatch detected via getOwnedObjects');
              console.warn('Passport ID:', userPassport.id);
              console.warn('Current wallet:', address);
              setPassport(null);
              setSaveStatus({ 
                type: 'error', 
                message: `⚠️ Passport owner mismatch!\n\nYour passport (${userPassport.id.slice(0, 6)}...${userPassport.id.slice(-4)}) is not owned by your current wallet (${address.slice(0, 6)}...${address.slice(-4)}).\n\nPlease connect with the wallet that owns the passport, or create a new passport with the current wallet.` 
              });
              return;
            }
          } catch (error) {
            console.error('Error verifying passport ownership:', error);
            // If verification fails, don't use the passport to be safe
            setPassport(null);
            return;
          }
        }
        
        // Only set passport if ownership is verified or userPassport is null
        setPassport(userPassport);

        // Fetch existing picks (if passport exists and owner matches)
        if (userPassport && userPassport.owner.toLowerCase() === address.toLowerCase()) {
          const userPicks = await fetchUserPicks(address);
          const picksMap = new Map<string, number>();
          const selectedMap = new Map<string, number>();

          // Fetch winner markets first to match picks
          const winnerMarkets = await fetchMarketsByType('1', 'winner');

          for (const pick of userPicks) {
            const market = winnerMarkets.find(m => m.id === pick.market);
            if (market) {
              picksMap.set(pick.market, pick.answer);
              selectedMap.set(pick.market, pick.answer);
            }
          }

          setPicks(picksMap);
          
          // Restore saved picks and preserve unsaved selections
          const mergedSelectedPicks = new Map(selectedMap);
          for (const [marketId, answer] of unsavedSelections.entries()) {
            // Only keep unsaved selections if the market still exists and isn't saved
            if (!picksMap.has(marketId)) {
              mergedSelectedPicks.set(marketId, answer);
            }
          }
          
          // Set default selection (left side / Fighter 1 / answer = 0) for markets that haven't been selected yet
          for (const market of winnerMarkets) {
            if (!picksMap.has(market.id) && !mergedSelectedPicks.has(market.id)) {
              mergedSelectedPicks.set(market.id, 0); // Default to Fighter 1 (left side)
            }
          }
          
          setSelectedPicks(mergedSelectedPicks);
        } else {
          // No passport, but preserve unsaved selections if any
          if (unsavedSelections.size > 0) {
            setSelectedPicks(unsavedSelections);
          }
        }
      }

      // Always fetch markets (even without passport, so users can see what's available)
      const winnerMarkets = await fetchMarketsByType('1', 'winner');
      console.log('Loaded winner markets:', winnerMarkets.length, winnerMarkets);
      setMarkets(winnerMarkets);

      // Set default selection for markets that haven't been selected yet
      // This ensures that all markets have a default selection (Fighter 1 / left side) when the page loads
      setSelectedPicks(prevSelectedPicks => {
        const updatedSelectedPicks = new Map(prevSelectedPicks);
        const currentPicks = picksRef.current;
        
        // For each market, if it's not already answered and not already selected, default to Fighter 1 (answer = 0)
        for (const market of winnerMarkets) {
          if (!currentPicks.has(market.id) && !updatedSelectedPicks.has(market.id)) {
            updatedSelectedPicks.set(market.id, 0); // Default to Fighter 1 (left side)
          }
        }
        
        return updatedSelectedPicks;
      });
    } catch (error) {
      console.error('Error loading picks:', error);
      setSaveStatus({ type: 'error', message: 'Failed to load data' });
    } finally {
      setLoading(false);
    }
  }

  function handleFighterSelect(marketId: string, answer: number) {
    // Only allow selection if not already answered
    if (!picks.has(marketId)) {
      setSelectedPicks(new Map(selectedPicks.set(marketId, answer)));
    }
  }

  async function handleSavePicks() {
    console.log('=== handleSavePicks called ===');
    console.log('passport:', passport);
    console.log('connected:', connected);
    console.log('markets:', markets.length);
    console.log('picks:', Array.from(picks.entries()));
    console.log('selectedPicks:', Array.from(selectedPicks.entries()));

    if (!passport) {
      console.log('❌ No passport found');
      setSaveStatus({ type: 'error', message: 'Please create a FanPassport first to save predictions. Go to Dashboard to create one.' });
      return;
    }
    
    if (!connected || !walletAddress) {
      console.log('❌ Wallet not connected');
      setSaveStatus({ type: 'error', message: 'Please connect your wallet to submit predictions' });
      return;
    }

    // CRITICAL: Verify passport ownership directly from blockchain before proceeding
    // Use getOwnedObjects instead of getObject for more reliable ownership verification
    try {
      // First, verify passport exists and is owned by current wallet using getOwnedObjects
      const ownedPassports = await suiClient.getOwnedObjects({
        owner: walletAddress,
        filter: {
          StructType: `${PACKAGE_ID}::prediction::FanPassport`,
        },
        options: {
          showOwner: true,
        },
      });

      const passportExists = ownedPassports.data.some(
        obj => obj.data?.objectId === passport.id
      );

      if (!passportExists) {
        console.error('❌ CRITICAL: Passport not found in wallet owned objects');
        console.error('Passport ID:', passport.id);
        console.error('Current wallet:', walletAddress);
        
        // Try to get the object directly to see if it exists and who owns it
        try {
          const passportObj = await suiClient.getObject({
            id: passport.id,
            options: {
              showOwner: true,
            },
          });

          if (!passportObj.data) {
            setSaveStatus({ 
              type: 'error', 
              message: `⚠️ Passport not found!\n\nThe passport (${passport.id.slice(0, 6)}...${passport.id.slice(-4)}) does not exist on the blockchain.\n\nPlease create a new passport with your current wallet.` 
            });
          } else {
            // Extract owner from the object using the shared helper function
            const actualOwner = extractOwnerAddress(passportObj.data?.owner);

            if (actualOwner && actualOwner.toLowerCase() !== walletAddress.toLowerCase()) {
              // Clear the invalid passport
              setPassport(null);
              setSaveStatus({ 
                type: 'error', 
                message: `⚠️ CRITICAL: Passport ownership mismatch!\n\nPassport ID: ${passport.id.slice(0, 6)}...${passport.id.slice(-4)}\nActual owner: ${actualOwner.slice(0, 6)}...${actualOwner.slice(-4)}\nYour wallet: ${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}\n\nPlease connect with the wallet that owns this passport, or create a new passport with your current wallet.` 
              });
            } else {
              setSaveStatus({ 
                type: 'error', 
                message: `⚠️ Passport ownership verification failed!\n\nUnable to verify passport ownership. Please refresh the page and try again.` 
              });
            }
          }
        } catch (getObjError) {
          console.error('Error getting passport object:', getObjError);
          setSaveStatus({ 
            type: 'error', 
            message: `⚠️ Passport not found!\n\nThe passport (${passport.id.slice(0, 6)}...${passport.id.slice(-4)}) may have been deleted or does not exist.\n\nPlease create a new passport with your current wallet.` 
          });
        }
        
        // Clear the invalid passport
        setPassport(null);
        return;
      }

      console.log('✅ Passport ownership verified via getOwnedObjects');
    } catch (error) {
      console.error('❌ Error verifying passport ownership:', error);
      setSaveStatus({ 
        type: 'error', 
        message: 'Failed to verify passport ownership. Please refresh the page and try again.' 
      });
      return;
    }

    if (isTransactionPending) {
      console.log('Transaction already pending...');
      return;
    }

    try {
      console.log('✅ Starting save process...');
      setSaving(true);
      setSaveStatus({ type: null, message: '' });

      // Get unanswered markets with new selections
      const unansweredMarkets = markets.filter(m => !picks.has(m.id));
      let marketsToAnswer = unansweredMarkets.filter(m => selectedPicks.has(m.id));

      console.log('unansweredMarkets:', unansweredMarkets.length);
      console.log('marketsToAnswer:', marketsToAnswer.length);

      if (marketsToAnswer.length === 0) {
        console.log('❌ No markets to answer');
        setSaveStatus({ type: 'error', message: 'No new picks to save' });
        setSaving(false);
        return;
      }

      console.log(`Preparing transaction for ${marketsToAnswer.length} picks...`);

      // Validate that market IDs are actual Sui object IDs (start with 0x and are 64 chars)
      const invalidMarkets = marketsToAnswer.filter(m => !m.id.match(/^0x[a-fA-F0-9]{64}$/));
      if (invalidMarkets.length > 0) {
        console.error('Invalid market IDs (not actual Sui object IDs):', invalidMarkets.map(m => m.id));
        setSaveStatus({ 
          type: 'error', 
          message: `Cannot save picks: Market objects not found on blockchain. Please ensure markets are created first. Invalid IDs: ${invalidMarkets.map(m => m.id).join(', ')}` 
        });
        setSaving(false);
        return;
      }

      // Final verification: Check passport ownership using getOwnedObjects before building transaction
      // This is critical - verify ownership one more time right before building the transaction
      // to catch any cases where wallet address changed between checks
      try {
        const finalOwnedPassports = await suiClient.getOwnedObjects({
          owner: walletAddress,
          filter: {
            StructType: `${PACKAGE_ID}::prediction::FanPassport`,
          },
          options: {
            showOwner: true,
          },
        });

        const passportStillOwned = finalOwnedPassports.data.some(
          obj => obj.data?.objectId === passport.id
        );

        if (!passportStillOwned) {
          console.error('❌ CRITICAL: Passport ownership changed before transaction!');
          console.error('Passport ID:', passport.id);
          console.error('Current wallet:', walletAddress);
          
          // Clear the invalid passport
          setPassport(null);
          setSaveStatus({ 
            type: 'error', 
            message: `⚠️ CRITICAL: Passport ownership mismatch!\n\nYour passport is not owned by your current wallet (${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}).\n\nPlease connect with the wallet that owns the passport, or create a new passport with your current wallet.` 
          });
          setSaving(false);
          return;
        }
      } catch (error) {
        console.error('❌ Error in final passport ownership verification:', error);
        setSaveStatus({ 
          type: 'error', 
          message: 'Failed to verify passport ownership before transaction. Please refresh and try again.' 
        });
        setSaving(false);
        return;
      }

      // Pre-check market objects to detect ownership issues before building transaction
      const marketOwnershipIssues: Array<{ marketId: string; owner: string }> = [];
      
      for (const market of marketsToAnswer) {
        try {
          const marketObj = await suiClient.getObject({
            id: market.id,
            options: {
              showOwner: true,
            },
          });

          if (marketObj.data?.owner) {
            // Check if market is shared (accessible to all) or owned
            const isShared = typeof marketObj.data.owner === 'object' && 'Shared' in marketObj.data.owner;
            
            if (!isShared) {
              // Market is owned, check if owned by current user
              const ownerAddress = extractOwnerAddress(marketObj.data.owner);
              if (ownerAddress && ownerAddress.toLowerCase() !== walletAddress?.toLowerCase()) {
                marketOwnershipIssues.push({
                  marketId: market.id,
                  owner: ownerAddress,
                });
              }
            }
          }
        } catch (error) {
          // If we can't check, proceed anyway - transaction will fail with clear error
          console.warn('Could not check market ownership:', market.id, error);
        }
      }

      // If there are ownership issues, show error before building transaction
      if (marketOwnershipIssues.length > 0) {
        const issueList = marketOwnershipIssues.map(m => 
          `  - Market ${m.marketId.slice(0, 6)}...${m.marketId.slice(-4)} (owned by ${m.owner.slice(0, 6)}...${m.owner.slice(-4)})`
        ).join('\n');

        setSaveStatus({
          type: 'error',
          message: `⚠️ Market Object Ownership Issue!\n\n` +
            `The following Market objects are owned by different addresses:\n\n${issueList}\n\n` +
            `Market objects should be shared objects (accessible to all users), not owned objects.\n\n` +
            `🔧 Solution:\n\n` +
            `The admin needs to convert existing Market objects to shared objects.\n\n` +
            `To fix this, run the conversion script:\n` +
            `\`cd scripts && npm run convert:markets\`\n\n` +
            `This will convert all existing Market objects from owned to shared.\n\n` +
            `After conversion, all users will be able to use the Market objects.\n\n` +
            `Note: This is a one-time operation. New Market objects are already created as shared objects.`
        });
        setSaving(false);
        return;
      }

      // Verify GlobalState is a shared object before building transaction
      try {
        const globalStateObj = await suiClient.getObject({
          id: GLOBAL_STATE_ID,
          options: {
            showOwner: true,
            showType: true,
          },
        });
        console.log('GlobalState object:', globalStateObj);
        console.log('GlobalState owner:', globalStateObj.data?.owner);
        if (globalStateObj.data?.owner && typeof globalStateObj.data.owner === 'object' && 'Shared' in globalStateObj.data.owner) {
          console.log('✅ GlobalState is confirmed as a shared object');
        } else {
          console.warn('⚠️ GlobalState may not be a shared object:', globalStateObj.data?.owner);
        }
      } catch (error) {
        console.error('Error fetching GlobalState:', error);
      }

      // First, verify passport's package ID matches markets
      let passportPackageId: string | null = null;
      try {
        const passportObj = await suiClient.getObject({
          id: passport.id,
          options: {
            showType: true,
          },
        });
        
        if (passportObj.data?.type) {
          const typeParts = passportObj.data.type.split('::');
          if (typeParts.length >= 2) {
            passportPackageId = typeParts[0];
            console.log(`📦 Detected passport package ID: ${passportPackageId}`);
          }
        }
      } catch (error) {
        console.error('Error fetching passport object for package ID:', error);
      }

      // Verify all markets exist and are shared objects before building transaction
      // Also collect the actual package ID from the first market's type
      const invalidMarketIds: string[] = [];
      let actualPackageId: string | null = null;
      
      for (const market of marketsToAnswer) {
        try {
          const marketObj = await suiClient.getObject({
            id: market.id,
            options: {
              showOwner: true,
              showType: true,
            },
          });
          
          if (!marketObj.data) {
            console.error(`❌ Market ${market.id} does not exist on chain`);
            invalidMarketIds.push(market.id);
            continue;
          }
          
          // Check if market is a shared object
          const isShared = marketObj.data.owner && 
                          typeof marketObj.data.owner === 'object' && 
                          'Shared' in marketObj.data.owner;
          
          if (!isShared) {
            console.warn(`⚠️ Market ${market.id} may not be a shared object:`, marketObj.data.owner);
            console.warn(`   Market type: ${marketObj.data.type}`);
          } else {
            console.log(`✅ Market ${market.id} is confirmed as a shared object`);
          }
          
          // Extract the actual package ID from the market type (only once)
          if (!actualPackageId && marketObj.data.type) {
            const actualType = marketObj.data.type || '';
            if (actualType.endsWith('::prediction::Market')) {
              const typeParts = actualType.split('::');
              if (typeParts.length >= 2) {
                actualPackageId = typeParts[0];
                console.log(`📦 Detected actual package ID from market: ${actualPackageId}`);
              }
            }
          }
          
          // Verify market type matches expected type
          // Note: Market type should end with ::prediction::Market
          // We allow different package IDs as markets might be created with different package versions
          const actualType = marketObj.data.type || '';
          if (!actualType.endsWith('::prediction::Market')) {
            console.warn(`⚠️ Market ${market.id} has unexpected type:`, actualType);
            console.warn(`   Expected type ending with: ::prediction::Market`);
            // Still allow it to proceed - the actual package ID will be used in the transaction
          } else if (actualPackageId && actualPackageId !== PACKAGE_ID) {
            // This warning is only shown once per transaction
            if (invalidMarketIds.length === 0) {
              console.warn(`⚠️ Markets were created with different package ID:`);
              console.warn(`   Actual package ID: ${actualPackageId}`);
              console.warn(`   Environment PACKAGE_ID: ${PACKAGE_ID}`);
              console.warn(`   Will use actual package ID for transaction.`);
            }
          }
        } catch (error: any) {
          console.error(`❌ Error fetching market ${market.id}:`, error);
          invalidMarketIds.push(market.id);
        }
      }
      
      // Filter out invalid markets
      if (invalidMarketIds.length > 0) {
        console.warn(`⚠️ Filtering out ${invalidMarketIds.length} invalid markets:`, invalidMarketIds);
        marketsToAnswer = marketsToAnswer.filter(m => !invalidMarketIds.includes(m.id));
        
        if (marketsToAnswer.length === 0) {
          setSaveStatus({ 
            type: 'error', 
            message: `Cannot save picks: ${invalidMarketIds.length} market(s) not found or invalid on blockchain. Please ensure markets are created and shared correctly.` 
          });
          setSaving(false);
          return;
        }
      }
      
      // Critical check: Passport and Market must have the same package ID
      if (passportPackageId && actualPackageId && passportPackageId !== actualPackageId) {
        console.error('❌ CRITICAL: Passport and Market have different package IDs!');
        console.error(`   Passport package ID: ${passportPackageId}`);
        console.error(`   Market package ID: ${actualPackageId}`);
        console.error(`   This will cause type mismatch errors.`);
        setSaveStatus({ 
          type: 'error', 
          message: `Cannot save picks: Passport and Markets were created with different package IDs.\n\nPassport: ${passportPackageId.slice(0, 10)}...\nMarkets: ${actualPackageId.slice(0, 10)}...\n\nPlease ensure your passport and markets are created with the same package version.` 
        });
        setSaving(false);
        return;
      }

      // Build a map of market IDs to answers for the batch transaction
      const marketAnswers = new Map<string, number>();
      for (const market of marketsToAnswer) {
        const answer = selectedPicks.get(market.id);
        if (answer !== undefined) {
          // Log each market being added for debugging
          console.log(`📝 Adding market to transaction: ${market.id} (answer: ${answer})`);
          console.log(`   Market type: ${market.market_type}, Event ID: ${market.event_id}`);
          marketAnswers.set(market.id, answer);
        }
      }

      // Validate that we have at least one market to answer
      if (marketAnswers.size === 0) {
        setSaveStatus({ 
          type: 'error', 
          message: 'No valid markets to answer' 
        });
        setSaving(false);
        return;
      }

      console.log(`📦 Preparing transaction for ${marketAnswers.size} markets`);
      console.log('📋 Market answers:', Array.from(marketAnswers.entries()));

      // Use the centralized transaction builder function
      // This ensures proper validation and consistent handling of shared objects
      // Use actual package ID if detected, otherwise use environment variable
      const packageIdToUse = actualPackageId || PACKAGE_ID;
      console.log(`📦 Package ID detection result:`);
      console.log(`   actualPackageId: ${actualPackageId}`);
      console.log(`   PACKAGE_ID (env): ${PACKAGE_ID}`);
      console.log(`   packageIdToUse: ${packageIdToUse}`);
      
      if (!actualPackageId) {
        console.warn(`⚠️ Could not detect actual package ID from markets. Using environment variable.`);
        console.warn(`   This may cause type mismatch if markets were created with different package ID.`);
      }
      
      let tx;
      try {
        tx = buildBatchAnswerMarketsTx(passport.id, marketAnswers, packageIdToUse);
      } catch (error: any) {
        console.error('❌ Error building transaction:', error);
        setSaveStatus({ 
          type: 'error', 
          message: `Failed to build transaction: ${error.message}` 
        });
        setSaving(false);
        return;
      }

      console.log('📤 Transaction details before signing:');
      console.log('  Transaction object:', tx);
      console.log('  Transaction blockData:', (tx as any).blockData);
      
      // Log the first moveCall to see what's being sent
      const blockData = (tx as any).blockData;
      if (blockData?.transactions && blockData.transactions.length > 0) {
        const firstCall = blockData.transactions[0];
        console.log('  First moveCall:', JSON.stringify(firstCall, null, 2));
        if (firstCall.kind === 'MoveCall') {
          console.log('  First moveCall arguments:', firstCall.arguments);
        }
      }

      console.log('Calling signAndExecuteTransactionAsync - this will trigger wallet popup');
      // This will trigger the wallet popup for user approval
      setSaveStatus({ 
        type: null, 
        message: 'Please approve the transaction in your wallet popup...' 
      });

      const result = await signAndExecuteTransactionAsync({
        transaction: tx,
      });
      
      console.log('Transaction completed:', result);
      console.log('Transaction digest:', result.digest);
      
      // Clear selections for markets that were just saved to prevent duplicate display
      // The picks will be updated by loadData() from the blockchain
      setSelectedPicks(prevSelectedPicks => {
        const updatedSelectedPicks = new Map(prevSelectedPicks);
        for (const market of marketsToAnswer) {
          // Remove from selections since it's now saved (will be in picks after loadData)
          updatedSelectedPicks.delete(market.id);
        }
        return updatedSelectedPicks;
      });
      
      // Wait a bit for the transaction to be indexed, then reload
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Reload data after transaction is confirmed
      // This will update picks with the saved values from blockchain
      await loadData();
      
      setSaveStatus({ type: 'success', message: `Successfully saved ${marketsToAnswer.length} picks!` });
    } catch (error: any) {
      console.error('Error saving picks:', error);
      
      // Handle user rejection gracefully
      if (error?.message?.includes('rejected') || error?.message?.includes('cancelled')) {
        console.log('User rejected or cancelled the transaction');
        setSaveStatus({ type: null, message: '' });
        return;
      }
      
      let errorMessage = error?.message || 'Failed to save picks';
      
      // Check for passport owner mismatch error or Market ownership error
      if (errorMessage.includes('Transaction was not signed by the correct sender') || 
          errorMessage.includes('is owned by account address') ||
          errorMessage.includes('Error checking transaction input objects')) {
        const ownerMatch = errorMessage.match(/is owned by account address (0x[a-fA-F0-9]+)/i);
        const signerMatch = errorMessage.match(/but given owner\/signer address is (0x[a-fA-F0-9]+)/i);
        const objectIdMatch = errorMessage.match(/Object (0x[a-fA-F0-9]+)/);
        
        if (ownerMatch && signerMatch) {
          const ownerAddress = ownerMatch[1];
          const signerAddress = signerMatch[1];
          
          // Check if this is a Market object issue (Market objects are owned by admin)
          const isMarketIssue = objectIdMatch && !passport?.id?.includes(objectIdMatch[1]);
          
          if (isMarketIssue) {
            // Market object ownership issue
            errorMessage = `⚠️ Market Object Ownership Issue!\n\n` +
              `The Market object you're trying to use is owned by:\n${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)}\n\n` +
              `But you're currently connected with:\n${signerAddress.slice(0, 6)}...${signerAddress.slice(-4)}\n\n` +
              `Market objects should be shared objects (accessible to all users), not owned objects.\n\n` +
              `🔧 Solution:\n\n` +
              `The admin needs to convert existing Market objects to shared objects.\n\n` +
              `To fix this, run the conversion script:\n` +
              `\`npm run convert:markets\`\n\n` +
              `This will convert all existing Market objects from owned to shared.\n\n` +
              `After conversion, all users will be able to use the Market objects.\n\n` +
              `Note: This is a one-time operation. New Market objects are already created as shared objects.`;
          } else if (objectIdMatch && passport && objectIdMatch[1] === passport.id) {
            // Passport ownership issue
            setPassport(null);
            errorMessage = `⚠️ Passport Ownership Error!\n\n` +
              `Your passport belongs to:\n${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)}\n\n` +
              `But you're currently connected with:\n${signerAddress.slice(0, 6)}...${signerAddress.slice(-4)}\n\n` +
              `🔧 Solutions:\n` +
              `1. Connect with the wallet that owns the passport (${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)})\n` +
              `2. Or create a new passport with your current wallet\n\n` +
              `Please refresh the page after switching wallets.`;
          } else {
            // Generic ownership mismatch
            errorMessage = `⚠️ Object Ownership Mismatch!\n\n` +
              `The object you're trying to use is owned by:\n${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)}\n\n` +
              `But you're currently connected with:\n${signerAddress.slice(0, 6)}...${signerAddress.slice(-4)}\n\n` +
              `🔧 Please connect with the wallet that owns the object, or contact support if this persists.`;
          }
        } else if (objectIdMatch && passport && objectIdMatch[1] === passport.id) {
          // Passport ownership issue (without full address match)
          setPassport(null);
          errorMessage = `⚠️ Passport Ownership Error!\n\nThe passport you're trying to use belongs to a different wallet address.\n\n🔧 Please:\n1. Connect with the wallet that created this passport\n2. Or create a new passport with your current wallet\n\nAfter switching wallets, please refresh the page.`;
        } else {
          errorMessage = '⚠️ Wallet address mismatch! The object you\'re trying to use belongs to a different wallet address.\n\nPlease connect with the correct wallet or contact support.\n\nAfter switching wallets, please refresh the page.';
        }
      }
      
      setSaveStatus({ type: 'error', message: errorMessage });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="loading">Loading picks...</div>
      </div>
    );
  }

  // Note: We still show markets even without passport, but user can't save picks

    return (
      <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ margin: 0, color: '#ffffff' }}>Winner Picks</h1>
        <button onClick={() => navigate('/dashboard')} className="btn-back">
          ← Back to Dashboard
        </button>
      </div>

      {!passport && (
        <div className="wallet-warning" style={{ background: '#fff3cd', color: '#856404', border: '1px solid #ffeeba', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
          <p style={{ margin: '0 0 0.5rem 0' }}>
            ⚠️ You can select fighters below, but you'll need a FanPassport to save your predictions.
          </p>
          <button onClick={() => navigate('/dashboard')} className="btn-primary" style={{ marginTop: '0.5rem' }}>
            Go to Dashboard to Create Passport
          </button>
        </div>
      )}
      
      {!connected && passport && (
        <div className="wallet-warning">
          ⚠️ Please connect your wallet to submit predictions
        </div>
      )}

      {saveStatus.type && (
        <div 
          className={`status-message ${saveStatus.type}`}
          style={{
            padding: '1rem',
            marginBottom: '1rem',
            borderRadius: '8px',
            border: `2px solid ${saveStatus.type === 'error' ? '#dc3545' : '#28a745'}`,
            background: saveStatus.type === 'error' ? '#f8d7da' : '#d4edda',
            color: saveStatus.type === 'error' ? '#721c24' : '#155724',
            fontWeight: 600,
            fontSize: '1rem',
          }}
        >
          {saveStatus.type === 'error' && '❌ '}
          {saveStatus.type === 'success' && '✅ '}
          {saveStatus.message}
        </div>
      )}
      
      {saveStatus.message && !saveStatus.type && (
        <div 
          style={{
            padding: '1rem',
            marginBottom: '1rem',
            borderRadius: '8px',
            border: '2px solid #007bff',
            background: '#d1ecf1',
            color: '#0c5460',
            fontWeight: 600,
            fontSize: '1rem',
          }}
        >
          ℹ️ {saveStatus.message}
        </div>
      )}

      {markets.length === 0 ? (
        <div style={{ padding: '2rem', textAlign: 'center', background: '#fff3cd', borderRadius: '8px', border: '1px solid #ffeeba', color: '#856404' }}>
          <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#856404' }}>No winner markets available.</p>
          <p style={{ fontSize: '0.9rem', color: '#856404' }}>Markets are loading from config files...</p>
          <button onClick={loadData} className="btn-primary" style={{ marginTop: '1rem' }}>
            Retry Loading Markets
          </button>
        </div>
      ) : (
        <>
          {/* Progress Indicator */}
          {(() => {
            const totalMarkets = markets.length;
            const selectedCount = Array.from(selectedPicks.keys()).filter(marketId => !picks.has(marketId)).length;
            const answeredCount = picks.size;
            const totalSelected = selectedCount + answeredCount;
            const allSelected = totalSelected === totalMarkets;
            
            return (
              <div style={{ 
                marginBottom: '1.5rem', 
                padding: '1rem', 
                background: allSelected ? '#d4edda' : '#f8f9fa', 
                borderRadius: '8px', 
                border: `2px solid ${allSelected ? '#28a745' : '#dee2e6'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem'
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '1.1rem', fontWeight: 600, color: allSelected ? '#155724' : '#495057' }}>
                      {allSelected ? '✅ All Fights Selected!' : `Selection Progress: ${totalSelected}/${totalMarkets}`}
                    </span>
                  </div>
                  <div style={{ 
                    width: '100%', 
                    height: '8px', 
                    background: '#e9ecef', 
                    borderRadius: '4px', 
                    overflow: 'hidden' 
                  }}>
                    <div style={{ 
                      width: `${(totalSelected / totalMarkets) * 100}%`, 
                      height: '100%', 
                      background: allSelected ? '#28a745' : '#007bff',
                      transition: 'width 0.3s ease',
                      borderRadius: '4px'
                    }} />
                  </div>
                </div>
                {allSelected && (
                  <div style={{ 
                    fontSize: '2rem', 
                    animation: 'pulse 2s infinite',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <span>🎉</span>
                    <span style={{ fontSize: '1rem', fontWeight: 600, color: '#155724' }}>Ready to Save!</span>
                  </div>
                )}
              </div>
            );
          })()}
          
          <div className="markets-list" style={{ background: 'white', padding: '2rem', borderRadius: '12px', color: '#1a1a1a' }}>
            {markets.map((market) => {
              const existingAnswer = picks.get(market.id);
              const selectedAnswer = selectedPicks.get(market.id) ?? existingAnswer;
              const isAnswered = existingAnswer !== undefined;
              const isResolved = market.resolved;
              const isCorrect = isResolved && existingAnswer !== undefined && existingAnswer === market.correct_answer;

              const fighter1Selected = selectedAnswer === 0;
              const fighter2Selected = selectedAnswer === 1;

              return (
                <div key={market.id} className="fight-card">
                  <div className="fight-card-header">
                  <h3>
                      {market.fighter1 || 'Fighter 1'} vs {market.fighter2 || 'Fighter 2'}
                  </h3>
                  {isAnswered && !isResolved && (
                      <span className="answered-badge">✓ Answered</span>
                  )}
                  {isResolved && existingAnswer !== undefined && (
                    <div className={`result-badge ${isCorrect ? 'correct' : 'incorrect'}`}>
                      {isCorrect ? '✅ Correct! +1 point' : '❌ Incorrect'}
                    </div>
                  )}
                  </div>
                  
                  {/* Fighter Images - Clickable */}
                  <div className="fighter-images">
                    <div 
                      className={`fighter-image-container ${fighter1Selected ? 'selected' : ''} ${isAnswered ? 'disabled' : 'clickable'}`}
                      onClick={() => !isAnswered && handleFighterSelect(market.id, 0)}
                      style={{ cursor: isAnswered ? 'default' : 'pointer' }}
                    >
                      <div className="fighter-image-wrapper">
                      <img 
                        src={getFighterImage(market.fighter1 || '')} 
                        alt={market.fighter1 || 'Fighter 1'}
                        className="fighter-image"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                      </div>
                      <p className="fighter-name">{market.fighter1 || 'Fighter 1'}</p>
                      {fighter1Selected && (
                        <div className="selection-indicator">⭕️</div>
                      )}
                    </div>
                    
                    <div className="vs-divider">VS</div>
                    
                    <div 
                      className={`fighter-image-container ${fighter2Selected ? 'selected' : ''} ${isAnswered ? 'disabled' : 'clickable'}`}
                      onClick={() => !isAnswered && handleFighterSelect(market.id, 1)}
                      style={{ cursor: isAnswered ? 'default' : 'pointer' }}
                    >
                      <div className="fighter-image-wrapper">
                      <img 
                        src={getFighterImage(market.fighter2 || '')} 
                        alt={market.fighter2 || 'Fighter 2'}
                        className="fighter-image"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                      </div>
                      <p className="fighter-name">{market.fighter2 || 'Fighter 2'}</p>
                      {fighter2Selected && (
                        <div className="selection-indicator">⭕️</div>
                      )}
                    </div>
                  </div>
                  
                  {/* Alternative selection buttons */}
                  <div className="fighter-buttons">
                    <button
                      className={`fighter-btn ${fighter1Selected ? 'selected' : ''} ${isAnswered ? 'disabled' : ''}`}
                      onClick={() => handleFighterSelect(market.id, 0)}
                      disabled={isAnswered}
                    >
                      Select {market.fighter1 || 'Fighter 1'}
                    </button>
                    <button
                      className={`fighter-btn ${fighter2Selected ? 'selected' : ''} ${isAnswered ? 'disabled' : ''}`}
                      onClick={() => handleFighterSelect(market.id, 1)}
                      disabled={isAnswered}
                    >
                      Select {market.fighter2 || 'Fighter 2'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {(() => {
            const hasUnsavedPicks = Array.from(selectedPicks.keys()).some(marketId => !picks.has(marketId));
            console.log('Button visibility check:', {
              hasUnsavedPicks,
              selectedPicksCount: selectedPicks.size,
              picksCount: picks.size,
              saving,
              isTransactionPending,
              markets: markets.length,
              passport: !!passport,
              connected,
            });
            
            // Always show button for debugging, but disable if conditions aren't met
            const canSave = passport && connected && hasUnsavedPicks && !isTransactionPending;
            
            return (
              <div style={{ marginTop: '2rem', textAlign: 'center' }}>
                <button
                  onClick={(e) => {
                    console.log('Save button clicked!', {
                      event: e,
                      passport: !!passport,
                      connected,
                      hasUnsavedPicks,
                      isTransactionPending,
                    });
                    e.preventDefault();
                    e.stopPropagation();
                    handleSavePicks();
                  }}
                  disabled={saving || isTransactionPending || !canSave}
                  className="btn-primary save-picks-btn"
                  style={{ 
                    padding: '1rem 2rem',
                    fontSize: '1.1rem',
                    fontWeight: 600,
                    cursor: (saving || isTransactionPending || !canSave) ? 'not-allowed' : 'pointer',
                    opacity: (saving || isTransactionPending || !canSave) ? 0.6 : 1,
                  }}
                >
                  {(saving || isTransactionPending) ? 'Processing...' : 'Save Fight Picks'}
                </button>
                {!canSave && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: '#666' }}>
                    {!passport && '⚠️ Create a FanPassport first'}
                    {passport && !connected && '⚠️ Connect your wallet'}
                    {passport && connected && !hasUnsavedPicks && '⚠️ No new picks to save'}
                  </div>
                )}
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}
