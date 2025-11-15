/**
 * 新しいDashboard UIのテンプレート例
 * 
 * このファイルは参考用です。実際に使用する場合は:
 * 1. このファイルをコピーして DashboardNew.tsx として保存
 * 2. UI部分を自由にカスタマイズ
 * 3. AppRoutes.tsx にルートを追加
 */

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentAddress } from '../lib/suiClient';
import {
  fetchConfig,
  fetchEvent,
  fetchMarkets,
  fetchFanPassport,
  fetchUserPicks,
  computeDashboardStats,
} from '../lib/queries';
import type { Event, Market, FanPassport, UserPick } from '../lib/types';

export default function DashboardNew() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [event, setEvent] = useState<Event | null>(null);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [passport, setPassport] = useState<FanPassport | null>(null);
  const [picks, setPicks] = useState<UserPick[]>([]);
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

  useEffect(() => {
    loadData();
    
    // Poll for updates every 30 seconds
    const interval = setInterval(() => {
      loadData();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const address = await getCurrentAddress();

      const config = await fetchConfig();
      if (!config) {
        console.error('Config not found');
        return;
      }

      const eventId = '1';
      const eventData = await fetchEvent(eventId);
      setEvent(eventData);

      const marketsData = await fetchMarkets(eventId);
      setMarkets(marketsData);

      if (address) {
        const passportData = await fetchFanPassport(address);
        setPassport(passportData);

        const picksData = await fetchUserPicks(address);
        setPicks(picksData);
      }

      const computedStats = computeDashboardStats(marketsData, picks);
      setStats(computedStats);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  // ============================================
  // ここから下のUI部分を自由にカスタマイズ
  // ============================================

  return (
    <div className="container dashboard-new">
      {/* 新しいヘッダー */}
      <header className="dashboard-header">
        <h1>ONE Pick'em Dashboard</h1>
        <nav className="dashboard-nav">
          <button onClick={() => navigate('/predictions')} className="btn-primary">
            Make Predictions
          </button>
          {passport && (
            <button onClick={() => navigate('/passport')} className="btn-secondary">
              My Passport
            </button>
          )}
        </nav>
      </header>

      {/* イベント情報 */}
      <section className="event-banner">
        <h2>ONE 173</h2>
        {event && <p>Event ID: {event.event_id}</p>}
      </section>

      {/* 統計カード（新しいレイアウト） */}
      <div className="stats-grid-modern">
        <div className="stat-card-modern">
          <div className="stat-icon">🏆</div>
          <div className="stat-info">
            <h3>Winner Picks</h3>
            <div className="stat-numbers">
              <span className="stat-main">{stats.answered_winner}/{stats.total_winner}</span>
              {stats.resolved_winner > 0 && (
                <span className="stat-sub">
                  {stats.correct_winner} correct ({Math.round((stats.correct_winner / stats.resolved_winner) * 100)}%)
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="stat-card-modern">
          <div className="stat-icon">🔮</div>
          <div className="stat-info">
            <h3>Crystal Ball</h3>
            <div className="stat-numbers">
              <span className="stat-main">{stats.answered_crystal}/{stats.total_crystal}</span>
              {stats.resolved_crystal > 0 && (
                <span className="stat-sub">
                  {stats.correct_crystal} correct ({Math.round((stats.correct_crystal / stats.resolved_crystal) * 100)}%)
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="stat-card-modern highlight">
          <div className="stat-icon">⭐</div>
          <div className="stat-info">
            <h3>Total Points</h3>
            <div className="stat-numbers">
              <span className="stat-main-large">{stats.current_points}</span>
              <span className="stat-sub">ONE 173: {stats.one_173_points}</span>
            </div>
          </div>
        </div>
      </div>

      {/* パスポートセクション */}
      {!passport && (
        <section className="passport-cta">
          <h2>Get Started</h2>
          <p>Create your Fan Passport to start making predictions!</p>
          <button className="btn-primary btn-large">
            Create My Fan Passport
          </button>
        </section>
      )}

      {/* クイックアクション */}
      <section className="quick-actions">
        <h2>Quick Actions</h2>
        <div className="action-buttons">
          <button 
            onClick={() => navigate('/predictions')} 
            className="action-btn primary"
          >
            <span className="action-icon">📝</span>
            <span className="action-text">Make Predictions</span>
          </button>
          {passport && (
            <button 
              onClick={() => navigate('/passport')} 
              className="action-btn secondary"
            >
              <span className="action-icon">🎫</span>
              <span className="action-text">View Passport</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

