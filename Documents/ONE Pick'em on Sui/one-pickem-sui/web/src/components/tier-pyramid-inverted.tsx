import React from 'react';
import { Trophy, Star, Sparkles, Target, Heart, Award, Eye } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { cn } from '../lib/utils';

interface TierConfig {
  id: string;
  name: string;
  minPoints: number;
  color: string;
  glowColor: string;
  bgGradient: string;
  description: string;
  icon: React.ReactNode;
  nftImage: string;
}

const tiers: TierConfig[] = [
  {
    id: 'viewer',
    name: 'VIEWER',
    minPoints: 0,
    color: 'text-slate-300',
    glowColor: 'rgba(148, 163, 184, 0.15)',
    bgGradient: 'from-slate-900/40 to-slate-800/20',
    description: 'Start your journey',
    icon: <Eye className="h-5 w-5 md:h-6 md:w-6" />,
    nftImage: '/locked-viewer-badge.jpg',
  },
  {
    id: 'participant',
    name: 'PARTICIPANT',
    minPoints: 1,
    color: 'text-zinc-200',
    glowColor: 'rgba(161, 161, 170, 0.2)',
    bgGradient: 'from-zinc-800/40 to-zinc-700/20',
    description: 'Active predictor',
    icon: <Award className="h-5 w-5 md:h-6 md:w-6" />,
    nftImage: '/silver-badge-nft.jpg',
  },
  {
    id: 'fan',
    name: 'FAN',
    minPoints: 120,
    color: 'text-orange-300',
    glowColor: 'rgba(251, 146, 60, 0.25)',
    bgGradient: 'from-orange-900/40 to-orange-800/20',
    description: 'Top 50% predictors',
    icon: <Heart className="h-5 w-5 md:h-6 md:w-6" />,
    nftImage: '/orange-heart-fan-nft.jpg',
  },
  {
    id: 'contender',
    name: 'CONTENDER',
    minPoints: 180,
    color: 'text-emerald-300',
    glowColor: 'rgba(52, 211, 153, 0.3)',
    bgGradient: 'from-emerald-900/40 to-emerald-800/20',
    description: 'Top 30% predictors',
    icon: <Target className="h-5 w-5 md:h-6 md:w-6" />,
    nftImage: '/green-target-nft.jpg',
  },
  {
    id: 'pro',
    name: 'PRO',
    minPoints: 220,
    color: 'text-blue-300',
    glowColor: 'rgba(96, 165, 250, 0.35)',
    bgGradient: 'from-blue-900/40 to-blue-800/20',
    description: 'Top 15% predictors',
    icon: <Sparkles className="h-5 w-5 md:h-6 md:w-6" />,
    nftImage: '/blue-pro-badge-nft.jpg',
  },
  {
    id: 'elite',
    name: 'ELITE',
    minPoints: 260,
    color: 'text-purple-300',
    glowColor: 'rgba(192, 132, 252, 0.4)',
    bgGradient: 'from-purple-900/40 to-purple-800/20',
    description: 'Top 5% predictors',
    icon: <Star className="h-5 w-5 md:h-6 md:w-6" />,
    nftImage: '/purple-star-elite-nft.jpg',
  },
  {
    id: 'perfect',
    name: 'PERFECT',
    minPoints: 300,
    color: 'text-amber-200',
    glowColor: 'rgba(251, 191, 36, 0.5)',
    bgGradient: 'from-amber-900/40 to-yellow-900/20',
    description: 'Flawless mastery',
    icon: <Trophy className="h-5 w-5 md:h-6 md:w-6" />,
    nftImage: '/golden-trophy-nft.jpg',
  },
];

function getTierId(points: number): string {
  let currentId = tiers[0].id;
  for (const tier of tiers) {
    if (points >= tier.minPoints) {
      currentId = tier.id;
    }
  }
  return currentId;
}

interface TierPyramidInvertedProps {
  currentPoints: number;
  username?: string;
  avatar?: string;
}

/**
 * Inverted Tier Pyramid - 上に凸のピラミッド構造
 * 中央が最も高く、両側が低くなる配置
 */
