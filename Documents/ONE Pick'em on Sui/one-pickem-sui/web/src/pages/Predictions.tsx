import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  fetchMarkets,
  fetchMarketsByType,
  fetchFanPassport,
  fetchUserPicks,
} from '../lib/queries';
import type { Market, FanPassport, UserPick } from '../lib/types';
import { Transaction } from '@mysten/sui/transactions';
import { PACKAGE_ID, GLOBAL_STATE_ID } from '../lib/config';
import { useWallet } from '../lib/walletContext';
import { getFighterImage } from '../lib/fighterImages';

export default function Predictions() {
  const navigate = useNavigate();
  const { connected, address: walletAddress, signAndExecuteTransaction: walletSignFn } = useWallet();
  const [loading, setLoading] = useState(true);
  const [passport, setPassport] = useState<FanPassport | null>(null);
  const [fightMarkets, setFightMarkets] = useState<Market[]>([]);
  const [crystalMarkets, setCrystalMarkets] = useState<Market[]>([]);
  const [userPicks, setUserPicks] = useState<Map<string, number>>(new Map()); // marketId -> answer
  const [fightSelections, setFightSelections] = useState<Map<string, number>>(new Map()); // marketId -> answer
  const [crystalSelections, setCrystalSelections] = useState<Map<string, number>>(new Map()); // marketId -> answer
  const [selectedCrystalMarket, setSelectedCrystalMarket] = useState<Market | null>(null);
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
      console.log('⚠️ Wallet address changed in Predictions page - clearing passport state');
      console.log('Previous address:', prevWalletAddressRef.current);
      console.log('New address:', walletAddress);
      setPassport(null);
      setUserPicks(new Map());
      setFightSelections(new Map());
      setCrystalSelections(new Map());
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
      setLoading(false);
    }
  }, [walletAddress]);

  async function loadData() {
    try {
      setLoading(true);
      const address = walletAddress;
      if (!address) {
        alert('Please connect your wallet');
        navigate('/dashboard');
        return;
      }

      // Fetch passport
      const userPassport = await fetchFanPassport(address);
      setPassport(userPassport);

      if (!userPassport) {
        // User doesn't have a passport yet
        setLoading(false);
        return;
      }

      // Fetch all markets for event_id = 1 (ONE 173)
      const eventId = '1';
      const fightMarketsData = await fetchMarketsByType(eventId, 'winner');
      const crystalMarketsData = await fetchMarketsByType(eventId, 'crystal');
      
      setFightMarkets(fightMarketsData);
      setCrystalMarkets(crystalMarketsData);

      // Fetch existing picks
      const picks = await fetchUserPicks(address);
      const picksMap = new Map<string, number>();
      const fightSelectionsMap = new Map<string, number>();
      const crystalSelectionsMap = new Map<string, number>();

      for (const pick of picks) {
        picksMap.set(pick.market, pick.answer);
        
        // Pre-select existing picks
        if (fightMarketsData.find(m => m.id === pick.market)) {
          fightSelectionsMap.set(pick.market, pick.answer);
        }
        if (crystalMarketsData.find(m => m.id === pick.market)) {
          crystalSelectionsMap.set(pick.market, pick.answer);
        }
      }

      setUserPicks(picksMap);
      setFightSelections(fightSelectionsMap);
      setCrystalSelections(crystalSelectionsMap);
    } catch (error) {
      console.error('Error loading predictions data:', error);
      setSaveStatus({ type: 'error', message: 'Failed to load data' });
    } finally {
      setLoading(false);
    }
  }

  function handleFighterSelect(marketId: string, answer: number) {
    // Only allow selection if not already answered
    if (!userPicks.has(marketId)) {
      setFightSelections(new Map(fightSelections.set(marketId, answer)));
    }
  }

  function openCrystalModal(market: Market) {
    // Don't allow answering if already answered
    if (userPicks.has(market.id)) {
      return;
    }
    setSelectedCrystalMarket(market);
    // Pre-select if already selected
    const existingSelection = crystalSelections.get(market.id);
    if (existingSelection !== undefined) {
      // Modal will show the selection
    }
  }

  function closeCrystalModal() {
    setSelectedCrystalMarket(null);
  }

  function handleCrystalSelect(marketId: string, answerIndex: number) {
    if (!userPicks.has(marketId)) {
      setCrystalSelections(new Map(crystalSelections.set(marketId, answerIndex)));
      closeCrystalModal();
    }
  }

  function hasUnsavedChanges(): boolean {
    // Check if there are any new selections that don't have existing picks
    for (const [marketId, answer] of fightSelections.entries()) {
      if (!userPicks.has(marketId)) {
        return true;
      }
    }
    for (const [marketId, answer] of crystalSelections.entries()) {
      if (!userPicks.has(marketId)) {
        return true;
      }
    }
    return false;
  }

  async function savePredictions(marketType: 'fight' | 'crystal' | 'all') {
    if (!passport) {
      alert('You need a FanPassport to make predictions. Please create one first.');
      navigate('/dashboard');
      return;
    }

    try {
      setSaving(true);
      setSaveStatus({ type: null, message: '' });

      const address = walletAddress;
      if (!address) {
        alert('Please connect your wallet');
        return;
      }

      // Determine which markets to save
      let marketsToSave: Market[] = [];
      let selectionsToUse: Map<string, number>;

      if (marketType === 'fight') {
        marketsToSave = fightMarkets.filter(m => !userPicks.has(m.id) && fightSelections.has(m.id));
        selectionsToUse = fightSelections;
      } else if (marketType === 'crystal') {
        marketsToSave = crystalMarkets.filter(m => !userPicks.has(m.id) && crystalSelections.has(m.id));
        selectionsToUse = crystalSelections;
      } else {
        // all
        const fightMarketsToSave = fightMarkets.filter(m => !userPicks.has(m.id) && fightSelections.has(m.id));
        const crystalMarketsToSave = crystalMarkets.filter(m => !userPicks.has(m.id) && crystalSelections.has(m.id));
        marketsToSave = [...fightMarketsToSave, ...crystalMarketsToSave];
        selectionsToUse = new Map([...fightSelections, ...crystalSelections]);
      }

      if (marketsToSave.length === 0) {
        setSaveStatus({ type: 'error', message: 'No new predictions to save' });
        return;
      }

      // Build a single transaction that batches all new picks
      // This ensures atomicity: either all predictions are saved or none
      // We only include unanswered markets (filtered above by !userPicks.has(m.id))
      // This prevents double-submitting picks that already exist on-chain
      const tx = new Transaction();

      // Add all new picks to the same transaction
      // Each market that the user hasn't answered yet gets one moveCall
      for (const market of marketsToSave) {
        const answer = selectionsToUse.get(market.id);
        if (answer === undefined) continue;

        // Call answer_market for each new pick
        // Signature: answer_market(passport: &FanPassport, market: &Market, answer: u8, global_state: &mut GlobalState)
        tx.moveCall({
          target: `${PACKAGE_ID}::prediction::answer_market`,
          arguments: [
            tx.object(passport.id),        // FanPassport - user's passport object
            tx.object(market.id),          // Market - shared object (tx.object() handles both owned and shared)
            tx.pure.u8(answer),           // Answer (u8) - selected option index
            tx.object(GLOBAL_STATE_ID),    // GlobalState - shared state object (tx.object() handles both owned and shared)
          ],
        });
      }

      // Sign and execute transaction via wallet adapter
      // Check if wallet is connected
      if (!connected || !walletSignFn) {
        setSaveStatus({
          type: 'error',
          message: 'Please connect your wallet to submit predictions.',
        });
        setSaving(false);
        return;
      }

      console.log(`Preparing transaction for ${marketsToSave.length} predictions...`);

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
      
      setSaveStatus({
        type: 'success',
        message: `Successfully saved ${marketsToSave.length} prediction(s)!`,
      });

      // Reload data after transaction is confirmed
      await loadData();
    } catch (error: any) {
      console.error('Error saving predictions:', error);
      const errorMessage = error?.message || 'Failed to save predictions';
      setSaveStatus({ type: 'error', message: errorMessage });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="loading">Loading predictions...</div>
      </div>
    );
  }

  if (!passport) {
    return (
      <div className="container">
        <h1>Predictions</h1>
        <div className="no-passport-message">
          <p>You need a FanPassport to make predictions.</p>
          <button onClick={() => navigate('/dashboard')} className="btn-primary">
            Go to Dashboard to Create Passport
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Make Your Predictions</h1>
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

      <div className="predictions-layout">
        {/* Section A: Fight Picks */}
        <section className="predictions-section">
          <h2>Fight Picks</h2>
          {fightMarkets.length === 0 ? (
            <p>No fight markets available.</p>
          ) : (
            <div className="markets-list">
              {fightMarkets.map((market) => {
                const existingAnswer = userPicks.get(market.id);
                const selectedAnswer = fightSelections.get(market.id) ?? existingAnswer;
                const isAnswered = existingAnswer !== undefined;
                const isResolved = market.resolved;
                const isCorrect = isResolved && existingAnswer !== undefined && existingAnswer === market.correct_answer;

                return (
                  <div key={market.id} className="fight-card">
                    <h3>
                      Who will win: {market.fighter1 || 'Fighter 1'} vs {market.fighter2 || 'Fighter 2'}
                    </h3>
                    {isAnswered && !isResolved && (
                      <p className="answered-badge">Already answered</p>
                    )}
                    {isResolved && existingAnswer !== undefined && (
                      <div className={`result-badge ${isCorrect ? 'correct' : 'incorrect'}`}>
                        {isCorrect ? '✅ Correct! +1 point' : '❌ Incorrect'}
                      </div>
                    )}
                    {/* Fighter Images */}
                    <div className="fighter-images">
                      <div className="fighter-image-container">
                        <img 
                          src={getFighterImage(market.fighter1 || '')} 
                          alt={market.fighter1 || 'Fighter 1'}
                          className="fighter-image"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                          }}
                        />
                        <p className="fighter-name">{market.fighter1 || 'Fighter 1'}</p>
                      </div>
                      <div className="vs-divider">VS</div>
                      <div className="fighter-image-container">
                        <img 
                          src={getFighterImage(market.fighter2 || '')} 
                          alt={market.fighter2 || 'Fighter 2'}
                          className="fighter-image"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                          }}
                        />
                        <p className="fighter-name">{market.fighter2 || 'Fighter 2'}</p>
                      </div>
                    </div>
                    <div className="fighter-buttons">
                      <button
                        className={`fighter-btn ${selectedAnswer === 0 ? 'selected' : ''} ${isAnswered ? 'disabled' : ''}`}
                        onClick={() => handleFighterSelect(market.id, 0)}
                        disabled={isAnswered}
                      >
                        {market.fighter1 || 'Fighter 1'}
                      </button>
                      <button
                        className={`fighter-btn ${selectedAnswer === 1 ? 'selected' : ''} ${isAnswered ? 'disabled' : ''}`}
                        onClick={() => handleFighterSelect(market.id, 1)}
                        disabled={isAnswered}
                      >
                        {market.fighter2 || 'Fighter 2'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Section B: Crystal Ball */}
        <section className="predictions-section">
          <h2>Crystal Ball</h2>
          {crystalMarkets.length === 0 ? (
            <p>No crystal markets available.</p>
          ) : (
            <div className="crystal-grid">
              {crystalMarkets.map((market) => {
                const isAnswered = userPicks.has(market.id);
                const answer = userPicks.get(market.id);
                const selectedAnswer = crystalSelections.get(market.id);
                const isResolved = market.resolved;
                const isCorrect = isResolved && answer !== undefined && answer === market.correct_answer;

                return (
                  <div
                    key={market.id}
                    className={`crystal-card ${isAnswered ? 'answered' : ''} ${isResolved ? 'resolved' : ''}`}
                    onClick={() => !isResolved && openCrystalModal(market)}
                  >
                    <h3>{market.question || `Crystal Question ${market.id.slice(0, 8)}`}</h3>
                    {isAnswered && !isResolved && (
                      <p className="answered-badge">
                        Answered: {market.options?.[answer || 0] || `Option ${answer}`}
                      </p>
                    )}
                    {isResolved && answer !== undefined && (
                      <div className={`result-badge ${isCorrect ? 'correct' : 'incorrect'}`}>
                        {isCorrect ? (
                          <>✅ Correct! +1 point</>
                        ) : (
                          <>❌ Incorrect (Correct: {market.options?.[market.correct_answer] || `Option ${market.correct_answer}`})</>
                        )}
                      </div>
                    )}
                    {selectedAnswer !== undefined && !isAnswered && !isResolved && (
                      <p className="selected-badge">
                        Selected: {market.options?.[selectedAnswer] || `Option ${selectedAnswer}`}
                      </p>
                    )}
                    {!isAnswered && selectedAnswer === undefined && !isResolved && (
                      <p className="click-hint">Click to answer</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Save Buttons */}
      {hasUnsavedChanges() && (
        <div className="save-buttons">
          <button
            onClick={() => savePredictions('fight')}
            disabled={saving}
            className="btn-primary"
          >
            {saving ? 'Saving...' : 'Save Fight Picks'}
          </button>
          <button
            onClick={() => savePredictions('crystal')}
            disabled={saving}
            className="btn-primary"
          >
            {saving ? 'Saving...' : 'Save Crystal Picks'}
          </button>
          <button
            onClick={() => savePredictions('all')}
            disabled={saving}
            className="btn-primary btn-save-all"
          >
            {saving ? 'Saving...' : 'Save All Predictions'}
          </button>
        </div>
      )}

      {/* Crystal Ball Modal */}
      {selectedCrystalMarket && (
        <div className="modal-overlay" onClick={closeCrystalModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>{selectedCrystalMarket.question || 'Select an answer'}</h3>
            <div className="crystal-options">
              {selectedCrystalMarket.options?.map((option, index) => {
                const isSelected = crystalSelections.get(selectedCrystalMarket.id) === index;
                return (
                  <label key={index} className="crystal-option">
                    <input
                      type="radio"
                      name="crystal-answer"
                      value={index}
                      checked={isSelected}
                      onChange={() => handleCrystalSelect(selectedCrystalMarket.id, index)}
                    />
                    <span className={isSelected ? 'selected' : ''}>{option}</span>
                  </label>
                );
              })}
            </div>
            <div className="modal-actions">
              <button onClick={closeCrystalModal} className="btn-secondary">
                Cancel
              </button>
              {crystalSelections.has(selectedCrystalMarket.id) && (
                <button
                  onClick={() => {
                    const answer = crystalSelections.get(selectedCrystalMarket.id);
                    if (answer !== undefined) {
                      closeCrystalModal();
                    }
                  }}
                  className="btn-primary"
                >
                  Confirm
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

