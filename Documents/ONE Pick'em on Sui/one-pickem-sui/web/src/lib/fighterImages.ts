/**
 * Fighter image mappings
 * Maps fighter names to their image file paths
 */

export interface FighterImageMap {
  [fighterName: string]: string;
}

// Map fighter names to image files
// Images are stored in /public/images/ directory
export const fighterImages: FighterImageMap = {
  // Match 1: Superbon vs Masaaki Noiri
  'Superbon': '/images/image copy.png',
  'Masaaki Noiri': '/images/image copy 2.png',
  
  // Match 2: Yuya Wakamatsu vs Joshua Pacio
  'Yuya Wakamatsu': '/images/image copy 3.png',
  'Joshua Pacio': '/images/image copy 4.png',
  
  // Match 3: Nadaka vs Numsurin Chor Ketwina
  'Nadaka': '/images/image copy 5.png',
  'Numsurin Chor Ketwina': '/images/image copy 6.png',
  
  // Match 4: Rodtang Jitmuangnon vs Nong-O Hama
  'Rodtang Jitmuangnon': '/images/image copy 7.png',
  'Nong-O Hama': '/images/image copy 8.png',
  
  // Match 5: Christian Lee vs Alibeg Rasulov
  'Christian Lee': '/images/image copy 9.png',
  'Alibeg Rasulov': '/images/image copy 10.png',
  
  // Match 6: Takeru Segawa vs Denis Puric
  'Takeru Segawa': '/images/image copy 11.png',
  'Denis Puric': '/images/image.png',
  
  // Match 7: Marat Grigorian vs Rukiya Anpo
  'Marat Grigorian': '/images/image copy 12.png',
  'Rukiya Anpo': '/images/image copy 13.png',
  
  // Match 8: Superlek Kiatmoo9 vs Yuki Yoza
  'Superlek Kiatmoo9': '/images/image copy 14.png',
  'Yuki Yoza': '/images/image copy 15.png',
  
  // Match 9: Nabil Anane vs Hiromi Wajima
  'Nabil Anane': '/images/image copy 16.png',
  'Hiromi Wajima': '/images/image copy 17.png',
  
  // Match 10: Stamp Fairtex vs Kana Morimoto
  'Stamp Fairtex': '/images/image copy 18.png',
  'Kana Morimoto': '/images/image copy 19.png',
  
  // Match 11: Shozo Isojima vs Tye Ruotolo
  'Shozo Isojima': '/images/image copy 20.png',
  'Tye Ruotolo': '/images/image copy 21.png',
  
  // Match 12: Giancarlo Bodoni vs Rafael Lovato Jr.
  'Giancarlo Bodoni': '/images/image copy 22.png',
  'Rafael Lovato Jr.': '/images/image copy 23.png',
  
  // Match 13: Jake Peacock vs Suakim Sor Jor Tongprajin
  'Jake Peacock': '/images/image copy 24.png',
  'Suakim Sor Jor Tongprajin': '/images/image copy 25.png',
  
  // Match 14: Ryugo Takeuchi vs Shamil Erdogan
  'Ryugo Takeuchi': '/images/image copy 26.png',
  'Shamil Erdogan': '/images/image copy 27.png',
  
  // Match 15: Shinya Aoki vs Hiroyuki Tetsuka
  'Shinya Aoki': '/images/image copy 28.png',
  'Hiroyuki Tetsuka': '/images/image copy 29.png',
  
  // Match 16: Chihiro Sawada vs Itsuki Hirata
  'Chihiro Sawada': '/images/image copy 30.png',
  'Itsuki Hirata': '/images/image copy 31.png',
  
  // Match 17: Wei Rui vs Hiroki Akimoto
  'Wei Rui': '/images/image copy 32.png',
  'Hiroki Akimoto': '/images/image copy 33.png',
};

/**
 * Get image path for a fighter
 */
export function getFighterImage(fighterName: string): string {
  return fighterImages[fighterName] || '/images/image.png'; // Fallback to default image
}

