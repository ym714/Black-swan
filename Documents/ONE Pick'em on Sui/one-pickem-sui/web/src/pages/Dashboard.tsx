import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  fetchConfig,
  fetchEvent,
  fetchMarkets,
  fetchFanPassport,
  fetchUserPicks,
  computeDashboardStats,
  fetchAchievementNFT,
  fetchPassportNFT,
  extractOwnerAddress,
} from '../lib/queries';
import type { Event, Market, FanPassport, UserPick, AchievementNFT, PassportNFT } from '../lib/types';
import { Transaction } from '@mysten/sui/transactions';
import { PACKAGE_ID, GLOBAL_STATE_ID } from '../lib/config';
import { suiClient } from '../lib/suiClient';
import { UniswapWalletButton } from '../components/wallet/UniswapWalletButton';
import { buildMintPassportTx } from '../lib/tx';
import { useWallet } from '../lib/walletContext';

export default function Dashboard() {
  const navigate = useNavigate();
  const { connected, address: walletAddress, signAndExecuteTransaction: walletSignFn } = useWallet();
  const [isTransactionPending, setIsTransactionPending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [event, setEvent] = useState<Event | null>(null);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [passport, setPassport] = useState<FanPassport | null>(null);
  const [picks, setPicks] = useState<UserPick[]>([]);
  const [passportNFT, setPassportNFT] = useState<PassportNFT | null>(null);
  const [achievementNFT, setAchievementNFT] = useState<AchievementNFT | null>(null);
  const [stats, setStats] = useState({
    total_winner: 0,
    total_crystal: 0,
    answered_winner: 0,
    answered_crystal: 0,
    current_points: 0,
    one_173_points: 0,
    resolved_winner: 0,
    resolved_crystal: 0,
    correct_winner: 0,
    correct_crystal: 0,
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const address = walletAddress;

      const config = await fetchConfig();
      if (!config) {
        console.warn('Config not found - continuing without config (development mode)');
        // Continue execution even without config for development
      }

      const eventId = '1';
      const eventData = await fetchEvent(eventId);
      setEvent(eventData);

      const marketsData = await fetchMarkets(eventId);
      setMarkets(marketsData);

      let picksData: UserPick[] = [];
      if (address) {
        const passportData = await fetchFanPassport(address);
        
        // Verify passport ownership if passport exists
        if (passportData) {
          // Double-check ownership by querying the object directly
          try {
            const passportObj = await (await import('../lib/suiClient')).suiClient.getObject({
              id: passportData.id,
              options: {
                showOwner: true,
              },
            });
            
            const actualOwner = extractOwnerAddress(passportObj.data?.owner);
            
            if (actualOwner && actualOwner.toLowerCase() !== address.toLowerCase()) {
              console.error('❌ CRITICAL: Passport owner mismatch in Dashboard loadData!');
              console.error('Passport ID:', passportData.id);
              console.error('Passport owner:', actualOwner);
              console.error('Current wallet:', address);
              // Don't set passport if owner doesn't match
              setPassport(null);
            } else if (!actualOwner) {
              console.warn('⚠️ Could not verify passport ownership in Dashboard');
              // For safety, don't set passport if we can't verify ownership
              setPassport(null);
            } else {
              // Owner matches, set passport
              setPassport(passportData);
            }
          } catch (error) {
            console.error('Error verifying passport ownership in Dashboard:', error);
            // If verification fails, don't use the passport to be safe
            setPassport(null);
          }
        } else {
          setPassport(null);
        }

        picksData = await fetchUserPicks(address);
        setPicks(picksData);

        const passportNftData = await fetchPassportNFT(address);
        setPassportNFT(passportNftData);

        const nftData = await fetchAchievementNFT(address);
        setAchievementNFT(nftData);
      } else {
        // Clear user-specific data when wallet is disconnected
        setPassport(null);
        setPicks([]);
        setPassportNFT(null);
        setAchievementNFT(null);
      }

      const computedStats = computeDashboardStats(marketsData, picksData);
      setStats(computedStats);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }, [walletAddress]);

  useEffect(() => {
    loadData();
    
    // Poll for updates every 30 seconds
    const interval = setInterval(() => {
      loadData();
    }, 30000);
    
    return () => clearInterval(interval);
  }, [loadData]);

  // Recompute stats when markets or picks change
  useEffect(() => {
    if (markets.length > 0) {
      const computedStats = computeDashboardStats(markets, picks);
      setStats(computedStats);
    }
  }, [markets, picks]);

  async function handleMintPassport() {
    if (!connected || !walletAddress) {
      alert('Please connect your wallet first');
      return;
    }

    if (isTransactionPending) {
      console.log('Transaction already pending...');
      return;
    }

    try {
      console.log('handleMintPassport: Starting...');
      console.log('PACKAGE_ID:', PACKAGE_ID);
      console.log('GLOBAL_STATE_ID:', GLOBAL_STATE_ID);
      
      if (!PACKAGE_ID || !GLOBAL_STATE_ID) {
        alert('Configuration error: PACKAGE_ID or GLOBAL_STATE_ID is not set. Please check your .env file.');
        return;
      }
      
      // Verify the function target
      const functionTarget = `${PACKAGE_ID}::prediction::create_passport`;
      console.log('Function target:', functionTarget);
      
      // Verify GlobalState is a shared object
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
      
      // Build transaction with explicit sender address to ensure ownership is transferred correctly
      const tx = buildMintPassportTx(undefined, walletAddress);
      console.log('Transaction built with sender:', walletAddress);
      console.log('Transaction:', tx);
      
      // Log transaction details for debugging
      try {
        const txData = (tx as any).blockData;
        if (txData && txData.transactions) {
          console.log('Transaction data:', JSON.stringify(txData.transactions, null, 2));
        }
      } catch (e) {
        console.log('Could not serialize transaction data:', e);
      }
      
      // Import the wallet utility
      const { signAndExecuteTransaction } = await import('../lib/wallet');
      
      console.log('Requesting wallet signature...');
      // This will trigger the wallet popup for user approval
      setIsTransactionPending(true);
      
      // Execute transaction using connected wallet
      // This will trigger the wallet popup for user approval
      const result = await signAndExecuteTransaction(tx, walletSignFn);
      
      console.log('Passport minted successfully:', result);
      console.log('Transaction digest:', result.digest);
      console.log('Object changes:', result.objectChanges);
      
      // Extract passport ID directly from transaction objectChanges
      // This is the most reliable way to get the created passport
      let createdPassportId: string | null = null;
      let createdPassportNftId: string | null = null;
      
      if (result.objectChanges) {
        for (const change of result.objectChanges) {
          if (change.type === 'created') {
            const objectType = (change as any).objectType || '';
            if (objectType.includes('FanPassport')) {
              createdPassportId = (change as any).objectId;
              console.log('✅ Created passport ID from transaction:', createdPassportId);
            } else if (objectType.includes('PassportNFT')) {
              createdPassportNftId = (change as any).objectId;
              console.log('✅ Created passport NFT ID from transaction:', createdPassportNftId);
            }
          }
        }
      }
      
      // Wait a bit for the transaction to be indexed
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // If we found the passport ID, verify it's owned by the current wallet
      if (createdPassportId && walletAddress) {
        try {
          const passportObj = await (await import('../lib/suiClient')).suiClient.getObject({
            id: createdPassportId,
            options: {
              showOwner: true,
            },
          });
          
          // Extract owner from the object using the shared helper function
          const passportOwner = extractOwnerAddress(passportObj.data?.owner);
          
          console.log('Passport owner from blockchain:', passportOwner);
          console.log('Current wallet address:', walletAddress);
          
          if (passportOwner && passportOwner.toLowerCase() !== walletAddress.toLowerCase()) {
            console.error('❌ CRITICAL: Passport owner mismatch after creation!');
            console.error('Passport owner:', passportOwner);
            console.error('Current wallet:', walletAddress);
            alert(`⚠️ Warning: Passport was created with address ${passportOwner.slice(0, 6)}...${passportOwner.slice(-4)}, but you're currently connected with ${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}.\n\nPlease connect with the wallet that created the passport.`);
          } else {
            console.log('✅ Passport owner matches current wallet');
          }
        } catch (e) {
          console.warn('Could not verify passport ownership:', e);
        }
      }
      
      // Reload all data
      await loadData();
      
      // Reload data multiple times to ensure we get the new passport and NFT
      let retries = 10;
      let passportFound = false;
      let nftFound = false;
      let newPassport: FanPassport | null = null;
      let newNFT: PassportNFT | null = null;
      
      // Import query functions
      const { fetchFanPassport, fetchPassportNFT } = await import('../lib/queries');
      
      while (retries > 0 && (!passportFound || !nftFound)) {
        console.log(`Checking for passport and NFT... (${retries} retries left)`);
        
        if (walletAddress) {
          // Fetch directly to check if they exist
          const fetchedPassport = await fetchFanPassport(walletAddress);
          const fetchedNFT = await fetchPassportNFT(walletAddress);
          
          console.log('Fetched passport:', fetchedPassport ? 'Found' : 'Not found');
          console.log('Fetched NFT:', fetchedNFT ? 'Found' : 'Not found');
          
          if (fetchedPassport) {
            passportFound = true;
            newPassport = fetchedPassport;
            console.log('Passport set:', fetchedPassport.id);
          }
          if (fetchedNFT) {
            nftFound = true;
            newNFT = fetchedNFT;
            console.log('NFT set:', fetchedNFT.id);
          }
          
          if (passportFound && nftFound) {
            console.log('✅ Passport and NFT loaded successfully!');
            break;
          }
        }
        
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, 2000));
        retries--;
      }
      
      // Update state immediately if we found the data
      // Use React's functional update to ensure state is set correctly
      if (newPassport) {
        setPassport(newPassport);
      }
      if (newNFT) {
        setPassportNFT(newNFT);
      }
      
      // Force a re-render by ensuring loading is false
      // Use setTimeout to ensure state updates are processed before setting loading to false
      setTimeout(() => {
        setLoading(false);
      }, 0);
      
      // Reload all data in the background (but preserve passport/NFT if we found them)
      if (passportFound && nftFound) {
        // We already have the passport and NFT, so reload other data
        // but preserve the passport and NFT we just set
        const currentPassport = newPassport;
        const currentNFT = newNFT;
        
        loadData().then(() => {
          // After loadData completes, restore passport and NFT if they were set
          // This prevents loadData from overwriting them with null if indexing is slow
          if (currentPassport) {
            setPassport(currentPassport);
          }
          if (currentNFT) {
            setPassportNFT(currentNFT);
          }
        }).catch(err => {
          console.error('Error reloading data:', err);
          // Don't show error to user since we already have the data
        });
      } else {
        // If we didn't find both, try reloading anyway
        loadData();
      }
      
      // Show success message
      if (passportFound && nftFound) {
        // Don't show alert, just update UI silently
        console.log('✅ Passport and NFT created successfully!');
      } else {
        alert('⚠️ Transaction completed, but data is still loading. Please refresh the page in a few seconds.');
      }
      
      setIsTransactionPending(false);
    } catch (error: any) {
      setIsTransactionPending(false);
      console.error('Error minting passport:', error);
      
      // Handle user rejection gracefully
      if (error?.message?.includes('rejected') || error?.message?.includes('cancelled')) {
        console.log('User rejected or cancelled the transaction');
        return; // Don't show error alert for user rejection
      }
      
      let errorMessage = error?.message || 'Failed to mint passport. Please try again.';
      
      // Provide helpful error messages
      if (errorMessage.includes('MoveAbort') && (errorMessage.includes('1') || errorMessage.includes('E_PASSPORT_EXISTS'))) {
        // Error code 1 = E_PASSPORT_EXISTS - passport already exists
        errorMessage = 'You already have a Fan Passport! Please refresh the page to see it, or check your wallet for the PassportNFT.';
        // Try to reload passport data
        await loadData();
      } else if (errorMessage.includes('No function was found')) {
        errorMessage = `Function 'create_passport' not found in deployed package.\n\nThis means the package needs to be redeployed with the create_passport function.\n\nCurrent PACKAGE_ID: ${PACKAGE_ID}\n\nPlease redeploy the Move module:\n1. cd sui\n2. sui client publish --gas-budget 100000000\n3. Update VITE_PACKAGE_ID in web/.env with the new package ID\n4. Restart the dev server`;
      } else if (errorMessage.includes('No valid gas coins') || errorMessage.includes('gas')) {
        errorMessage = `Insufficient SUI for gas fees.\n\nPlease ensure your wallet has enough SUI tokens.\n\nYou can get testnet SUI from:\nhttps://discord.com/invite/sui (Sui Discord faucet)\n\nOr use the faucet command:\nsui client faucet`;
      }
      
      console.error('Full error:', error);
      alert(`Failed to mint passport: ${errorMessage}`);
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container">
      {/* Event Poster Image at Top */}
      <div style={{ 
        width: '100%', 
        marginBottom: '2rem', 
        borderRadius: '12px', 
        overflow: 'hidden',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        background: '#000'
      }}>
        <img 
          src="/images/one173.png" 
          alt="ONE 173 Event Poster"
          style={{ 
            width: '100%', 
            height: 'auto', 
            display: 'block',
            maxHeight: '70vh',
            objectFit: 'cover',
            objectPosition: 'center'
          }}
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.style.display = 'none';
          }}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1>ONE Pick'em Dashboard</h1>
        <UniswapWalletButton />
      </div>

      {/* Event Info */}
      {event && (
        <section className="event-summary">
          <h2>ONE 173</h2>
          <p>Event ID: {event.event_id}</p>
        </section>
      )}

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Winner Picks</h3>
          <p className="stat-value">{stats.answered_winner}/{stats.total_winner}</p>
          {stats.resolved_winner > 0 && (
            <p style={{ color: '#666', fontSize: '0.9rem' }}>
              {stats.correct_winner} correct ({Math.round((stats.correct_winner / stats.resolved_winner) * 100)}%)
            </p>
          )}
        </div>

        <div className="stat-card">
          <h3>Crystal Ball</h3>
          <p className="stat-value">{stats.answered_crystal}/{stats.total_crystal}</p>
          {stats.resolved_crystal > 0 && (
            <p style={{ color: '#666', fontSize: '0.9rem' }}>
              {stats.correct_crystal} correct ({Math.round((stats.correct_crystal / stats.resolved_crystal) * 100)}%)
            </p>
          )}
        </div>

        <div className="stat-card">
          <h3>Total Points</h3>
          <div className="points-progress-container">
            <div className="points-progress-bar">
              {Array.from({ length: 10 }, (_, i) => {
                const maxPoints = stats.one_173_points || 173;
                const filledSegments = Math.floor((stats.current_points / maxPoints) * 10);
                const isFilled = i < filledSegments;
                return (
                  <span key={i} className={`progress-segment ${isFilled ? 'filled' : 'empty'}`}>
                    {isFilled ? '■' : '□'}
                  </span>
                );
              })}
            </div>
            <p className="points-progress-text">
              {stats.current_points} pts / {stats.one_173_points || 173} pts
            </p>
          </div>
        </div>
      </div>

      {/* Passport Section */}
      <section className="passport-section">
        {passport && passportNFT ? (
          <>
            <h2>🎫 Your Passport NFT</h2>
            <p style={{ marginBottom: '1rem' }}>
              Welcome to ONE Pick'em! You've received your Passport NFT.
            </p>
            
            {/* NFT Image - Show create-fun-passport.png or NFT image */}
            <div style={{
              width: '100%',
              maxWidth: '500px',
              height: 'auto',
              margin: '1rem auto',
              borderRadius: '12px',
              overflow: 'hidden',
              background: '#000',
              border: '2px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            }}>
              <img
                src={passportNFT.image_url || '/images/create-fun-passport.png'}
                alt="Fan Passport NFT"
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                }}
                onError={(e) => {
                  // Fallback to create-fun-passport.png if IPFS fails
                  const target = e.target as HTMLImageElement;
                  if (target.src !== window.location.origin + '/images/create-fun-passport.png') {
                    target.src = '/images/create-fun-passport.png';
                  }
                }}
              />
            </div>
            
            <div style={{
              background: 'rgba(0, 0, 0, 0.1)',
              borderRadius: '8px',
              padding: '1rem',
              marginTop: '1rem',
              fontSize: '0.9rem',
            }}>
              <p><strong>NFT ID:</strong> {passportNFT.id.slice(0, 10)}...{passportNFT.id.slice(-8)}</p>
              <p><strong>Minted:</strong> {passportNFT.minted_at && passportNFT.minted_at !== '0' 
                ? new Date(parseInt(passportNFT.minted_at) * 1000).toLocaleDateString()
                : 'Just now'}
              </p>
            </div>
            <button 
              onClick={() => navigate('/passport')} 
              className="btn-primary"
              style={{ marginTop: '1rem' }}
            >
              View Full Passport
            </button>
          </>
        ) : (
          <>
            <h2>Get Started</h2>
            <p>Create your Fan Passport to start making predictions!</p>
            <button 
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Create My Fan Passport button clicked');
                handleMintPassport();
              }} 
              className="btn-primary"
              disabled={isTransactionPending || !connected}
              style={{
                cursor: (isTransactionPending || !connected) ? 'not-allowed' : 'pointer',
                opacity: (isTransactionPending || !connected) ? 0.6 : 1,
              }}
            >
              {isTransactionPending ? 'Processing...' : 'Create My Fan Passport'}
            </button>
            {!connected && (
              <p style={{ marginTop: '1rem', color: '#ff6b6b', fontSize: '0.9rem' }}>
                Please connect your wallet first
              </p>
            )}
          </>
        )}
      </section>

      {/* Quick Actions */}
      <section style={{ marginBottom: '2rem' }}>
        <h2>Quick Actions</h2>
        <div className="cta-buttons">
          <button 
            onClick={() => navigate('/picks')} 
            className="btn-primary"
          >
            📝 Winner Picks
          </button>
          <button 
            onClick={() => navigate('/crystal')} 
            className="btn-primary"
          >
            🔮 Crystal Ball
          </button>
          {passport && (
            <button 
              onClick={() => navigate('/passport')} 
              className="btn-secondary"
            >
              🎫 My Passport
            </button>
          )}
        </div>
      </section>

      {/* Achievement NFT Section */}
      {achievementNFT && (
        <section className="points-section">
          <h2>🎉 Achievement NFT</h2>
          <p>Tier: {achievementNFT.tier}</p>
          <p>Total Points: {achievementNFT.total_points}</p>
          <button onClick={() => navigate('/passport')} className="btn-primary">
            View NFT
          </button>
        </section>
      )}
    </div>
  );
}
