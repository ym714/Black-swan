/**
 * NFT Metadata utilities
 * Provides metadata for Achievement NFTs including images, descriptions, and tier information
 */

import type { AchievementNFT } from './types';

export interface NFTMetadata {
  tier: number;
  name: string;
  description: string;
  imageUrl: string;
  color: string;
  gradient: string;
}

/**
 * Get metadata for an Achievement NFT based on its tier
 */
export function getNFTMetadata(nft: AchievementNFT): NFTMetadata {
  return getTierMetadata(nft.tier);
}

/**
 * Get metadata for a specific tier
 */
export function getTierMetadata(tier: number): NFTMetadata {
  // Try to load IPFS URLs from metadata file, fallback to local images
  let ipfsMetadata: Record<number, { image: string }> = {};
  try {
    // This will be populated after IPFS upload
    // For now, use local SVG images
    ipfsMetadata = {};
  } catch {
    // Metadata file not found, use local images
  }

  const metadata: Record<number, NFTMetadata> = {
    1: {
      tier: 1,
      name: 'Bronze Achievement',
      description: 'You\'ve earned a Bronze Achievement NFT! This represents your dedication to making predictions and earning points.',
      imageUrl: ipfsMetadata[1]?.image || '/images/nft-tier-1.svg',
      color: '#cd7f32',
      gradient: 'linear-gradient(135deg, #cd7f32 0%, #a0522d 100%)',
    },
    2: {
      tier: 2,
      name: 'Silver Achievement',
      description: 'Congratulations on earning a Silver Achievement NFT! Your consistent performance has been recognized.',
      imageUrl: ipfsMetadata[2]?.image || '/images/nft-tier-2.svg',
      color: '#c0c0c0',
      gradient: 'linear-gradient(135deg, #c0c0c0 0%, #a8a8a8 100%)',
    },
    3: {
      tier: 3,
      name: 'Gold Achievement',
      description: 'Outstanding! You\'ve earned a Gold Achievement NFT. Your prediction skills are truly impressive!',
      imageUrl: ipfsMetadata[3]?.image || '/images/nft-tier-3.svg',
      color: '#ffd700',
      gradient: 'linear-gradient(135deg, #ffd700 0%, #ffa500 100%)',
    },
    4: {
      tier: 4,
      name: 'Platinum Achievement',
      description: 'Exceptional performance! Your Platinum Achievement NFT showcases your mastery of prediction markets.',
      imageUrl: ipfsMetadata[4]?.image || '/images/nft-tier-4.svg',
      color: '#e5e4e2',
      gradient: 'linear-gradient(135deg, #e5e4e2 0%, #b8b8b8 100%)',
    },
    5: {
      tier: 5,
      name: 'Diamond Achievement',
      description: 'Legendary! You\'ve achieved the highest tier - Diamond. This rare NFT represents your elite status in prediction markets.',
      imageUrl: ipfsMetadata[5]?.image || '/images/nft-tier-5.svg',
      color: '#b9f2ff',
      gradient: 'linear-gradient(135deg, #b9f2ff 0%, #00bfff 100%)',
    },
  };

  return metadata[tier] || metadata[1];
}

/**
 * Get tier name from tier number
 */
export function getTierName(tier: number): string {
  const names: Record<number, string> = {
    1: 'Bronze',
    2: 'Silver',
    3: 'Gold',
    4: 'Platinum',
    5: 'Diamond',
  };
  return names[tier] || 'Unknown';
}

/**
 * Get tier emoji
 */
export function getTierEmoji(tier: number): string {
  const emojis: Record<number, string> = {
    1: '🥉',
    2: '🥈',
    3: '🥇',
    4: '💎',
    5: '💠',
  };
  return emojis[tier] || '🏆';
}

