// TypeScript types matching Move structs

export interface Event {
  id: string;
  event_id: string; // u64 as string
}

export interface Market {
  id: string;
  event_id: string; // u64 as string
  resolved: boolean;
  correct_answer: number; // u8
  // Additional fields for UI (not in Move struct)
  market_type?: 'winner' | 'crystal';
  fighter1?: string;
  fighter2?: string;
  question?: string;
  options?: string[];
}

export interface FanPassport {
  id: string;
  owner: string;
  markets?: string[]; // Array of Market IDs stored in the passport
  picks?: string[];    // Array of UserPick IDs stored in the passport
}

export interface UserPick {
  id: string;
  owner: string;
  market: string; // ID as string
  answer: number; // u8
  total_points: string; // u64 as string
  one_173_points: string; // u64 as string
  scored: boolean;
}

export interface Config {
  id: string;
  version: string; // u64 as string
}

export interface GlobalState {
  id: string;
  config: Config;
  fan_registry: {
    id: string;
  };
}

/// Passport NFT awarded when user creates a Fan Passport
export interface PassportNFT {
  id: string;
  owner: string;
  minted_at: string; // u64 as string
  image_url?: string; // IPFS URL or image URL (stored as vector<u8> in Move)
}

/// Achievement NFT awarded when all markets are resolved
export interface AchievementNFT {
  id: string;
  owner: string;
  tier: number; // 1-5 (points-based tier)
  total_points: string; // u64 as string
  event_id: string; // u64 as string
  minted_at: string; // u64 as string
}

// Dashboard computed values
export interface DashboardStats {
  total_winner: number;
  total_crystal: number;
  answered_winner: number;
  answered_crystal: number;
  current_points: number;
  one_173_points: number;
}
