import { SuiClient, getFullnodeUrl } from '@mysten/sui.js/client';
import * as dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { join } from 'path';

// Load environment variables
dotenv.config();

// Configuration from environment
export const NETWORK = process.env.NETWORK || 'testnet';
export const PACKAGE_ID = process.env.PACKAGE_ID || '';
export const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || '';
export const ADMIN_CAP_ID = process.env.ADMIN_CAP_ID || '';
export const GLOBAL_STATE_ID = process.env.GLOBAL_STATE_ID || '';

// Sui client
export const suiClient = new SuiClient({
  url: getFullnodeUrl(NETWORK as 'testnet' | 'mainnet' | 'devnet' | 'localnet'),
});

// Module constants
export const MODULE_NAME = 'prediction';
export const PACKAGE_NAME = 'one_pickem';

// Helper to read JSON config files
export function readMarketConfig(filename: string): any {
  const configPath = join(process.cwd(), '..', 'config', filename);
  try {
    const content = readFileSync(configPath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    throw new Error(`Failed to read config file ${filename}: ${error}`);
  }
}

// Validate required environment variables
export function validateConfig() {
  const required = ['PACKAGE_ID', 'ADMIN_SECRET_KEY'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