export default function TierPyramidInverted({
  currentPoints,
  username = 'Player',
  avatar,
}: TierPyramidInvertedProps) {
  const currentTierId = getTierId(currentPoints);
  const currentTierIndex = tiers.findIndex((t) => t.id === currentTierId);
  const currentTier = tiers[currentTierIndex];

  const nextTier = currentTierIndex < tiers.length - 1 ? tiers[currentTierIndex + 1] : null;
  const pointsToNext = nextTier ? nextTier.minPoints - currentPoints : 0;
  const progressPercent = nextTier
    ? ((currentPoints - currentTier.minPoints) / (nextTier.minPoints - currentTier.minPoints)) * 100
    : 100;

  // 上に凸のピラミッド構造: 中央が最も高く、両側が低くなる
  // インデックスに基づいて幅と位置を計算
  const getTierStyle = (index: number, total: number) => {
    const centerIndex = Math.floor(total / 2);
    const distanceFromCenter = Math.abs(index - centerIndex);
    const maxDistance = centerIndex;
    
    // 中央から離れるほど幅が小さくなる（より明確に）
    const baseWidth = 100;
    const widthReduction = (distanceFromCenter / maxDistance) * 55; // 最大55%減少
    const width = baseWidth - widthReduction;
    
    // 中央から離れるほど下に配置される（高さが低くなる）
    // より明確なピラミッド構造にするため、距離の2乗を使用
    const heightOffset = Math.pow(distanceFromCenter, 1.5) * 25; // 距離の1.5乗に応じて下に移動
    
    return {
      width: `${Math.max(width, 25)}%`, // 最小25%
      marginTop: `${heightOffset}px`,
      zIndex: total - distanceFromCenter, // 中央が前面に
      transform: `translateY(${heightOffset}px)`, // より明確な位置調整
    };
  };

  return (
    <div className="relative flex w-full flex-col items-center px-4 py-12 sm:px-6 md:px-8">
      {/* Current Tier Display */}
      <div className="relative z-20 mb-12">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-2xl md:p-12">
          <div className="absolute -left-24 -top-24 h-48 w-48 rounded-full bg-gradient-to-br from-white/10 to-transparent blur-3xl" />
          <div className="absolute -bottom-24 -right-24 h-48 w-48 rounded-full bg-gradient-to-br from-white/10 to-transparent blur-3xl" />

          <div className="relative flex flex-col items-center gap-6">
            <Avatar className="h-20 w-20 ring-4 ring-white/20 ring-offset-4 ring-offset-black/50 md:h-24 md:w-24">
              <AvatarImage src={avatar || '/placeholder.svg'} alt={username} />
              <AvatarFallback className="bg-gradient-to-br from-slate-700 to-slate-900 text-2xl font-semibold text-white">
                {username[0]}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-2 text-center">
              <div className="flex items-center justify-center gap-3">
                <div className={cn('flex h-10 w-10 items-center justify-center rounded-full', currentTier.color)}>
                  {currentTier.icon}
                </div>
                <h1 className="text-balance text-5xl font-bold tracking-tighter text-white md:text-7xl">
                  {currentTier.name}
                </h1>
              </div>

              <div className="flex items-center justify-center gap-2">
                <div className="h-1 w-1 rounded-full bg-white/40" />
                <p className="text-xl font-light text-white/70 md:text-2xl">
                  {currentPoints.toLocaleString()} points
                </p>
                <div className="h-1 w-1 rounded-full bg-white/40" />
              </div>
            </div>
            {nextTier && (
              <div className="w-full max-w-sm space-y-3 pt-4">
                <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={cn(
                      'absolute inset-y-0 left-0 rounded-full bg-gradient-to-r transition-all duration-1000 ease-out',
                      currentTier.color.replace('text-', 'from-')
                    )}
                    style={{
                      width: `${Math.min(progressPercent, 100)}%`,
                      boxShadow: `0 0 20px ${currentTier.glowColor}`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-sm font-medium">
                  <span className="text-white/50">{currentTier.name}</span>
                  <span className="text-white/70">
                    {pointsToNext} pts to {nextTier.name}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inverted Pyramid - 上に凸の構造 */}
      <div className="relative w-full">
        <div className="flex flex-col items-center gap-3 md:gap-4">
          {tiers.map((tier, index) => {
            const isCurrentTier = tier.id === currentTierId;
            const isUnlocked = currentPoints >= tier.minPoints;
            const tierStyle = getTierStyle(index, tiers.length);

            return (
              <div
                key={tier.id}
                className={cn(
                  'group relative overflow-hidden rounded-2xl backdrop-blur-xl transition-all duration-700 md:rounded-3xl',
                  'border',
                  isCurrentTier
                    ? 'scale-105 border-white/30 shadow-2xl'
                    : isUnlocked
                    ? 'border-white/10 hover:scale-[1.02] hover:border-white/20'
                    : 'border-white/5 opacity-50'
                )}
                style={{
                  width: tierStyle.width,
                  marginTop: tierStyle.marginTop,
                  zIndex: tierStyle.zIndex,
                  transform: tierStyle.transform,
                  boxShadow: isCurrentTier ? `0 0 80px ${tier.glowColor}` : 'none',
                }}
              >
                {/* Background gradient */}
                <div className={cn('absolute inset-0 bg-gradient-to-br opacity-60', tier.bgGradient)} />

                {/* Content */}
                <div className="relative flex items-center justify-between gap-4 px-6 py-6 md:gap-8 md:px-12 md:py-8">
                  {/* Left: Tier info */}
                  <div className="flex items-center gap-4 md:gap-6">
                    <div
                      className={cn(
                        'flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl backdrop-blur-sm transition-all md:h-16 md:w-16',
                        isCurrentTier
                          ? 'bg-white/20 shadow-lg'
                          : isUnlocked
                          ? 'bg-white/10'
                          : 'bg-white/5',
                        tier.color
                      )}
                      style={{
                        boxShadow: isCurrentTier ? `0 0 30px ${tier.glowColor}` : 'none',
                      }}
                    >
                      {tier.icon}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={cn(
                          'text-xl font-bold tracking-tight md:text-3xl',
                          isCurrentTier ? 'text-white' : isUnlocked ? 'text-white/90' : 'text-white/40'
                        )}
                      >
                        {tier.name}
                      </p>
                      <p
                        className={cn(
                          'mt-1 text-xs font-light md:text-sm',
                          isCurrentTier ? 'text-white/80' : isUnlocked ? 'text-white/60' : 'text-white/30'
                        )}
                      >
                        {tier.minPoints}+ pts · {tier.description}
                      </p>
                    </div>
                  </div>

                  {/* Right: NFT reward */}
                  <div className="relative h-20 w-20 flex-shrink-0 md:h-24 md:w-24">
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/5 to-transparent" />
                    <img
                      src={tier.nftImage || '/placeholder.svg'}
                      alt={`${tier.name} NFT`}
                      className={cn(
                        'relative h-full w-full rounded-xl object-cover ring-2 transition-all duration-700',
                        isUnlocked
                          ? 'ring-white/20 group-hover:scale-110 group-hover:ring-white/40'
                          : 'opacity-20 grayscale ring-white/5'
                      )}
                    />
                    {!isUnlocked && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/60 backdrop-blur-sm">
                        <div className="text-3xl opacity-60">🔒</div>
                      </div>
                    )}

                    {/* Shimmer effect on current tier */}
                    {isCurrentTier && (
                      <div className="absolute inset-0 overflow-hidden rounded-xl">
                        <div className="absolute -inset-full animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                      </div>
                    )}
                  </div>
                </div>
                {isCurrentTier && (
                  <div className="absolute -left-4 top-1/2 -translate-y-1/2 md:-left-6">
                    <div className="relative flex h-8 w-8 items-center justify-center md:h-10 md:w-10">
                      <div
                        className="absolute inset-0 animate-ping rounded-full opacity-30"
                        style={{ backgroundColor: tier.glowColor }}
                      />
                      <div
                        className="absolute inset-0 animate-pulse rounded-full opacity-50"
                        style={{ backgroundColor: tier.glowColor }}
                      />
                      <div
                        className="relative h-4 w-4 rounded-full bg-white shadow-2xl md:h-5 md:w-5"
                        style={{ boxShadow: `0 0 30px ${tier.glowColor}` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer tagline */}
      <div className="mt-16 text-center md:mt-20">
        <p className="text-pretty text-sm font-light text-white/40 md:text-base">
          Ascend the pyramid, unlock legendary rewards
        </p>
      </div>
    </div>
  );
}

