import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { suiClient } from '../lib/suiClient';
import { fetchMarketsByType, fetchUserPicks, fetchFanPassport, extractOwnerAddress } from '../lib/queries';
import type { Market, UserPick, FanPassport } from '../lib/types';
import { Transaction } from '@mysten/sui/transactions';
import { PACKAGE_ID, GLOBAL_STATE_ID } from '../lib/config';
import { useWallet } from '../lib/walletContext';
import { signAndExecuteTransaction } from '../lib/wallet';

export default function Crystal() {
  const navigate = useNavigate();
  const { connected, address: walletAddress, signAndExecuteTransaction: walletSignFn } = useWallet();
  const [loading, setLoading] = useState(true);
  const [passport, setPassport] = useState<FanPassport | null>(null);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [picks, setPicks] = useState<Map<string, number>>(new Map());
  const [selections, setSelections] = useState<Map<string, number>>(new Map()); // Temporary selections before saving
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({
    type: null,
    message: '',
  });

  // Track previous wallet address to detect changes
  const prevWalletAddressRef = useRef<string | null>(null);

  useEffect(() => {
    // If wallet address changed, immediately clear passport to prevent using wrong passport
    if (prevWalletAddressRef.current !== null && prevWalletAddressRef.current !== walletAddress) {
      console.log('⚠️ Wallet address changed in Crystal page - clearing passport state');
      console.log('Previous address:', prevWalletAddressRef.current);
      console.log('New address:', walletAddress);
      setPassport(null);
      setPicks(new Map());
      setSelections(new Map());
      setSaveStatus({ type: null, message: '' });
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
      setSelections(new Map());
      setMarkets([]);
      setLoading(false);
    }
  }, [walletAddress]);

  async function loadData() {
    try {
      setLoading(true);
      // Use walletAddress from useWallet hook instead of getCurrentAddress()
      // This ensures we always use the currently connected wallet address
      const address = walletAddress;
      if (!address) {
        setLoading(false);
        return;
      }

      // Fetch passport
      const userPassport = await fetchFanPassport(address);
      
      // fetchFanPassport now validates ownership, so if it returns null, 
      // it means either no passport exists or ownership doesn't match
      if (userPassport) {
        // Double-check: verify passport object ownership directly
        try {
          const passportObj = await suiClient.getObject({
            id: userPassport.id,
            options: {
              showOwner: true,
            },
          });
          
          if (passportObj.data?.owner) {
            const actualOwner = typeof passportObj.data.owner === 'string' 
              ? passportObj.data.owner 
              : 'owner' in passportObj.data.owner 
                ? (passportObj.data.owner as any).owner 
                : null;
            
            if (actualOwner && actualOwner.toLowerCase() !== address.toLowerCase()) {
              console.warn('⚠️ Passport owner mismatch detected via direct object fetch');
              console.warn('Passport owner:', actualOwner);
              console.warn('Current wallet:', address);
              setPassport(null);
              setSaveStatus({ 
                type: 'error', 
                message: `⚠️ Passport owner mismatch!\n\nYour passport belongs to: ${actualOwner.slice(0, 6)}...${actualOwner.slice(-4)}\nBut you're connected with: ${address.slice(0, 6)}...${address.slice(-4)}\n\nPlease connect with the wallet that owns the passport (${actualOwner.slice(0, 6)}...${actualOwner.slice(-4)}), or create a new passport with the current wallet.` 
              });
              setLoading(false);
              return;
            }
          }
        } catch (error) {
          console.error('Error verifying passport ownership:', error);
          // If verification fails, don't use the passport to be safe
          setPassport(null);
          setLoading(false);
          return;
        }
      }
      
      setPassport(userPassport);

      if (!userPassport) {
        setLoading(false);
        return;
      }

      // Fetch crystal markets
      const crystalMarkets = await fetchMarketsByType('1', 'crystal');
      setMarkets(crystalMarkets);

      // Fetch existing picks
      const userPicks = await fetchUserPicks(address);
      const picksMap = new Map<string, number>();
      // Don't add saved picks to selections - they should only show as "Answered", not "Selected"
      // selections should only contain unsaved temporary selections
      const selectionsMap = new Map<string, number>();

      for (const pick of userPicks) {
        const market = crystalMarkets.find(m => m.id === pick.market);
        if (market) {
          picksMap.set(pick.market, pick.answer);
          // Don't add to selectionsMap - saved picks should only appear in picksMap
          // This prevents duplicate display of "Selected" and "Answered"
        }
      }

      setPicks(picksMap);
      // Only set selections if there are unsaved selections, otherwise clear them
      // Preserve any existing unsaved selections that haven't been saved yet
      setSelections(prevSelections => {
        const updatedSelections = new Map<string, number>();
        // Only keep selections for markets that are NOT in picksMap (unsaved selections)
        for (const [marketId, answer] of prevSelections.entries()) {
          if (!picksMap.has(marketId)) {
            updatedSelections.set(marketId, answer);
          }
        }
        return updatedSelections;
      });
    } catch (error) {
      console.error('Error loading crystal markets:', error);
      setSaveStatus({ type: 'error', message: 'Failed to load data' });
    } finally {
      setLoading(false);
    }
  }

  function openModal(market: Market) {
    // Don't allow answering if already answered
    if (picks.has(market.id)) {
      return;
    }
    setSelectedMarket(market);
  }

  function closeModal() {
    setSelectedMarket(null);
  }

  function handleSelect(marketId: string, answerIndex: number) {
    // Only allow selection if not already answered
    if (!picks.has(marketId)) {
      setSelections(new Map(selections.set(marketId, answerIndex)));
      closeModal();
    }
  }

  function hasUnsavedChanges(): boolean {
    // Check if there are any new selections that don't have existing picks
    for (const [marketId, answer] of selections.entries()) {
      if (!picks.has(marketId)) {
        return true;
      }
    }
    return false;
  }

  async function saveAllPicks() {
    if (!passport) {
      alert('You need a FanPassport to make predictions. Please create one first.');
      navigate('/dashboard');
      return;
    }

    try {
      setSaving(true);
      setSaveStatus({ type: null, message: '' });

      // Use walletAddress from useWallet hook instead of getCurrentAddress()
      const address = walletAddress;
      if (!address) {
        alert('Please connect your wallet');
        return;
      }

      // Validate passport ID is a valid Sui object ID
      if (!passport.id || !passport.id.match(/^0x[a-fA-F0-9]{64}$/)) {
        console.error('❌ Invalid passport ID:', passport.id);
        setSaveStatus({ 
          type: 'error', 
          message: 'Invalid passport. Please refresh the page or create a new passport.' 
        });
        setPassport(null);
        setSaving(false);
        return;
      }

      // CRITICAL: Verify passport ownership directly from blockchain before proceeding
      try {
        const passportObj = await suiClient.getObject({
          id: passport.id,
          options: {
            showOwner: true,
          },
        });
        
        const actualOwner = extractOwnerAddress(passportObj.data?.owner);
        
        if (!actualOwner) {
          console.error('❌ Passport object has no owner information');
          setSaveStatus({ 
            type: 'error', 
            message: 'Failed to verify passport ownership. The passport may not exist on the blockchain.' 
          });
          setPassport(null);
          setSaving(false);
          return;
        }
        
        if (actualOwner.toLowerCase() !== address.toLowerCase()) {
          console.error('❌ CRITICAL: Passport ownership verification failed');
          console.error('Passport ID:', passport.id);
          console.error('Passport actual owner:', actualOwner);
          console.error('Current wallet:', address);
          setSaveStatus({ 
            type: 'error', 
            message: `⚠️ CRITICAL: Passport ownership mismatch!\n\nPassport ID: ${passport.id.slice(0, 6)}...${passport.id.slice(-4)}\nActual owner: ${actualOwner.slice(0, 6)}...${actualOwner.slice(-4)}\nYour wallet: ${address.slice(0, 6)}...${address.slice(-4)}\n\nPlease connect with the wallet that owns this passport, or create a new passport with your current wallet.` 
          });
          // Clear the invalid passport
          setPassport(null);
          setSaving(false);
          return;
        }
        
        console.log('✅ Passport ownership verified:', actualOwner);
      } catch (error) {
        console.error('❌ Error verifying passport ownership:', error);
        setSaveStatus({ 
          type: 'error', 
          message: 'Failed to verify passport ownership. Please refresh the page and try again.' 
        });
        setSaving(false);
        return;
      }

      // Filter markets that have new selections but haven't been answered yet
      const marketsToSave = markets.filter(m => !picks.has(m.id) && selections.has(m.id));

      if (marketsToSave.length === 0) {
        setSaveStatus({ type: 'error', message: 'No new predictions to save' });
        return;
      }

      // Validate that market IDs are actual Sui object IDs (start with 0x and are 64 chars)
      // Filter out placeholder IDs like "crystal-1-1" which are not valid Sui object IDs
      const validMarketsToSave = marketsToSave.filter(m => m.id.match(/^0x[a-fA-F0-9]{64}$/));
      const invalidMarkets = marketsToSave.filter(m => !m.id.match(/^0x[a-fA-F0-9]{64}$/));
      
      if (invalidMarkets.length > 0) {
        console.error('Invalid market IDs (not actual Sui object IDs):', invalidMarkets.map(m => m.id));
        setSaveStatus({ 
          type: 'error', 
          message: `Cannot save predictions: Market objects not found on blockchain. Please ensure crystal markets are created first. Invalid IDs: ${invalidMarkets.map(m => m.id).join(', ')}` 
        });
        setSaving(false);
        return;
      }

      if (validMarketsToSave.length === 0) {
        setSaveStatus({ type: 'error', message: 'No valid markets to save. Please ensure markets are created on the blockchain first.' });
        setSaving(false);
        return;
      }

      // Build a single transaction that batches all new picks
      const tx = new Transaction();

      // Add all new picks to the same transaction
      for (const market of validMarketsToSave) {
        const answer = selections.get(market.id);
        if (answer === undefined) continue;

        tx.moveCall({
          target: `${PACKAGE_ID}::prediction::answer_market`,
          arguments: [
            tx.object(passport.id),        // FanPassport (owned by user)
            tx.object(market.id),          // Market (shared object - tx.object() handles both owned and shared)
            tx.pure.u8(answer),           // Answer
            tx.object(GLOBAL_STATE_ID),    // GlobalState (shared object - tx.object() handles both owned and shared)
          ],
        });
      }

      // Check if wallet is connected
      if (!connected || !walletSignFn) {
        setSaveStatus({
          type: 'error',
          message: 'Please connect your wallet to submit predictions.',
        });
        setSaving(false);
        return;
      }

      console.log(`Preparing transaction for ${validMarketsToSave.length} predictions...`);

      // Import the wallet utility
      const { signAndExecuteTransaction } = await import('../lib/wallet');
      
      console.log('Requesting wallet signature...');
      // This will trigger the wallet popup for user approval
      setSaveStatus({
        type: null,
        message: 'Please approve the transaction in your wallet popup...',
      });
      
      // Execute transaction using connected wallet
      // This will trigger the wallet popup for user approval
      const result = await signAndExecuteTransaction(tx, walletSignFn);
      
      console.log('Transaction result:', result);
      
      // Clear selections for markets that were just saved to prevent duplicate display
      setSelections(prevSelections => {
        const updatedSelections = new Map(prevSelections);
        for (const market of validMarketsToSave) {
          updatedSelections.delete(market.id);
        }
        return updatedSelections;
      });
      
      setSaveStatus({
        type: 'success',
        message: `Successfully saved ${validMarketsToSave.length} prediction(s)!`,
      });

      // Wait a bit for the transaction to be indexed, then reload
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Reload data after transaction is confirmed
      // This will update picks with the saved values and clear selections
      await loadData();
    } catch (error: any) {
      console.error('Error saving predictions:', error);
      let errorMessage = error?.message || 'Failed to save predictions';
      
      // Check for passport owner mismatch error
      if (errorMessage.includes('Transaction was not signed by the correct sender') || 
          errorMessage.includes('is owned by account address') ||
          errorMessage.includes('Error checking transaction input objects')) {
        const passportOwnerMatch = errorMessage.match(/is owned by account address ([a-fA-F0-9]+)/);
        const signerMatch = errorMessage.match(/but given owner\/signer address is ([a-fA-F0-9]+)/);
        
        if (passportOwnerMatch && signerMatch) {
          const passportOwner = passportOwnerMatch[1];
          const currentSigner = signerMatch[1];
          
          // Clear the invalid passport from state
          setPassport(null);
          
          errorMessage = `⚠️ Wallet Address Mismatch!\n\nYour passport belongs to:\n${passportOwner.slice(0, 6)}...${passportOwner.slice(-4)}\n\nBut you're currently connected with:\n${currentSigner.slice(0, 6)}...${currentSigner.slice(-4)}\n\n🔧 Solutions:\n1. Connect with the wallet that owns the passport (${passportOwner.slice(0, 6)}...${passportOwner.slice(-4)})\n2. Or create a new passport with your current wallet\n\nPlease refresh the page after switching wallets.`;
        } else {
          // Try to extract object ID from error message
          const objectIdMatch = errorMessage.match(/Object (0x[a-fA-F0-9]+)/);
          if (objectIdMatch && passport) {
            const objectId = objectIdMatch[1];
            if (objectId === passport.id) {
              // Clear the invalid passport
              setPassport(null);
              errorMessage = `⚠️ Passport Ownership Error!\n\nThe passport you're trying to use belongs to a different wallet address.\n\n🔧 Please:\n1. Connect with the wallet that created this passport\n2. Or create a new passport with your current wallet\n\nAfter switching wallets, please refresh the page.`;
            }
          } else {
            errorMessage = '⚠️ Wallet address mismatch! Your passport belongs to a different wallet address.\n\nPlease connect with the correct wallet or create a new passport.\n\nAfter switching wallets, please refresh the page.';
          }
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
        <div className="loading">Loading crystal markets...</div>
      </div>
    );
  }

  if (!passport) {
    return (
      <div className="container">
        <h1>Crystal Ball</h1>
        <div className="no-passport-message" style={{
          padding: '2rem',
          textAlign: 'center',
          background: 'rgba(255, 255, 255, 0.05)',
          borderRadius: '12px',
          marginTop: '2rem',
        }}>
          <h2>No Passport Found</h2>
          <p style={{ marginBottom: '1rem' }}>
            You need a FanPassport to make predictions.
          </p>
          {walletAddress && (
            <div style={{
              background: 'rgba(0, 0, 0, 0.2)',
              borderRadius: '8px',
              padding: '1rem',
              marginBottom: '1rem',
              fontSize: '0.9rem',
            }}>
              <p><strong>Current wallet:</strong> {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}</p>
              <p style={{ marginTop: '0.5rem', color: '#a0a0a0' }}>
                You can create a new passport for this address, or switch to an address that already has a passport.
              </p>
            </div>
          )}
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => navigate('/dashboard')} className="btn-primary">
              Go to Dashboard to Create Passport
            </button>
            {!connected && (
              <button onClick={() => navigate('/dashboard')} className="btn-secondary">
                Connect Wallet First
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Crystal Ball</h1>
      <button onClick={() => navigate('/dashboard')} className="btn-back">
        ← Back to Dashboard
      </button>

      {!connected && (
        <div className="wallet-warning">
          ⚠️ Please connect your wallet to submit predictions
        </div>
      )}

      {saveStatus.type && (
        <div className={`status-message ${saveStatus.type}`}>
          {saveStatus.message}
        </div>
      )}

      {markets.length === 0 ? (
        <p>No crystal markets available.</p>
      ) : (
        <>
          <div className="crystal-grid">
            {markets.map((market) => {
              const existingAnswer = picks.get(market.id);
              const unsavedSelection = selections.get(market.id); // Only unsaved selections
              const isAnswered = existingAnswer !== undefined;
              const isResolved = market.resolved;
              const isCorrect = isResolved && existingAnswer !== undefined && existingAnswer === market.correct_answer;

              return (
                <div
                  key={market.id}
                  className={`crystal-card ${isAnswered ? 'answered' : ''} ${isResolved ? 'resolved' : ''}`}
                  onClick={() => !isResolved && openModal(market)}
                >
                  <h3>{market.question || `Crystal Market ${market.id.slice(0, 8)}`}</h3>
                  {/* Only show "Selected" if there's an unsaved selection (not already answered) */}
                  {unsavedSelection !== undefined && !isAnswered && !isResolved && (
                    <p className="answered-badge">
                      Selected: {market.options?.[unsavedSelection - 1] || `Option ${unsavedSelection}`}
                    </p>
                  )}
                  {/* Only show "Answered" if the pick is saved (exists in picks) */}
                  {isAnswered && !isResolved && existingAnswer !== undefined && (
                    <p className="answered-badge">
                      Answered: {market.options?.[existingAnswer - 1] || `Option ${existingAnswer}`}
                    </p>
                  )}
                  {isResolved && existingAnswer !== undefined && (
                    <div className={`result-badge ${isCorrect ? 'correct' : 'incorrect'}`}>
                      {isCorrect ? (
                        <>✅ Correct! +1 point</>
                      ) : (
                        <>❌ Incorrect (Correct: {market.options?.[market.correct_answer - 1] || `Option ${market.correct_answer}`})</>
                      )}
                    </div>
                  )}
                  {/* Show "Click to answer" only if not answered and no unsaved selection */}
                  {!isAnswered && unsavedSelection === undefined && !isResolved && <p className="click-hint">Click to answer</p>}
                </div>
              );
            })}
          </div>

          {/* Save All Button */}
          {hasUnsavedChanges() && (
            <div className="save-buttons">
              <button
                onClick={saveAllPicks}
                disabled={saving || !connected}
                className="btn-primary btn-save-all"
              >
                {saving ? 'Saving...' : 'Save All Predictions'}
              </button>
            </div>
          )}
        </>
      )}

      {/* Modal */}
      {selectedMarket && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{selectedMarket.question || 'Crystal Market'}</h2>
            <div className="options-list">
              {selectedMarket.options?.map((option, index) => {
                const answerIndex = index + 1; // Answers are 1-indexed
                const isSelected = selections.get(selectedMarket.id) === answerIndex;
                return (
                  <button
                    key={index}
                    className={`option-btn ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleSelect(selectedMarket.id, answerIndex)}
                  >
                    {option}
                  </button>
                );
              }) || (
                // Fallback if options not provided
                <>
                  <button
                    className={`option-btn ${selections.get(selectedMarket.id) === 1 ? 'selected' : ''}`}
                    onClick={() => handleSelect(selectedMarket.id, 1)}
                  >
                    Option 1
                  </button>
                  <button
                    className={`option-btn ${selections.get(selectedMarket.id) === 2 ? 'selected' : ''}`}
                    onClick={() => handleSelect(selectedMarket.id, 2)}
                  >
                    Option 2
                  </button>
                </>
              )}
            </div>
            <div className="modal-actions">
              <button onClick={closeModal} className="btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
