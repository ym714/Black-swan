/**
 * IPFS Upload Utility
 * 
 * Uploads NFT images and metadata to IPFS
 * 
 * Usage:
 *   npm run upload:ipfs
 * 
 * Prerequisites:
 *   - IPFS node running locally, or
 *   - Pinata API key (PINATA_API_KEY, PINATA_SECRET_KEY), or
 *   - Web3.Storage API key (WEB3_STORAGE_TOKEN)
 */

import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import * as dotenv from 'dotenv';

dotenv.config();

interface IPFSUploadResult {
  filename: string;
  cid: string;
  url: string;
}

/**
 * Upload to IPFS using Web3.Storage
 */
async function uploadToWeb3Storage(file: Buffer, filename: string): Promise<string> {
  const WEB3_STORAGE_TOKEN = process.env.WEB3_STORAGE_TOKEN;
  
  if (!WEB3_STORAGE_TOKEN) {
    throw new Error('WEB3_STORAGE_TOKEN environment variable is required for Web3.Storage');
  }

  const FormData = (await import('form-data')).default;
  const formData = new FormData();
  formData.append('file', file, { filename });

  const response = await fetch('https://api.web3.storage/upload', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${WEB3_STORAGE_TOKEN}`,
    },
    body: formData as any,
  });

  if (!response.ok) {
    throw new Error(`Web3.Storage upload failed: ${response.statusText}`);
  }

  const data = await response.json();
  return data.cid;
}

/**
 * Upload to IPFS using Pinata
 */
async function uploadToPinata(file: Buffer, filename: string): Promise<string> {
  const PINATA_API_KEY = process.env.PINATA_API_KEY;
  const PINATA_SECRET_KEY = process.env.PINATA_SECRET_KEY;

  if (!PINATA_API_KEY || !PINATA_SECRET_KEY) {
    throw new Error('PINATA_API_KEY and PINATA_SECRET_SECRET environment variables are required for Pinata');
  }

  const FormData = (await import('form-data')).default;
  const formData = new FormData();
  formData.append('file', file, { filename });

  const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
    method: 'POST',
    headers: {
      'pinata_api_key': PINATA_API_KEY,
      'pinata_secret_api_key': PINATA_SECRET_KEY,
    },
    body: formData as any,
  });

  if (!response.ok) {
    throw new Error(`Pinata upload failed: ${response.statusText}`);
  }

  const data = await response.json();
  return data.IpfsHash;
}

/**
 * Upload to local IPFS node
 */
async function uploadToLocalIPFS(file: Buffer, filename: string): Promise<string> {
  const FormData = (await import('form-data')).default;
  const formData = new FormData();
  formData.append('file', file, { filename });

  const response = await fetch('http://127.0.0.1:5001/api/v0/add', {
    method: 'POST',
    body: formData as any,
  });

  if (!response.ok) {
    throw new Error(`Local IPFS upload failed: ${response.statusText}`);
  }

  const data = await response.json();
  return data.Hash;
}

/**
 * Get IPFS gateway URL
 */
function getIPFSURL(cid: string, gateway: string = 'ipfs.io'): string {
  return `https://${gateway}/ipfs/${cid}`;
}

/**
 * Upload NFT images to IPFS
 */
async function uploadNFTImages(): Promise<IPFSUploadResult[]> {
  console.log('📤 Uploading NFT Images to IPFS...\n');

  const imagesDir = join(process.cwd(), '..', 'web', 'public', 'images');
  const imageFiles = readdirSync(imagesDir).filter(f => f.startsWith('nft-tier-') && f.endsWith('.svg'));

  if (imageFiles.length === 0) {
    console.log('⚠️  No NFT images found. Run "npm run generate:nft-images" first.');
    return [];
  }

  const results: IPFSUploadResult[] = [];
  const uploadMethod = process.env.IPFS_METHOD || 'web3storage'; // web3storage, pinata, local

  for (const filename of imageFiles) {
    try {
      const filepath = join(imagesDir, filename);
      const fileBuffer = readFileSync(filepath);

      console.log(`Uploading ${filename}...`);

      let cid: string;
      switch (uploadMethod) {
        case 'pinata':
          cid = await uploadToPinata(fileBuffer, filename);
          break;
        case 'local':
          cid = await uploadToLocalIPFS(fileBuffer, filename);
          break;
        case 'web3storage':
        default:
          cid = await uploadToWeb3Storage(fileBuffer, filename);
          break;
      }

      const url = getIPFSURL(cid);
      results.push({ filename, cid, url });

      console.log(`✅ ${filename}`);
      console.log(`   CID: ${cid}`);
      console.log(`   URL: ${url}\n`);

    } catch (error: any) {
      console.error(`❌ Failed to upload ${filename}:`, error.message);
    }
  }

  return results;
}

/**
 * Generate metadata JSON files
 */
function generateMetadataJSON(uploadResults: IPFSUploadResult[]): Record<number, any> {
  const metadata: Record<number, any> = {};

  uploadResults.forEach((result) => {
    const tierMatch = result.filename.match(/nft-tier-(\d)\.svg/);
    if (tierMatch) {
      const tier = parseInt(tierMatch[1]);
      const tierNames: Record<number, string> = {
        1: 'Bronze Achievement',
        2: 'Silver Achievement',
        3: 'Gold Achievement',
        4: 'Platinum Achievement',
        5: 'Diamond Achievement',
      };

      metadata[tier] = {
        name: tierNames[tier],
        description: `Achievement NFT for ${tierNames[tier].replace(' Achievement', '')} tier`,
        image: result.url,
        attributes: [
          { trait_type: 'Tier', value: tier },
          { trait_type: 'Rarity', value: tier === 5 ? 'Legendary' : tier === 4 ? 'Epic' : tier === 3 ? 'Rare' : tier === 2 ? 'Uncommon' : 'Common' },
        ],
      };
    }
  });

  return metadata;
}

/**
 * Main upload function
 */
async function main() {
  try {
    const uploadResults = await uploadNFTImages();

    if (uploadResults.length === 0) {
      console.log('No images to upload.');
      return;
    }

    // Generate metadata
    const metadata = generateMetadataJSON(uploadResults);

    // Save metadata to file
    const metadataPath = join(process.cwd(), '..', 'web', 'public', 'images', 'nft-metadata.json');
    const fs = await import('fs');
    fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2), 'utf-8');
    console.log(`✅ Metadata saved to: ${metadataPath}\n`);

    // Print summary
    console.log('📊 Upload Summary:');
    console.log('─'.repeat(60));
    uploadResults.forEach((result) => {
      console.log(`${result.filename}:`);
      console.log(`  CID: ${result.cid}`);
      console.log(`  URL: ${result.url}`);
    });
    console.log('─'.repeat(60));

  } catch (error: any) {
    console.error('❌ Upload failed:', error.message);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

export { uploadNFTImages, getIPFSURL };

