export type GamePhase = 'MENU' | 'PLAYING' | 'UPGRADE' | 'GAMEOVER' | 'PAUSED';

export interface Weapon {
  id: string;
  name: string;
  level: number;
  maxLevel: number;
  damage: number;
  cooldown: number; // in ms
  lastFired: number; // timestamp
  description: string;
}

export interface Player {
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  xp: number;
  xpToNextLevel: number;
  level: number;
  speed: number;
  damageMultiplier: number;
  magnetRadius: number;
  score: number;
  kills: number;
  weapons: Weapon[];
  shieldActive: boolean;
  shieldStrength: number;
  maxShieldStrength: number;
  pulseCooldown: number; // active ability cooldown in ms
  lastPulseFired: number; // timestamp
  doubleDamageActive: boolean;
  doubleDamageTimeLeft: number; // in seconds
  coinsCollected: number;
  characterId: string;
}

export interface Enemy {
  id: string;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  type: 'crawler' | 'speeder' | 'tank' | 'boss';
  color: string;
  scoreValue: number;
  xpValue: number;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  life: number; // in frames or distance
  pierce: number; // number of enemies it can pierce
}

export interface OrbitLaser {
  angle: number;
  radius: number;
  damage: number;
}

export interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  damage: number;
  targetId: string | null;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  size: number;
  decay: number;
}

export interface XPGem {
  id: string;
  x: number;
  y: number;
  value: number;
  color: string;
}

export interface PowerUp {
  id: string;
  x: number;
  y: number;
  type: 'health' | 'nuke' | 'shield' | 'double_damage';
  color: string;
  radius: number;
}

export interface UpgradeOption {
  id: string;
  name: string;
  description: string;
  cost: number; // Can be free on level up or paid in crystals/score
  icon: string;
  rarity: 'common' | 'rare' | 'epic';
  effect: (player: Player) => Player;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  size: number;
  vy: number;
}

export interface CoinItem {
  id: string;
  x: number;
  y: number;
  value: number;
  radius: number;
}

export interface GameCharacter {
  id: string;
  name: string;
  cost: number;
  colorBody: string;
  colorStroke: string;
  colorCockpit: string;
  speed: number;
  maxHp: number;
  damageMultiplier: number;
  magnetRadius: number;
  description: string;
  starterWeapon: 'blaster' | 'orbit' | 'rockets';
  specialTrait: string;
}

