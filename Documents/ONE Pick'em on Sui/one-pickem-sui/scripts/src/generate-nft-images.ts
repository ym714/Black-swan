/**
 * Generate NFT Images
 * 
 * Generates SVG images for Achievement NFTs based on tier
 * 
 * Usage:
 *   npm run generate:nft-images
 * 
 * Output:
 *   web/public/images/nft-tier-{1-5}.svg
 */

import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

interface TierConfig {
  tier: number;
  name: string;
  color: string;
  gradient: string[];
  emoji: string;
}

const tierConfigs: TierConfig[] = [
  {
    tier: 1,
    name: 'Bronze',
    color: '#cd7f32',
    gradient: ['#cd7f32', '#a0522d', '#8b4513'],
    emoji: '🥉',
  },
  {
    tier: 2,
    name: 'Silver',
    color: '#c0c0c0',
    gradient: ['#c0c0c0', '#a8a8a8', '#808080'],
    emoji: '🥈',
  },
  {
    tier: 3,
    name: 'Gold',
    color: '#ffd700',
    gradient: ['#ffd700', '#ffa500', '#ff8c00'],
    emoji: '🥇',
  },
  {
    tier: 4,
    name: 'Platinum',
    color: '#e5e4e2',
    gradient: ['#e5e4e2', '#b8b8b8', '#a0a0a0'],
    emoji: '💎',
  },
  {
    tier: 5,
    name: 'Diamond',
    color: '#b9f2ff',
    gradient: ['#b9f2ff', '#00bfff', '#0080ff'],
    emoji: '💠',
  },
];

function generateSVG(config: TierConfig): string {
  const { tier, name, gradient, emoji } = config;
  
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="gradient-${tier}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${gradient[0]};stop-opacity:1" />
      <stop offset="50%" style="stop-color:${gradient[1]};stop-opacity:1" />
      <stop offset="100%" style="stop-color:${gradient[2]};stop-opacity:1" />
    </linearGradient>
    <filter id="glow">
      <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
      <feMerge>
        <feMergeNode in="coloredBlur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  
  <!-- Background -->
  <rect width="400" height="400" rx="20" fill="url(#gradient-${tier})" opacity="0.9"/>
  
  <!-- Border -->
  <rect x="10" y="10" width="380" height="380" rx="15" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="4"/>
  
  <!-- Inner glow -->
  <rect x="20" y="20" width="360" height="360" rx="10" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2"/>
  
  <!-- Tier number circle -->
  <circle cx="200" cy="120" r="50" fill="rgba(0,0,0,0.3)" stroke="rgba(255,255,255,0.5)" stroke-width="3"/>
  <text x="200" y="135" font-family="Arial, sans-serif" font-size="48" font-weight="bold" fill="white" text-anchor="middle">${tier}</text>
  
  <!-- Emoji -->
  <text x="200" y="240" font-size="120" text-anchor="middle" filter="url(#glow)">${emoji}</text>
  
  <!-- Tier name -->
  <text x="200" y="300" font-family="Arial, sans-serif" font-size="32" font-weight="bold" fill="white" text-anchor="middle" filter="url(#glow)">${name}</text>
  
  <!-- Achievement text -->
  <text x="200" y="340" font-family="Arial, sans-serif" font-size="18" fill="rgba(255,255,255,0.9)" text-anchor="middle">Achievement NFT</text>
  
  <!-- Decorative elements -->
  <circle cx="80" cy="80" r="8" fill="rgba(255,255,255,0.3)"/>
  <circle cx="320" cy="80" r="8" fill="rgba(255,255,255,0.3)"/>
  <circle cx="80" cy="320" r="8" fill="rgba(255,255,255,0.3)"/>
  <circle cx="320" cy="320" r="8" fill="rgba(255,255,255,0.3)"/>
</svg>`;
}

async function generateNFTImages() {
  console.log('🎨 Generating NFT Images...\n');

  // Create images directory if it doesn't exist
  const imagesDir = join(process.cwd(), '..', 'web', 'public', 'images');
  try {
    mkdirSync(imagesDir, { recursive: true });
  } catch (error) {
    // Directory might already exist
  }

  // Generate SVG for each tier
  for (const config of tierConfigs) {
    const svg = generateSVG(config);
    const filename = `nft-tier-${config.tier}.svg`;
    const filepath = join(imagesDir, filename);
    
    writeFileSync(filepath, svg, 'utf-8');
    console.log(`✅ Generated: ${filename}`);
  }

  // Generate a combined preview
  const previewSVG = generatePreviewSVG(tierConfigs);
  const previewPath = join(imagesDir, 'nft-preview.svg');
  writeFileSync(previewPath, previewSVG, 'utf-8');
  console.log(`✅ Generated: nft-preview.svg`);

  console.log('\n✨ All NFT images generated successfully!');
  console.log(`📁 Output directory: ${imagesDir}`);
}

function generatePreviewSVG(configs: TierConfig[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="400" viewBox="0 0 1200 400" xmlns="http://www.w3.org/2000/svg">
  ${configs.map((config, index) => {
    const x = index * 240;
    return `
    <g transform="translate(${x}, 0)">
      <rect width="200" height="200" rx="10" fill="url(#gradient-${config.tier})" opacity="0.9"/>
      <text x="100" y="60" font-family="Arial" font-size="32" font-weight="bold" fill="white" text-anchor="middle">${config.tier}</text>
      <text x="100" y="120" font-size="80" text-anchor="middle">${config.emoji}</text>
      <text x="100" y="170" font-family="Arial" font-size="20" font-weight="bold" fill="white" text-anchor="middle">${config.name}</text>
    </g>`;
  }).join('')}
</svg>`;
}

// Run if executed directly
if (require.main === module) {
  generateNFTImages()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('Error generating images:', error);
      process.exit(1);
    });
}

export { generateNFTImages, tierConfigs };

