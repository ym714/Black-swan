/**
 * Upload Passport NFT Image to IPFS
 * 
 * Uploads the ONE 173 poster image to IPFS for PassportNFT
 * 
 * Usage:
 *   npm run upload:passport-image
 * 
 * Prerequisites:
 *   - IPFS node running locally, or
 *   - Pinata API key (PINATA_API_KEY, PINATA_SECRET_KEY), or
 *   - Web3.Storage API key (WEB3_STORAGE_TOKEN)
 */

import { readFileSync } from 'fs';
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
    throw new Error('PINATA_API_KEY and PINATA_SECRET_KEY environment variables are required for Pinata');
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
 * Upload Passport NFT image to IPFS
 */
async function uploadPassportImage(): Promise<IPFSUploadResult | null> {
  console.log('📤 Uploading Passport NFT Image to IPFS...\n');

  const imagePath = join(process.cwd(), '..', 'web', 'public', 'images', 'one173.png');
  
  try {
    const fileBuffer = readFileSync(imagePath);
    const filename = 'one173-passport-nft.png';

    console.log(`Uploading ${filename}...`);

    const uploadMethod = process.env.IPFS_METHOD || 'web3storage'; // web3storage, pinata, local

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
    const result = { filename, cid, url };

    console.log(`✅ ${filename}`);
    console.log(`   CID: ${cid}`);
    console.log(`   URL: ${url}\n`);

    return result;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      console.error(`❌ Image not found at: ${imagePath}`);
      console.error('   Please ensure one173.png exists in web/public/images/');
    } else {
      console.error(`❌ Failed to upload:`, error.message);
    }
    return null;
  }
}

/**
 * Save image URL to config file
 */
async function saveImageURL(imageUrl: string) {
  const configPath = join(process.cwd(), '..', 'web', 'public', 'config', 'passport-nft-image.json');
  const fs = await import('fs');
  const path = await import('path');
  
  // Ensure directory exists
  const dir = path.dirname(configPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const config = {
    imageUrl,
    updatedAt: new Date().toISOString(),
  };

  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
  console.log(`✅ Image URL saved to: ${configPath}\n`);
}

/**
 * Main upload function
 */
async function main() {
  try {
    const result = await uploadPassportImage();

    if (!result) {
      console.log('Failed to upload image.');
      process.exit(1);
    }

    // Save image URL to config file
    await saveImageURL(result.url);

    // Print summary
    console.log('📊 Upload Summary:');
    console.log('─'.repeat(60));
    console.log(`Filename: ${result.filename}`);
    console.log(`CID: ${result.cid}`);
    console.log(`URL: ${result.url}`);
    console.log('─'.repeat(60));
    console.log('\n💡 Use this URL in the PassportNFT image_url field when minting.');

  } catch (error: any) {
    console.error('❌ Upload failed:', error.message);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

export { uploadPassportImage, getIPFSURL };

