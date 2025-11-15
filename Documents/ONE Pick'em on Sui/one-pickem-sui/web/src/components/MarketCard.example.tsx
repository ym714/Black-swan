/**
 * 再利用可能なMarketCardコンポーネントの例
 * 
 * 使用方法:
 * 1. このファイルを MarketCard.tsx として保存
 * 2. Predictions.tsx や他のページで使用
 */

import React from 'react';
import type { Market, UserPick } from '../lib/types';

interface MarketCardProps {
  market: Market;
  userPick?: UserPick;
  onSelect?: (marketId: string, answer: number) => void;
  disabled?: boolean;
}

export default function MarketCard({ 
  market, 
  userPick, 
  onSelect,
  disabled = false 
}: MarketCardProps) {
  const isAnswered = userPick !== undefined;
  const isResolved = market.resolved;
  const isCorrect = isResolved && userPick && userPick.answer === market.correct_answer;

  return (
    <div className={`market-card ${isResolved ? 'resolved' : ''} ${disabled ? 'disabled' : ''}`}>
      {/* 市場タイプに応じた表示 */}
      {market.market_type === 'winner' ? (
        // Winner市場（Fight Picks）
        <>
          <h3>
            {market.fighter1 || 'Fighter 1'} vs {market.fighter2 || 'Fighter 2'}
          </h3>
          {isAnswered && !isResolved && (
            <p className="answered-badge">Already answered</p>
          )}
          {isResolved && userPick && (
            <div className={`result-badge ${isCorrect ? 'correct' : 'incorrect'}`}>
              {isCorrect ? '✅ Correct! +1 point' : '❌ Incorrect'}
            </div>
          )}
          {!isAnswered && !isResolved && onSelect && (
            <div className="fighter-buttons">
              <button
                onClick={() => onSelect(market.id, 0)}
                className="fighter-btn"
              >
                {market.fighter1 || 'Fighter 1'}
              </button>
              <button
                onClick={() => onSelect(market.id, 1)}
                className="fighter-btn"
              >
                {market.fighter2 || 'Fighter 2'}
              </button>
            </div>
          )}
        </>
      ) : (
        // Crystal市場
        <>
          <h3>{market.question || 'Crystal Question'}</h3>
          {isAnswered && !isResolved && (
            <p className="answered-badge">
              Answered: {market.options?.[userPick?.answer || 0]}
            </p>
          )}
          {isResolved && userPick && (
            <div className={`result-badge ${isCorrect ? 'correct' : 'incorrect'}`}>
              {isCorrect ? (
                <>✅ Correct! +1 point</>
              ) : (
                <>❌ Incorrect (Correct: {market.options?.[market.correct_answer]})</>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

