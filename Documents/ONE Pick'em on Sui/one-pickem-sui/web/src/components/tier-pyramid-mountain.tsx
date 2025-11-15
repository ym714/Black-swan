import React from 'react';
import { Trophy, Star, Sparkles, Target, Heart, Award, Eye } from 'lucide-react';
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
  topPercent?: string;
}

// 7-Layer Tier Configuration (Top to Bottom) - Brighter colors for visibility
const tiers: TierConfig[] = [
  {
    id: 'perfect',
    name: 'PERFECT',
    minPoints: 300,
    color: 'text-amber-200',
    glowColor: 'rgba(251, 191, 36, 0.8)',
    bgGradient: 'from-amber-700/80 via-yellow-700/60 to-amber-600/50',
    description: 'Perfect score or near maximum points',
    icon: <Trophy className="h-6 w-6" />,
    nftImage: '/golden-trophy-nft.jpg',
  },
  {
    id: 'elite',
    name: 'ELITE',
    minPoints: 260,
    color: 'text-purple-200',
    glowColor: 'rgba(192, 132, 252, 0.7)',
    bgGradient: 'from-purple-700/80 via-purple-600/60 to-purple-500/50',
    description: 'Top 5% of predictors',
    icon: <Star className="h-6 w-6" />,
    nftImage: '/purple-star-elite-nft.jpg',
    topPercent: 'Top 5%',
  },
  {
    id: 'pro',
    name: 'PRO',
    minPoints: 220,
    color: 'text-blue-200',
    glowColor: 'rgba(96, 165, 250, 0.65)',
    bgGradient: 'from-blue-700/80 via-blue-600/60 to-blue-500/50',
    description: 'Top 15% of predictors',
    icon: <Sparkles className="h-6 w-6" />,
    nftImage: '/blue-pro-badge-nft.jpg',
    topPercent: 'Top 15%',
  },
  {
    id: 'contender',
    name: 'CONTENDER',
    minPoints: 180,
    color: 'text-emerald-200',
    glowColor: 'rgba(52, 211, 153, 0.6)',
    bgGradient: 'from-emerald-700/80 via-emerald-600/60 to-emerald-500/50',
    description: 'Top 30% of predictors',
    icon: <Target className="h-6 w-6" />,
    nftImage: '/green-target-nft.jpg',
    topPercent: 'Top 30%',
  },
  {
    id: 'fan',
    name: 'FAN',
    minPoints: 120,
    color: 'text-orange-200',
    glowColor: 'rgba(251, 146, 60, 0.55)',
    bgGradient: 'from-orange-700/80 via-orange-600/60 to-orange-500/50',
    description: 'Top 50% of predictors',
    icon: <Heart className="h-6 w-6" />,
    nftImage: '/orange-heart-fan-nft.jpg',
    topPercent: 'Top 50%',
  },
  {
    id: 'participant',
    name: 'PARTICIPANT',
    minPoints: 1,
    color: 'text-zinc-100',
    glowColor: 'rgba(212, 212, 216, 0.5)',
    bgGradient: 'from-zinc-600/80 via-zinc-500/60 to-zinc-400/50',
    description: 'Voted on at least one question',
    icon: <Award className="h-6 w-6" />,
    nftImage: '/silver-badge-nft.jpg',
  },
  {
    id: 'viewer',
    name: 'VIEWER',
    minPoints: 0,
    color: 'text-slate-100',
    glowColor: 'rgba(203, 213, 225, 0.45)',
    bgGradient: 'from-slate-600/80 via-slate-500/60 to-slate-400/50',
    description: 'Not predicted anything yet',
    icon: <Eye className="h-6 w-6" />,
    nftImage: '/locked-viewer-badge.jpg',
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

interface TierPyramidMountainProps {
  currentPoints: number;
  username?: string;
}

export default function TierPyramidMountain({
  currentPoints,
  username = 'Player',
}: TierPyramidMountainProps) {
  const currentTierId = getTierId(currentPoints);
  const currentTierIndex = tiers.findIndex((t) => t.id === currentTierId);
  const currentTier = tiers[currentTierIndex];
  const nextTier = currentTierIndex > 0 ? tiers[currentTierIndex - 1] : null;
  const pointsToNextTier = nextTier ? nextTier.minPoints - currentPoints : 0;

  // Pyramid width calculation (narrower at the top) - Responsive for different screen sizes
  // Position also changes: Mobile (left), Tablet+ (center)
  const getWidthClass = (index: number) => {
    // Mobile: narrower pyramid, left-aligned (70-95%)
    // Tablet: medium pyramid, centered (45-90%)
    // Desktop: wider pyramid, centered (35-86%)
    // XL: widest pyramid, centered (32-84%)
    const widths = [
      // PERFECT (top, narrowest)
      'w-[70%] sm:w-[45%] md:w-[45%] lg:w-[35%] xl:w-[32%]',
      // ELITE
      'w-[75%] sm:w-[50%] md:w-[50%] lg:w-[42%] xl:w-[40%]',
      // PRO
      'w-[80%] sm:w-[55%] md:w-[55%] lg:w-[50%] xl:w-[48%]',
      // CONTENDER
      'w-[83%] sm:w-[60%] md:w-[60%] lg:w-[58%] xl:w-[56%]',
      // FAN
      'w-[86%] sm:w-[70%] md:w-[70%] lg:w-[68%] xl:w-[66%]',
      // PARTICIPANT
      'w-[90%] sm:w-[80%] md:w-[80%] lg:w-[78%] xl:w-[76%]',
      // VIEWER (bottom, widest)
      'w-[95%] sm:w-[88%] md:w-[88%] lg:w-[86%] xl:w-[84%]',
    ];
    return widths[index] || 'w-full';
  };

  return (
    <div className="relative w-full py-16 md:py-24">
      {/* Title Section - Apple-style minimalism */}
      <div className="mb-12 text-center">
        <h2 className="text-4xl font-light tracking-tight text-white md:text-5xl lg:text-6xl">
          Your Tier
        </h2>
        <p className="mt-3 text-sm font-light tracking-wide text-white/50 md:text-base">
          Climb the mountain of mastery
        </p>
      </div>

      {/* Pyramid Container - Perfectly centered and symmetric */}
      <div className="relative w-full px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16">
        {/* Always centered - symmetric pyramid */}
        <div className="relative mx-auto flex max-w-7xl flex-col items-center justify-center">
          {tiers.map((tier, index) => {
            const isCurrentTier = tier.id === currentTierId;
            const isUnlocked = currentPoints >= tier.minPoints;
            const isLocked = !isUnlocked;
            const widthClass = getWidthClass(index);

            return (
              <div
                key={tier.id}
                className={cn(
                  'group relative mb-2 flex items-center justify-between overflow-hidden transition-all duration-700 ease-out',
                  'min-h-[80px] sm:min-h-[85px] md:min-h-[90px]',
                  'backdrop-blur-xl',
                  widthClass,
                isCurrentTier
                  ? 'rounded-2xl border-2 border-amber-400/60 shadow-2xl shadow-amber-500/30 scale-[1.02]'
                  : isUnlocked
                  ? 'rounded-xl border border-white/20 shadow-lg shadow-white/5 hover:border-white/30 hover:shadow-xl hover:shadow-white/10'
                  : 'rounded-xl border border-white/10 opacity-40'
              )}
              style={{
                background: isCurrentTier
                  ? `linear-gradient(135deg, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.2) 50%, rgba(0,0,0,0.4) 100%), ${tier.bgGradient}`
                  : isUnlocked
                  ? `linear-gradient(135deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.15) 50%, rgba(0,0,0,0.3) 100%), ${tier.bgGradient}`
                  : `linear-gradient(135deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.4) 100%), ${tier.bgGradient}`,
                boxShadow: isCurrentTier
                  ? `0 0 40px ${tier.glowColor}, 0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.15)`
                  : isUnlocked
                  ? `0 0 20px ${tier.glowColor}, 0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.1)`
                  : `0 0 10px ${tier.glowColor}, inset 0 1px 0 rgba(255,255,255,0.05)`,
              }}
            >
              {/* Glassmorphism overlay */}
              <div
                className={cn(
                  'absolute inset-0',
                  isCurrentTier
                    ? 'bg-gradient-to-br from-white/5 via-transparent to-transparent'
                    : isUnlocked
                    ? 'bg-gradient-to-br from-white/3 via-transparent to-transparent'
                    : ''
                )}
              />

              {/* Left: Tier Name and Info */}
              <div className="relative z-10 flex flex-1 items-center gap-3 px-4 py-4 sm:gap-4 sm:px-5 sm:py-5 md:gap-5 md:px-6 md:py-5 lg:px-8 lg:py-6">
                {/* Icon Container - Apple-style rounded square */}
                <div
                  className={cn(
                    'flex h-10 w-10 sm:h-12 sm:w-12 md:h-14 md:w-14 items-center justify-center rounded-xl transition-all duration-500 flex-shrink-0',
                    isCurrentTier
                      ? 'bg-gradient-to-br from-amber-400/30 via-amber-500/20 to-amber-600/10 shadow-lg shadow-amber-500/20'
                      : isUnlocked
                      ? 'bg-white/10 backdrop-blur-sm shadow-md'
                      : 'bg-black/40',
                    'border border-white/10'
                  )}
                >
                  <div className={cn(tier.color, isLocked && 'opacity-30', 'transition-transform duration-300 group-hover:scale-110')}>
                    {React.cloneElement(tier.icon as React.ReactElement, { 
                      className: 'h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6' 
                    })}
                  </div>
                </div>

                {/* Text Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 sm:gap-3 flex-wrap">
                    <h3
                      className={cn(
                        'text-base sm:text-lg md:text-xl lg:text-2xl font-semibold tracking-tight',
                        tier.color,
                        isLocked && 'opacity-50'
                      )}
                    >
                      {tier.name}
                    </h3>
                    {tier.topPercent && (
                      <span className="text-xs font-medium tracking-wider text-white/40 sm:text-sm">
                        {tier.topPercent}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 sm:mt-1.5 text-xs sm:text-sm md:text-base font-light text-white/60 line-clamp-2">
                    {tier.description}
                  </p>
                  {isCurrentTier && (
                    <div className="mt-2 sm:mt-2.5 inline-flex items-center gap-2 rounded-full bg-amber-500/20 px-2 sm:px-3 py-1">
                      <span className="text-xs font-semibold text-amber-300">
                        {currentPoints} pts
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: NFT Reward Preview - Apple-style card */}
              <div className="relative z-10 mr-3 sm:mr-4 md:mr-6 h-16 w-16 sm:h-20 sm:w-20 md:h-24 md:w-24 flex-shrink-0 overflow-hidden rounded-xl">
                <div
                  className={cn(
                    'absolute inset-0 rounded-xl transition-all duration-500',
                    isUnlocked
                      ? 'bg-gradient-to-br from-white/20 via-white/10 to-transparent backdrop-blur-sm'
                      : 'bg-gradient-to-br from-black/80 via-black/70 to-black/80'
                  )}
                />
                <div
                  className={cn(
                    'relative h-full w-full rounded-xl bg-gradient-to-br from-gray-800 to-gray-900 transition-all duration-500',
                    isUnlocked
                      ? 'ring-2 ring-white/30 shadow-lg'
                      : 'ring-2 ring-white/5 opacity-30 grayscale',
                    isCurrentTier && 'ring-amber-400/50 shadow-xl shadow-amber-500/30'
                  )}
                >
                  {isLocked && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                      <div className="text-2xl opacity-50">🔒</div>
                    </div>
                  )}
                </div>
                {isCurrentTier && (
                  <div className="absolute -inset-1 animate-pulse rounded-xl bg-amber-500/20 blur-sm" />
                )}
              </div>

              {/* Current Tier Marker - Apple-style badge */}
              {isCurrentTier && (
                <div className="absolute left-1/2 top-full -translate-x-1/2 translate-y-4">
                  <div className="relative">
                    {/* User Badge with glow */}
                    <div className="flex flex-col items-center">
                      <div className="relative">
                        {/* Pulsing glow effect */}
                        <div className="absolute inset-0 animate-ping rounded-full bg-amber-500/20 blur-xl" />
                        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-600 shadow-2xl ring-4 ring-black/50">
                          <div className="text-3xl font-bold text-black">
                            {username.charAt(0).toUpperCase()}
                          </div>
                        </div>
                      </div>
                      {/* Points Badge - Glassmorphism */}
                      <div className="mt-3 rounded-full bg-black/60 px-5 py-2 backdrop-blur-xl border border-white/10 shadow-xl">
                        <div className="text-sm font-semibold text-white">
                          {currentPoints} pts
                        </div>
                      </div>
                      {/* Next Tier Info */}
                      {nextTier && pointsToNextTier > 0 && (
                        <div className="mt-3 text-xs font-light text-white/50">
                          {pointsToNextTier} points until{' '}
                          <span className={cn('font-medium', tiers[currentTierIndex - 1].color)}>
                            {nextTier.name}
                          </span>
                        </div>
                      )}
                      {!nextTier && (
                        <div className="mt-3 text-sm font-semibold text-amber-400">
                          🏆 Peak Achieved
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
          })}
        </div>
      </div>

      {/* Current Tier Summary - Apple-style card */}
      <div className="mt-20 flex justify-center px-6">
        <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-gradient-to-br from-black/70 via-black/50 to-black/70 p-8 text-center backdrop-blur-2xl shadow-2xl">
          <div className="mb-6 flex items-center justify-center gap-4">
            <div className={cn('text-4xl', currentTier.color)}>
              {currentTier.icon}
            </div>
            <div>
              <h3 className={cn('text-3xl font-light tracking-tight', currentTier.color)}>
                {currentTier.name}
              </h3>
              <p className="mt-1 text-sm font-light text-white/60">{currentTier.description}</p>
            </div>
          </div>
          <div className="mt-6 text-5xl font-light tracking-tight text-white">
            {currentPoints} <span className="text-xl font-light text-white/50">points</span>
          </div>
          {nextTier && pointsToNextTier > 0 && (
            <div className="mt-6 text-sm font-light text-white/50">
              {pointsToNextTier} points until{' '}
              <span className={cn('font-medium', tiers[currentTierIndex - 1].color)}>
                {nextTier.name}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
