import { GameCharacter } from './types';

export const CHARACTERS: GameCharacter[] = [
  {
    id: 'apex_01',
    name: 'APEX-01',
    cost: 0,
    colorBody: '#00F2FF', // cyan
    colorStroke: '#FF00FF', // magenta
    colorCockpit: '#FFFFFF', // white
    speed: 3.5,
    maxHp: 100,
    damageMultiplier: 1.0,
    magnetRadius: 110,
    description: 'Model standar serbaguna dengan propulsi dan sistem senjata seimbang.',
    starterWeapon: 'blaster',
    specialTrait: 'Sistem Terkalibrasi (Seimbang)',
  },
  {
    id: 'vulcan_shield',
    name: 'VULCAN SHIELD',
    cost: 150,
    colorBody: '#FF5500', // orange
    colorStroke: '#FFCC00', // gold
    colorCockpit: '#A8A29E', // slate
    speed: 2.8,
    maxHp: 150,
    damageMultiplier: 1.15,
    magnetRadius: 100,
    description: 'Kapal tempur berlapis baja berat. Memulai permainan dengan perisai pasif aktif.',
    starterWeapon: 'blaster',
    specialTrait: 'Integritas Tinggi & Mulai dengan Perisai',
  },
  {
    id: 'velocity_phantom',
    name: 'VELOCITY PHANTOM',
    cost: 300,
    colorBody: '#CCFF00', // lime
    colorStroke: '#00FF88', // neon green
    colorCockpit: '#0A001F', // deep indigo
    speed: 4.6,
    maxHp: 80,
    damageMultiplier: 0.95,
    magnetRadius: 140,
    description: 'Pesawat penyusup ultra-ringan dengan kecepatan bermanuver dan jangkauan magnetik luar biasa.',
    starterWeapon: 'blaster',
    specialTrait: 'Mobilitas Ekstrem & Magnet Luas',
  },
  {
    id: 'nebula_siren',
    name: 'NEBULA SIREN',
    cost: 600,
    colorBody: '#A020F0', // purple
    colorStroke: '#FF00FF', // pink
    colorCockpit: '#00F2FF', // cyan window
    speed: 3.2,
    maxHp: 110,
    damageMultiplier: 1.25,
    magnetRadius: 115,
    description: 'Kapal induk mini bertenaga kosmis. Memulai dengan senjata Orbiting Beacon yang langsung mengitari kapal.',
    starterWeapon: 'orbit',
    specialTrait: 'Memulai dengan Orbiting Beacon',
  }
];

const UNLOCKED_CHARS_KEY = 'space_survivors_unlocked_chars_v1';
const SELECTED_CHAR_KEY = 'space_survivors_selected_char_v1';
const COINS_KEY = 'space_survivors_coins_v1';

export const getCoins = (): number => {
  const coinsStr = localStorage.getItem(COINS_KEY);
  if (!coinsStr) return 0;
  return parseInt(coinsStr, 10) || 0;
};

export const saveCoins = (coins: number): void => {
  localStorage.setItem(COINS_KEY, coins.toString());
};

export const getUnlockedCharacters = (): string[] => {
  const unlocked = localStorage.getItem(UNLOCKED_CHARS_KEY);
  if (!unlocked) {
    // Default apex_01 is always unlocked
    return ['apex_01'];
  }
  try {
    const list = JSON.parse(unlocked);
    if (!Array.isArray(list)) return ['apex_01'];
    if (!list.includes('apex_01')) list.push('apex_01');
    return list;
  } catch (e) {
    return ['apex_01'];
  }
};

export const unlockCharacter = (id: string): void => {
  const list = getUnlockedCharacters();
  if (!list.includes(id)) {
    list.push(id);
    localStorage.setItem(UNLOCKED_CHARS_KEY, JSON.stringify(list));
  }
};

export const getSelectedCharacterId = (): string => {
  const selected = localStorage.getItem(SELECTED_CHAR_KEY);
  if (!selected) return 'apex_01';
  return selected;
};

export const setSelectedCharacterId = (id: string): void => {
  localStorage.setItem(SELECTED_CHAR_KEY, id);
};

export const getSelectedCharacter = (): GameCharacter => {
  const id = getSelectedCharacterId();
  return CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
};
