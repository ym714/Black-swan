import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '../lib/walletContext';
import { fetchFanPassport, fetchUserPicks, fetchAchievementNFT, fetchPassportNFT } from '../lib/queries';
import { getNFTMetadata, getTierEmoji } from '../lib/nftMetadata';
import type { FanPassport, UserPick, AchievementNFT, PassportNFT } from '../lib/types';

export default function Passport() {
  const navigate = useNavigate();
  const { connected, address: walletAddress } = useWallet();
  const [loading, setLoading] = useState(true);
  const [passport, setPassport] = useState<FanPassport | null>(null);
  const [picks, setPicks] = useState<UserPick[]>([]);
  const [passportNFT, setPassportNFT] = useState<PassportNFT | null>(null);
  const [achievementNFT, setAchievementNFT] = useState<AchievementNFT | null>(null);
  const [totalPoints, setTotalPoints] = useState(0);
  const [one173Points, setOne173Points] = useState(0);
  const [eventsParticipated, setEventsParticipated] = useState(0);

  // Track previous wallet address to detect changes
  const prevWalletAddressRef = useRef<string | null>(null);

  useEffect(() => {
    // If wallet address changed, immediately clear passport to prevent using wrong passport
    if (prevWalletAddressRef.current !== null && prevWalletAddressRef.current !== walletAddress) {
      console.log('⚠️ Wallet address changed in Passport page - clearing passport state');
      console.log('Previous address:', prevWalletAddressRef.current);
      console.log('New address:', walletAddress);
      setPassport(null);
      setPicks([]);
      setPassportNFT(null);
      setAchievementNFT(null);
    }
    prevWalletAddressRef.current = walletAddress || null;

    if (walletAddress) {
      loadData();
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

      const passportData = await fetchFanPassport(address);
      if (!passportData) {
        alert('No passport found. Please create one first.');
        navigate('/dashboard');
        return;
      }

      setPassport(passportData);

      const picksData = await fetchUserPicks(address);
      setPicks(picksData);

      // Fetch Passport NFT
      const passportNftData = await fetchPassportNFT(address);
      setPassportNFT(passportNftData);

      // Fetch Achievement NFT
      const nftData = await fetchAchievementNFT(address);
      setAchievementNFT(nftData);

      // Calculate totals
      const total = picksData.reduce((sum, p) => sum + parseInt(p.total_points || '0'), 0);
      const one173 = picksData.reduce((sum, p) => sum + parseInt(p.one_173_points || '0'), 0);
      
      // Count unique events (would need event_id from markets)
      // For now, assume 1 event if there are any picks
      const events = picksData.length > 0 ? 1 : 0;

      setTotalPoints(total);
      setOne173Points(one173);
      setEventsParticipated(events);
    } catch (error) {
      console.error('Error loading passport:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="loading">Loading passport...</div>
      </div>
    );
  }

  if (!passport) {
    return null;
  }

  return (
    <div className="container">
      <h1>My Fan Passport</h1>
      <button onClick={() => navigate('/dashboard')} className="btn-back">
        ← Back to Dashboard
      </button>

      <div className="passport-card">
        <div className="passport-header">
          <h2>Fan Passport</h2>
          <p className="passport-id">ID: {passport.id.slice(0, 16)}...</p>
        </div>

        <div className="passport-stats">
          <div className="stat-item">
            <h3>Total Points</h3>
            <p className="stat-value">{totalPoints}</p>
          </div>

          <div className="stat-item">
            <h3>ONE 173 Points</h3>
            <p className="stat-value">{one173Points}</p>
          </div>

          <div className="stat-item">
            <h3>Events Participated</h3>
            <p className="stat-value">{eventsParticipated}</p>
          </div>

          <div className="stat-item">
            <h3>Total Picks</h3>
            <p className="stat-value">{picks.length}</p>
          </div>
        </div>

        {/* Passport NFT Section */}
        {passportNFT && (
          <div style={{
            marginTop: '2rem',
            padding: '2rem',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            borderRadius: '12px',
            color: 'white',
          }}>
            <h2 style={{ marginBottom: '1rem' }}>🎫 Passport NFT</h2>
            <p style={{ marginBottom: '1rem', opacity: 0.9 }}>
              Your membership NFT for ONE Pick'em
            </p>
            
            {/* NFT Image - Always show after minting */}
            <div style={{
              width: '100%',
              maxWidth: '500px',
              height: '400px',
              margin: '1rem auto',
              borderRadius: '12px',
              overflow: 'hidden',
              background: '#000',
              border: '2px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
            }}>
              <img
                src={passportNFT.image_url || '/images/one173.png'}
                alt="ONE 173 Passport NFT"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                }}
                onError={(e) => {
                  // Fallback to local image if IPFS fails
                  const target = e.target as HTMLImageElement;
                  target.src = '/images/one173.png';
                }}
              />
            </div>
            
            <div style={{
              background: 'rgba(255, 255, 255, 0.1)',
              borderRadius: '8px',
              padding: '1rem',
              marginTop: '1rem',
            }}>
              <p><strong>NFT ID:</strong> {passportNFT.id}</p>
              <p><strong>Minted:</strong> {new Date(parseInt(passportNFT.minted_at) * 1000).toLocaleDateString()}</p>
              {passportNFT.image_url && (
                <p style={{ fontSize: '0.9rem', opacity: 0.8, marginTop: '0.5rem' }}>
                  <strong>Image:</strong> {passportNFT.image_url.length > 50 
                    ? `${passportNFT.image_url.slice(0, 50)}...` 
                    : passportNFT.image_url}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Achievement NFT Section */}
        {achievementNFT && (() => {
          const metadata = getNFTMetadata(achievementNFT);
          return (
            <div className="nft-section" style={{
              marginTop: '2rem',
              padding: '1.5rem',
              border: `2px solid ${metadata.color}`,
              borderRadius: '12px',
              background: `linear-gradient(135deg, ${metadata.color}15 0%, ${metadata.color}08 100%)`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ fontSize: '3rem' }}>{getTierEmoji(achievementNFT.tier)}</div>
                <div>
                  <h3 style={{ margin: 0, color: metadata.color, fontSize: '1.5rem' }}>
                    {metadata.name}
                  </h3>
                  <p style={{ margin: '0.25rem 0 0 0', color: '#9ca3af', fontSize: '0.875rem' }}>
                    {metadata.description}
                  </p>
                </div>
              </div>
              
              {/* NFT Image */}
              <div style={{
                width: '100%',
                maxWidth: '400px',
                height: '300px',
                margin: '1rem auto',
                borderRadius: '12px',
                border: `2px solid ${metadata.color}40`,
                boxShadow: `0 8px 32px ${metadata.color}30`,
                overflow: 'hidden',
                background: '#000',
              }}>
                <img
                  src={metadata.imageUrl}
                  alt={metadata.name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                  }}
                  onError={(e) => {
                    // Fallback to emoji if image fails to load
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const parent = target.parentElement;
                    if (parent) {
                      parent.style.background = metadata.gradient;
                      parent.style.display = 'flex';
                      parent.style.alignItems = 'center';
                      parent.style.justifyContent = 'center';
                      parent.style.fontSize = '4rem';
                      if (!parent.querySelector('.emoji-fallback')) {
                        const emoji = document.createElement('div');
                        emoji.className = 'emoji-fallback';
                        emoji.textContent = getTierEmoji(achievementNFT.tier);
                        parent.appendChild(emoji);
                      }
                    }
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>Tier</div>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold', color: metadata.color }}>
                    {achievementNFT.tier}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.25rem' }}>
                    {metadata.name.replace(' Achievement', '')}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>Total Points</div>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#fff' }}>
                    {achievementNFT.total_points}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>Event ID</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#fff' }}>
                    {achievementNFT.event_id}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>Minted At</div>
                  <div style={{ fontSize: '0.875rem', color: '#9ca3af' }}>
                    {new Date(parseInt(achievementNFT.minted_at) * 1000).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(0, 0, 0, 0.3)', borderRadius: '8px' }}>
                <div style={{ fontSize: '0.75rem', color: '#9ca3af', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                  NFT ID: {achievementNFT.id}
                </div>
              </div>
            </div>
          );
        })()}

        <div className="badges-section">
          <h3>Badges</h3>
          <div className="badges-list">
            {achievementNFT && (
              <div className="badge" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#fff' }}>
                🏆 Achievement NFT (Tier {achievementNFT.tier})
              </div>
            )}
            {totalPoints > 0 && (
              <div className="badge">🏆 Scorer</div>
            )}
            {one173Points > 0 && (
              <div className="badge">💎 ONE 173</div>
            )}
            {picks.length >= 10 && (
              <div className="badge">🎯 Dedicated</div>
            )}
            {!achievementNFT && picks.length === 0 && (
              <div className="badge-placeholder">No badges yet. Start making picks!</div>
            )}
          </div>
        </div>

        <div className="picks-history">
          <h3>Recent Picks</h3>
          {picks.length === 0 ? (
            <p>No picks yet. Start making predictions!</p>
          ) : (
            <ul className="picks-list">
              {picks.slice(0, 10).map((pick) => (
                <li key={pick.id}>
                  <div>
                    <strong>Market:</strong> {pick.market.slice(0, 16)}...
                  </div>
                  <div>
                    <strong>Answer:</strong> {pick.answer}
                  </div>
                  <div>
                    <strong>Points:</strong> {pick.total_points} | <strong>ONE 173:</strong> {pick.one_173_points}
                  </div>
                  <div>
                    <strong>Scored:</strong> {pick.scored ? 'Yes' : 'No'}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

