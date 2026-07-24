import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  GamePhase, Player, Enemy, Bullet, Particle, XPGem, PowerUp, UpgradeOption, Weapon, CoinItem 
} from './types';
import { synth } from './audio';
import { MainMenu } from './components/MainMenu';
import { GameUI } from './components/GameUI';
import { TouchControls } from './components/TouchControls';
import { UpgradeScreen } from './components/UpgradeScreen';
import { GameOver } from './components/GameOver';
import { getSelectedCharacter, getCoins, saveCoins } from './characters';
import { Pause, Play, RefreshCw, Volume2, VolumeX } from 'lucide-react';

const HIGH_SCORE_KEY = 'space_survivors_high_score_v1';
const WORLD_WIDTH = 4000;
const WORLD_HEIGHT = 4000;

export default function App() {
  // Game state
  const [phase, setPhase] = useState<GamePhase>('MENU');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [survivalTime, setSurvivalTime] = useState(0);
  const [isMuted, setIsMuted] = useState(!synth.isEnabled());
  const [upgradeOptions, setUpgradeOptions] = useState<UpgradeOption[]>([]);

  // React state for HUD rendering (synchronized with canvas loop values)
  const [hudPlayer, setHudPlayer] = useState<Player>({
    x: 0,
    y: 0,
    radius: 12,
    hp: 100,
    maxHp: 100,
    xp: 0,
    xpToNextLevel: 10,
    level: 1,
    speed: 3.5,
    damageMultiplier: 1.0,
    magnetRadius: 100,
    score: 0,
    kills: 0,
    weapons: [],
    shieldActive: false,
    shieldStrength: 0,
    maxShieldStrength: 0,
    pulseCooldown: 6000,
    lastPulseFired: 0,
    doubleDamageActive: false,
    doubleDamageTimeLeft: 0,
    coinsCollected: 0,
    characterId: 'apex_01',
  });

  // Canvas and game loop references
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number | null>(null);

  // Keyboard & Touch state
  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const touchInputRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  // Core Game Engine instances stored in Refs for zero-latency in canvas loop
  const playerRef = useRef<Player>({
    x: 400,
    y: 300,
    radius: 12,
    hp: 100,
    maxHp: 100,
    xp: 0,
    xpToNextLevel: 10,
    level: 1,
    speed: 3.5,
    damageMultiplier: 1.0,
    magnetRadius: 100,
    score: 0,
    kills: 0,
    weapons: [
      {
        id: 'blaster',
        name: 'Plasma Blaster',
        level: 1,
        maxLevel: 5,
        damage: 15,
        cooldown: 550,
        lastFired: 0,
        description: 'Menembak proyektil plasma berkecepatan tinggi ke virus terdekat.'
      }
    ],
    shieldActive: false,
    shieldStrength: 0,
    maxShieldStrength: 0,
    pulseCooldown: 6000,
    lastPulseFired: 0,
    doubleDamageActive: false,
    doubleDamageTimeLeft: 0,
    coinsCollected: 0,
    characterId: 'apex_01',
  });

  const enemiesRef = useRef<Enemy[]>([]);
  const bulletsRef = useRef<Bullet[]>([]);
  const gemsRef = useRef<XPGem[]>([]);
  const coinsRef = useRef<CoinItem[]>([]);
  const powerupsRef = useRef<PowerUp[]>([]);
  const particlesRef = useRef<Particle[]>([]);

  // Timers and spawning properties
  const gameTimeRef = useRef<number>(0); // in seconds
  const lastSpawnTimeRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const playerDirectionAngle = useRef<number>(0);
  const screenshakeRef = useRef<number>(0);
  const floatingTextsRef = useRef<import('./types').FloatingText[]>([]);

  // Load High Score on initial load
  useEffect(() => {
    const saved = localStorage.getItem(HIGH_SCORE_KEY);
    if (saved) {
      setHighScore(parseInt(saved, 10));
    }
  }, []);

  // Sync mute state on startup
  useEffect(() => {
    setIsMuted(!synth.isEnabled());
  }, []);

  // Handle resizing of container & updating canvas sizing dynamically
  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const resizeCanvas = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;

      // Adjust player coordinates if out of bounds on resize
      if (playerRef.current.x > WORLD_WIDTH) {
        playerRef.current.x = WORLD_WIDTH / 2;
      }
      if (playerRef.current.y > WORLD_HEIGHT) {
        playerRef.current.y = WORLD_HEIGHT / 2;
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
    });

    resizeObserver.observe(containerRef.current);
    resizeCanvas();

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  const triggerPulse = () => {
    const p = playerRef.current;
    if (phase !== 'PLAYING') return;
    const now = performance.now();
    if (now - p.lastPulseFired < p.pulseCooldown) return;

    p.lastPulseFired = now;
    synth.playPulse();

    // Trigger visual screenshake
    screenshakeRef.current = 15;

    // Spawn shockwave particles
    const shockwaveRadius = 180;
    const pulseDamage = 60 * (p.doubleDamageActive ? 2 : 1) * p.damageMultiplier;

    // Create a circular wave of particles
    const particleCount = 60;
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      particlesRef.current.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(angle) * 6,
        vy: Math.sin(angle) * 6,
        color: '#FF00FF', // magenta wave
        alpha: 1.0,
        size: 3 + Math.random() * 2,
        decay: 0.03,
      });
    }

    // Add floating text
    floatingTextsRef.current.push({
      id: `float_${Date.now()}_${Math.random()}`,
      x: p.x,
      y: p.y - 15,
      text: 'PULSE BLAST!',
      color: '#FF00FF',
      alpha: 1.0,
      size: 16,
      vy: -1.5,
    });

    // Check hit for enemies in range
    enemiesRef.current.forEach(e => {
      const dist = Math.hypot(e.x - p.x, e.y - p.y);
      if (dist < shockwaveRadius) {
        const damageDealt = Math.round(pulseDamage);
        e.hp -= damageDealt;
        
        // Push back enemy
        const angle = Math.atan2(e.y - p.y, e.x - p.x);
        e.x += Math.cos(angle) * 45;
        e.y += Math.sin(angle) * 45;

        // Floating hit number
        floatingTextsRef.current.push({
          id: `float_${Date.now()}_${Math.random()}`,
          x: e.x,
          y: e.y - 10,
          text: `-${damageDealt}`,
          color: '#FF00FF',
          alpha: 1.0,
          size: 14,
          vy: -1.2,
        });

        // Extra shockwave hit particles
        for (let s = 0; s < 6; s++) {
          particlesRef.current.push({
            x: e.x,
            y: e.y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            color: '#00F2FF',
            alpha: 0.9,
            size: 2,
            decay: 0.04,
          });
        }
      }
    });

    // Reactively update HUD
    setHudPlayer({ ...p });
  };

  // Listen to keyboard inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current[key] = true;

      // Spacebar triggers special Pulse Cannon active ability
      if (e.key === ' ') {
        e.preventDefault(); // prevent default browser scroll
        if (phase === 'PLAYING') {
          triggerPulse();
        }
      }

      // Escape or P key triggers pause/unpause
      if (e.key === 'Escape' || key === 'p') {
        if (phase === 'PLAYING') {
          setPhase('PAUSED');
          synth.playHeal();
        } else if (phase === 'PAUSED') {
          setPhase('PLAYING');
          synth.playHeal();
          lastTimeRef.current = performance.now();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current[key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [phase]);

  // Init/Restart game function
  const startGame = () => {
    const activeChar = getSelectedCharacter();
    
    // Set starting weapon
    const startingWeapons: Weapon[] = [];
    if (activeChar.starterWeapon === 'orbit') {
      startingWeapons.push({
        id: 'orbit',
        name: 'Orbiting Beacon',
        level: 1,
        maxLevel: 5,
        damage: 20,
        cooldown: 0,
        lastFired: 0,
        description: 'Drone pengorbit melingkari kapal.'
      });
    } else {
      // Default: blaster
      startingWeapons.push({
        id: 'blaster',
        name: 'Plasma Blaster',
        level: 1,
        maxLevel: 5,
        damage: 15,
        cooldown: 500,
        lastFired: 0,
        description: 'Menembak proyektil plasma berkecepatan tinggi ke virus terdekat.'
      });
    }

    const hasShield = activeChar.id === 'vulcan_shield';

    // Reset all parameters
    playerRef.current = {
      x: WORLD_WIDTH / 2,
      y: WORLD_HEIGHT / 2,
      radius: 12,
      hp: activeChar.maxHp,
      maxHp: activeChar.maxHp,
      xp: 0,
      xpToNextLevel: 12,
      level: 1,
      speed: activeChar.speed,
      damageMultiplier: activeChar.damageMultiplier,
      magnetRadius: activeChar.magnetRadius,
      score: 0,
      kills: 0,
      weapons: startingWeapons,
      shieldActive: hasShield,
      shieldStrength: hasShield ? 30 : 0,
      maxShieldStrength: hasShield ? 30 : 0,
      pulseCooldown: 6000,
      lastPulseFired: 0,
      doubleDamageActive: false,
      doubleDamageTimeLeft: 0,
      coinsCollected: 0,
      characterId: activeChar.id,
    };

    enemiesRef.current = [];
    bulletsRef.current = [];
    gemsRef.current = [];
    coinsRef.current = [];
    powerupsRef.current = [];
    particlesRef.current = [];
    floatingTextsRef.current = [];
    screenshakeRef.current = 0;

    setScore(0);
    setSurvivalTime(0);
    gameTimeRef.current = 0;
    lastSpawnTimeRef.current = 0;
    lastTimeRef.current = performance.now();

    setHudPlayer({ ...playerRef.current });
    setPhase('PLAYING');
  };

  // Toggle Mute function
  const toggleMute = () => {
    synth.toggleMute();
    setIsMuted(!synth.isEnabled());
  };

  // Generate 3 random upgrade options upon level up
  const generateUpgrades = (player: Player): UpgradeOption[] => {
    const list: UpgradeOption[] = [];

    // Option A: Stats
    const statsUpgrades: UpgradeOption[] = [
      {
        id: 'heal',
        name: 'Restorasi Integritas',
        description: 'Memulihkan 40 HP integritas kapal dan meningkatkan Max HP sebesar 10.',
        cost: 0,
        icon: 'heart',
        rarity: 'common',
        effect: (p) => ({
          ...p,
          maxHp: p.maxHp + 10,
          hp: Math.min(p.maxHp + 10, p.hp + 40),
        }),
      },
      {
        id: 'speed',
        name: 'Pendorong Plasma',
        description: 'Meningkatkan kecepatan manuver kapal sebesar 12% dan radius magnet penarik kristal sebesar 20%.',
        cost: 0,
        icon: 'zap',
        rarity: 'common',
        effect: (p) => ({
          ...p,
          speed: p.speed * 1.12,
          magnetRadius: p.magnetRadius * 1.2,
        }),
      },
      {
        id: 'amplifier',
        name: 'Penguat Sinyal Laser',
        description: 'Meningkatkan seluruh daya hancur senjata sebesar 15%.',
        cost: 0,
        icon: 'swords',
        rarity: 'rare',
        effect: (p) => ({
          ...p,
          damageMultiplier: p.damageMultiplier * 1.15,
        }),
      },
      {
        id: 'pulse_overclock',
        name: 'Overclock Pulse Cannon',
        description: `Mengurangi jeda isi ulang Pulse Shockwave sebesar 1.5 detik (Saat ini: ${(player.pulseCooldown / 1000).toFixed(1)}s) dan meningkatkan efek blast!`,
        cost: 0,
        icon: 'zap',
        rarity: 'rare',
        effect: (p) => ({
          ...p,
          pulseCooldown: Math.max(1500, p.pulseCooldown - 1500),
        }),
      }
    ];

    // Option B: Upgrade existing weapons or add new ones
    const blaster = player.weapons.find(w => w.id === 'blaster');
    const orbit = player.weapons.find(w => w.id === 'orbit');
    const rockets = player.weapons.find(w => w.id === 'rockets');

    // Blaster Upgrade
    if (blaster && blaster.level < blaster.maxLevel) {
      statsUpgrades.push({
        id: 'up_blaster',
        name: 'Modulasi Blaster',
        description: `Meningkatkan level Plasma Blaster ke LV.${blaster.level + 1}. Kerusakan +25%, Jeda tembakan -15%.`,
        cost: 0,
        icon: 'swords',
        rarity: 'common',
        effect: (p) => {
          const weapons = p.weapons.map(w => {
            if (w.id === 'blaster') {
              return {
                ...w,
                level: w.level + 1,
                damage: w.damage + 6,
                cooldown: Math.max(150, w.cooldown - 60),
              };
            }
            return w;
          });
          return { ...p, weapons };
        }
      });
    }

    // Shield weapon (creates passive energy shield)
    if (player.maxShieldStrength === 0) {
      statsUpgrades.push({
        id: 'unlock_shield',
        name: 'Instalasi Perisai',
        description: 'Membuka modul perisai plasma pasif yang menyerap benturan s/d 40 damage. Meregenerasi perlahan.',
        cost: 0,
        icon: 'shield',
        rarity: 'rare',
        effect: (p) => {
          synth.playHeal();
          return {
            ...p,
            maxShieldStrength: 40,
            shieldStrength: 40,
            shieldActive: true,
          };
        }
      });
    } else {
      statsUpgrades.push({
        id: 'up_shield',
        name: 'Kapasitor Perisai',
        description: 'Memperkuat daya tahan Perisai sebesar +25 kapasitas maksimal dan mempercepat regenerasinya.',
        cost: 0,
        icon: 'shield',
        rarity: 'common',
        effect: (p) => {
          return {
            ...p,
            maxShieldStrength: p.maxShieldStrength + 25,
            shieldStrength: p.shieldStrength + 25,
          };
        }
      });
    }

    // Orbiting Lasers
    if (!orbit) {
      statsUpgrades.push({
        id: 'unlock_orbit',
        name: 'Orbiting Beacon',
        description: 'Membuka drone pertahanan yang mengorbit melingkari kapal dan membakar virus terdekat.',
        cost: 0,
        icon: 'rotate-cw',
        rarity: 'epic',
        effect: (p) => {
          const weapons = [...p.weapons, {
            id: 'orbit',
            name: 'Orbiting Beacon',
            level: 1,
            maxLevel: 5,
            damage: 20,
            cooldown: 0, // continuous
            lastFired: 0,
            description: 'Drone pengorbit melingkari kapal.'
          }];
          return { ...p, weapons };
        }
      });
    } else if (orbit.level < orbit.maxLevel) {
      statsUpgrades.push({
        id: 'up_orbit',
        name: 'Optimalisasi Beacon',
        description: `Meningkatkan Orbiting Beacon ke LV.${orbit.level + 1}. Kerusakan +30%.`,
        cost: 0,
        icon: 'rotate-cw',
        rarity: 'rare',
        effect: (p) => {
          const weapons = p.weapons.map(w => {
            if (w.id === 'orbit') {
              return {
                ...w,
                level: w.level + 1,
                damage: w.damage + 8,
              };
            }
            return w;
          });
          return { ...p, weapons };
        }
      });
    }

    // Rocket Weapon
    if (!rockets) {
      statsUpgrades.push({
        id: 'unlock_rockets',
        name: 'Modul Roket Spiral',
        description: 'Membuka sistem peluncur roket spiral pelacak otomatis yang menargetkan virus besar.',
        cost: 0,
        icon: 'disc',
        rarity: 'epic',
        effect: (p) => {
          const weapons = [...p.weapons, {
            id: 'rockets',
            name: 'Spiral Rockets',
            level: 1,
            maxLevel: 5,
            damage: 35,
            cooldown: 2000,
            lastFired: 0,
            description: 'Meluncurkan roket spiral berkala.'
          }];
          return { ...p, weapons };
        }
      });
    } else if (rockets.level < rockets.maxLevel) {
      statsUpgrades.push({
        id: 'up_rockets',
        name: 'Propulsi Roket',
        description: `Meningkatkan Roket Spiral ke LV.${rockets.level + 1}. Kerusakan +35%, Cooldown berkurang 250ms.`,
        cost: 0,
        icon: 'disc',
        rarity: 'rare',
        effect: (p) => {
          const weapons = p.weapons.map(w => {
            if (w.id === 'rockets') {
              return {
                ...w,
                level: w.level + 1,
                damage: w.damage + 12,
                cooldown: Math.max(800, w.cooldown - 250),
              };
            }
            return w;
          });
          return { ...p, weapons };
        }
      });
    }

    // Shuffle and pick 3
    const shuffled = [...statsUpgrades].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 3);
  };

  // Select upgrade option
  const handleSelectUpgrade = (upgrade: UpgradeOption) => {
    const updatedPlayer = upgrade.effect(playerRef.current);
    playerRef.current = updatedPlayer;
    setHudPlayer({ ...updatedPlayer });
    setPhase('PLAYING');
    lastTimeRef.current = performance.now(); // Reset delta timer to avoid jump
  };

  // Triggered when level up occurs inside the loop
  const triggerLevelUp = (currentPlayer: Player) => {
    synth.playLevelUp();
    
    // Spawn cool spark particles
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 5;
      particlesRef.current.push({
        x: currentPlayer.x,
        y: currentPlayer.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: 'rgba(34, 211, 238, 0.9)', // cyan spark
        alpha: 1,
        size: 3 + Math.random() * 4,
        decay: 0.015 + Math.random() * 0.015,
      });
    }

    const nextLevel = currentPlayer.level + 1;
    const nextXpToNextLevel = Math.round(currentPlayer.xpToNextLevel * 1.5) + 5;
    
    // Upgrade state
    playerRef.current = {
      ...currentPlayer,
      level: nextLevel,
      xp: currentPlayer.xp - currentPlayer.xpToNextLevel,
      xpToNextLevel: nextXpToNextLevel,
    };

    setUpgradeOptions(generateUpgrades(playerRef.current));
    setPhase('UPGRADE');
  };

  // Game Engine Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || phase !== 'PLAYING') {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gameLoop = (timestamp: number) => {
      if (lastTimeRef.current === 0) lastTimeRef.current = timestamp;
      const dt = timestamp - lastTimeRef.current;
      lastTimeRef.current = timestamp;

      // Update game survival timer
      gameTimeRef.current += dt / 1000;
      setSurvivalTime(Math.floor(gameTimeRef.current));

      const w = canvas.width;
      const h = canvas.height;

      // --- 1. PLAYER INPUT & MOVEMENT ---
      const p = playerRef.current;
      let dx = 0;
      let dy = 0;

      if (keysPressed.current['w'] || keysPressed.current['arrowup']) dy -= 1;
      if (keysPressed.current['s'] || keysPressed.current['arrowdown']) dy += 1;
      if (keysPressed.current['a'] || keysPressed.current['arrowleft']) dx -= 1;
      if (keysPressed.current['d'] || keysPressed.current['arrowright']) dx += 1;

      // Add Touch Joystick input vector
      if (touchInputRef.current.dx !== 0 || touchInputRef.current.dy !== 0) {
        dx += touchInputRef.current.dx;
        dy += touchInputRef.current.dy;
      }

      // Normalize speed if moving diagonally or exceeding max speed magnitude
      const inputLen = Math.hypot(dx, dy);
      if (inputLen > 1) {
        dx /= inputLen;
        dy /= inputLen;
      }

      p.x += dx * p.speed;
      p.y += dy * p.speed;

      // Keep Player in bounds
      p.x = Math.max(p.radius, Math.min(WORLD_WIDTH - p.radius, p.x));
      p.y = Math.max(p.radius, Math.min(WORLD_HEIGHT - p.radius, p.y));

      // Update player orientation angle
      if (dx !== 0 || dy !== 0) {
        playerDirectionAngle.current = Math.atan2(dy, dx);
        
        // Spawn neat rocket engine fuel thruster particles
        if (Math.random() < 0.4) {
          const rearAngle = playerDirectionAngle.current + Math.PI + (Math.random() * 0.4 - 0.2);
          particlesRef.current.push({
            x: p.x - Math.cos(playerDirectionAngle.current) * p.radius,
            y: p.y - Math.sin(playerDirectionAngle.current) * p.radius,
            vx: Math.cos(rearAngle) * (1 + Math.random() * 2),
            vy: Math.sin(rearAngle) * (1 + Math.random() * 2),
            color: Math.random() < 0.5 ? '#FF00FF' : '#00F2FF', // Vibrant Palette exhaust (magenta or cyan)
            alpha: 0.8,
            size: 2 + Math.random() * 3,
            decay: 0.03 + Math.random() * 0.03,
          });
        }
      }

      // Compute camera tracking coordinates centered on the player, clamped within the world
      const cameraX = Math.max(0, Math.min(WORLD_WIDTH - w, p.x - w / 2));
      const cameraY = Math.max(0, Math.min(WORLD_HEIGHT - h, p.y - h / 2));

      // Clear Screen with trailing dark grid and transparency for sleek movement trail
      ctx.fillStyle = '#0A001F'; // Vibrant Palette deep violet
      ctx.fillRect(0, 0, w, h);

      // Save context and apply screenshake and camera translation
      ctx.save();
      if (screenshakeRef.current > 0.1) {
        const shakeX = (Math.random() - 0.5) * screenshakeRef.current;
        const shakeY = (Math.random() - 0.5) * screenshakeRef.current;
        ctx.translate(shakeX, shakeY);
        screenshakeRef.current *= 0.9; // dampening
      }

      // Apply camera movement offset so everything is drawn relative to camera
      ctx.translate(-cameraX, -cameraY);

      // Render Ambient Grid Line system based on visible camera bounds
      ctx.strokeStyle = 'rgba(112, 0, 255, 0.12)'; // purple grid very dim
      ctx.lineWidth = 1;
      const gridSize = 40;
      const startX = Math.floor(cameraX / gridSize) * gridSize;
      const endX = Math.ceil((cameraX + w) / gridSize) * gridSize;
      const startY = Math.floor(cameraY / gridSize) * gridSize;
      const endY = Math.ceil((cameraY + h) / gridSize) * gridSize;

      for (let x = Math.max(0, startX); x <= Math.min(WORLD_WIDTH, endX); x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, Math.max(0, startY));
        ctx.lineTo(x, Math.min(WORLD_HEIGHT, endY));
        ctx.stroke();
      }
      for (let y = Math.max(0, startY); y <= Math.min(WORLD_HEIGHT, endY); y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(Math.max(0, startX), y);
        ctx.lineTo(Math.min(WORLD_WIDTH, endX), y);
        ctx.stroke();
      }

      // Draw World Boundary Neon Box:
      ctx.strokeStyle = '#FF00FF'; // Neon magenta
      ctx.lineWidth = 4;
      ctx.shadowColor = '#FF00FF';
      ctx.shadowBlur = 15;
      ctx.strokeRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      ctx.shadowBlur = 0; // reset

      // Regen Shield over time
      if (p.maxShieldStrength > 0 && p.shieldStrength < p.maxShieldStrength) {
        // Regenerate 1.5 shield strength per second
        p.shieldStrength = Math.min(p.maxShieldStrength, p.shieldStrength + (1.5 * dt / 1000));
      }

      // --- 2. ENEMY SPAWNING ---
      // Scale spawn rate over time. Starts at 1.5s, decreases to 0.4s at 5 minutes
      const minSpawnInterval = 400;
      const maxSpawnInterval = 1600;
      const spawnInterval = Math.max(minSpawnInterval, maxSpawnInterval - (gameTimeRef.current * 4));

      if (timestamp - lastSpawnTimeRef.current > spawnInterval) {
        lastSpawnTimeRef.current = timestamp;

        // Spawn a batch of enemies just outside the viewport bounds
        const spawnCount = Math.floor(gameTimeRef.current / 45) + 1; // Spawns more as time passes
        for (let i = 0; i < spawnCount; i++) {
          const spawnAngle = Math.random() * Math.PI * 2;
          const spawnDist = Math.max(w, h) / 2 + 50 + Math.random() * 100;
          let ex = p.x + Math.cos(spawnAngle) * spawnDist;
          let ey = p.y + Math.sin(spawnAngle) * spawnDist;

          // Clamp within world bounds
          ex = Math.max(15, Math.min(WORLD_WIDTH - 15, ex));
          ey = Math.max(15, Math.min(WORLD_HEIGHT - 15, ey));

          // Randomize enemy types based on difficulty scaling
          const roll = Math.random() * 100;
          let type: 'crawler' | 'speeder' | 'tank' | 'boss' = 'crawler';
          let radius = 10;
          let hp = 15 + Math.floor(gameTimeRef.current * 0.6);
          let speed = 1.6 + Math.random() * 0.4;
          let damage = 8 + Math.floor(gameTimeRef.current * 0.15);
          let color = '#7000FF'; // neon violet
          let xpValue = 1;

          if (roll > 94 && gameTimeRef.current > 90) {
            // Boss virus
            type = 'boss';
            radius = 24;
            hp = 300 + Math.floor(gameTimeRef.current * 5);
            speed = 0.8;
            damage = 30;
            color = '#FF00FF'; // neon magenta
            xpValue = 15;
          } else if (roll > 80 && gameTimeRef.current > 40) {
            // Tank virus
            type = 'tank';
            radius = 16;
            hp = 60 + Math.floor(gameTimeRef.current * 1.5);
            speed = 1.0;
            damage = 18;
            color = '#FF00FF'; // neon magenta
            xpValue = 4;
          } else if (roll > 55 && gameTimeRef.current > 15) {
            // Speeder virus
            type = 'speeder';
            radius = 8;
            hp = 10 + Math.floor(gameTimeRef.current * 0.3);
            speed = 2.6 + Math.random() * 0.6;
            damage = 6;
            color = '#CCFF00'; // neon lime
            xpValue = 2;
          }

          enemiesRef.current.push({
            id: `enemy_${Date.now()}_${Math.random()}`,
            x: ex,
            y: ey,
            radius,
            hp,
            maxHp: hp,
            speed,
            damage,
            type,
            color,
            scoreValue: xpValue * 15,
            xpValue,
          });
        }
      }

      // --- 3. AUTOMATIC SHOOTING LOGIC ---
      p.weapons.forEach(weapon => {
        if (weapon.id === 'blaster') {
          // Normal blaster
          if (timestamp - weapon.lastFired > weapon.cooldown) {
            // Find closest enemy
            let closestEnemy: Enemy | null = null;
            let minDist = Infinity;
            
            enemiesRef.current.forEach(e => {
              const d = Math.hypot(e.x - p.x, e.y - p.y);
              if (d < minDist) {
                minDist = d;
                closestEnemy = e;
              }
            });

            if (closestEnemy) {
              weapon.lastFired = timestamp;
              synth.playLaser();

              // Vector toward enemy
              const target: Enemy = closestEnemy;
              const angle = Math.atan2(target.y - p.y, target.x - p.x);
              
              // Shoot bullet
              bulletsRef.current.push({
                x: p.x + Math.cos(angle) * p.radius,
                y: p.y + Math.sin(angle) * p.radius,
                vx: Math.cos(angle) * 7.5,
                vy: Math.sin(angle) * 7.5,
                radius: 4,
                damage: weapon.damage * p.damageMultiplier * (p.doubleDamageActive ? 2 : 1),
                color: '#00F2FF', // bright neon cyan
                life: 120, // 2 seconds
                pierce: weapon.level >= 4 ? 2 : 1, // Unlock piercing at high levels!
              });
            }
          }
        } else if (weapon.id === 'rockets') {
          // Spiral homing rocket launcher
          if (timestamp - weapon.lastFired > weapon.cooldown) {
            // Pick random target in sight
            if (enemiesRef.current.length > 0) {
              weapon.lastFired = timestamp;
              synth.playLaser();

              const targetIdx = Math.floor(Math.random() * enemiesRef.current.length);
              const target = enemiesRef.current[targetIdx];
              const angle = Math.atan2(target.y - p.y, target.x - p.x);

              bulletsRef.current.push({
                x: p.x,
                y: p.y,
                vx: Math.cos(angle) * 4.5,
                vy: Math.sin(angle) * 4.5,
                radius: 6,
                damage: weapon.damage * p.damageMultiplier * (p.doubleDamageActive ? 2 : 1),
                color: '#CCFF00', // electric lime rocket
                life: 180,
                pierce: 3, // rockets pierce and explode!
              });
            }
          }
        }
      });

      // --- 4. MOVE & UPDATE BULLETS ---
      bulletsRef.current.forEach((b, bIdx) => {
        b.x += b.vx;
        b.y += b.vy;
        b.life--;

        // Draw Bullet
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0; // reset

        // Bullet spark particles
        if (Math.random() < 0.25) {
          particlesRef.current.push({
            x: b.x,
            y: b.y,
            vx: -b.vx * 0.2 + (Math.random() * 1 - 0.5),
            vy: -b.vy * 0.2 + (Math.random() * 1 - 0.5),
            color: b.color,
            alpha: 0.7,
            size: 1.5,
            decay: 0.05,
          });
        }
      });

      // Filter dead bullets
      bulletsRef.current = bulletsRef.current.filter(b => b.life > 0 && b.pierce > 0);

      // --- 5. MOVE & UPDATE ENEMIES ---
      enemiesRef.current.forEach(e => {
        // Move towards player
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 1) {
          e.x += (dx / dist) * e.speed;
          e.y += (dy / dist) * e.speed;
        }

        // --- ENEMY RENDERING ---
        ctx.fillStyle = e.color;
        ctx.strokeStyle = '#ffffff22';
        ctx.lineWidth = 1.5;
        
        ctx.beginPath();
        // Give bosses and tanks interesting geometric shield rings
        if (e.type === 'boss') {
          ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 0, 255, 0.4)';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Spiky spikes around boss virus
          ctx.strokeStyle = '#FF00FF';
          ctx.lineWidth = 2;
          for (let sp = 0; sp < 8; sp++) {
            const rot = (timestamp / 1500) + (sp * Math.PI / 4);
            ctx.beginPath();
            ctx.moveTo(e.x + Math.cos(rot) * e.radius, e.y + Math.sin(rot) * e.radius);
            ctx.lineTo(e.x + Math.cos(rot) * (e.radius + 6), e.y + Math.sin(rot) * (e.radius + 6));
            ctx.stroke();
          }
        } else if (e.type === 'tank') {
          // Octagon shape
          const sides = 8;
          for (let s = 0; s <= sides; s++) {
            const rot = (timestamp / 2000) + (s * Math.PI * 2 / sides);
            const px = e.x + Math.cos(rot) * e.radius;
            const py = e.y + Math.sin(rot) * e.radius;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.fill();
          ctx.stroke();
        } else if (e.type === 'speeder') {
          // Sharp triangle pointing towards player
          const angle = Math.atan2(dy, dx);
          ctx.moveTo(e.x + Math.cos(angle) * e.radius * 1.5, e.y + Math.sin(angle) * e.radius * 1.5);
          ctx.lineTo(e.x + Math.cos(angle + 2.3) * e.radius, e.y + Math.sin(angle + 2.3) * e.radius);
          ctx.lineTo(e.x + Math.cos(angle - 2.3) * e.radius, e.y + Math.sin(angle - 2.3) * e.radius);
          ctx.closePath();
          ctx.fill();
        } else {
          // standard crawler circle
          ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Render Enemy Mini HP Bar (if damaged)
        if (e.hp < e.maxHp) {
          const barW = e.radius * 1.8;
          const barH = 3;
          const barX = e.x - barW / 2;
          const barY = e.y - e.radius - 8;
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(barX, barY, barW, barH);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(barX, barY, barW * (e.hp / e.maxHp), barH);
        }

        // --- BULLET COLLISION WITH ENEMY ---
        bulletsRef.current.forEach(b => {
          const hitDist = Math.hypot(b.x - e.x, b.y - e.y);
          if (hitDist < e.radius + b.radius) {
            const dmgVal = Math.round(b.damage);
            e.hp -= dmgVal;
            b.pierce--; // decrement piercing durability

            // Spawn floating damage text!
            floatingTextsRef.current.push({
              id: `float_${Date.now()}_${Math.random()}`,
              x: e.x + (Math.random() * 12 - 6),
              y: e.y - 10,
              text: `${dmgVal}`,
              color: b.color,
              alpha: 1.0,
              size: e.type === 'boss' ? 15 : e.type === 'tank' ? 13 : 11,
              vy: -1.0,
            });

            // Spawn neon sparks on impact
            for (let s = 0; s < 5; s++) {
              particlesRef.current.push({
                x: b.x,
                y: b.y,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                color: b.color,
                alpha: 0.8,
                size: 1 + Math.random() * 2,
                decay: 0.04,
              });
            }
          }
        });

        // --- ORBIT BEACON COLLISION WITH ENEMY ---
        const orbitWeapon = p.weapons.find(w => w.id === 'orbit');
        if (orbitWeapon) {
          const orbCount = 2 + orbitWeapon.level;
          for (let o = 0; o < orbCount; o++) {
            const angle = (timestamp / 800) + (o * Math.PI * 2 / orbCount);
            const orbRadius = 45 + orbitWeapon.level * 5;
            const ox = p.x + Math.cos(angle) * orbRadius;
            const oy = p.y + Math.sin(angle) * orbRadius;

            // Draw Orbiting Beacons on screen
            ctx.fillStyle = '#FF00FF'; // neon magenta
            ctx.shadowColor = '#FF00FF';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(ox, oy, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0; // reset

            // Connect a subtle vector field line to the player
            ctx.strokeStyle = 'rgba(255, 0, 255, 0.2)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(ox, oy);
            ctx.stroke();

            // Hit check
            const hitDist = Math.hypot(ox - e.x, oy - e.y);
            if (hitDist < e.radius + 6) {
              const baseOrbDmg = orbitWeapon.damage * p.damageMultiplier * (p.doubleDamageActive ? 2 : 1);
              const tickDamage = baseOrbDmg * dt / 1000;
              e.hp -= tickDamage;

              if (Math.random() < 0.08) {
                floatingTextsRef.current.push({
                  id: `float_${Date.now()}_${Math.random()}`,
                  x: e.x + (Math.random() * 10 - 5),
                  y: e.y - 12,
                  text: `${Math.ceil(baseOrbDmg)}`,
                  color: '#FF00FF',
                  alpha: 0.85,
                  size: 10,
                  vy: -0.8,
                });
              }

              if (Math.random() < 0.15) {
                particlesRef.current.push({
                  x: e.x,
                  y: e.y,
                  vx: (Math.random() - 0.5) * 3,
                  vy: (Math.random() - 0.5) * 3,
                  color: '#d946ef',
                  alpha: 0.8,
                  size: 2,
                  decay: 0.05,
                });
              }
            }
          }
        }

        // --- PLAYER COLLISION WITH ENEMY ---
        const playerDist = Math.hypot(e.x - p.x, e.y - p.y);
        if (playerDist < e.radius + p.radius) {
          // Check shield first
          const rawDamage = e.damage * (dt / 1000) * 1.5; // Tick damage
          
          if (p.maxShieldStrength > 0 && p.shieldStrength > 0) {
            p.shieldStrength = Math.max(0, p.shieldStrength - rawDamage);
            screenshakeRef.current = Math.max(screenshakeRef.current, 2);
            // Spawn shield ripple sparks
            if (Math.random() < 0.3) {
              const ringAngle = Math.random() * Math.PI * 2;
              particlesRef.current.push({
                x: p.x + Math.cos(ringAngle) * (p.radius + 12),
                y: p.y + Math.sin(ringAngle) * (p.radius + 12),
                vx: Math.cos(ringAngle) * 2,
                vy: Math.sin(ringAngle) * 2,
                color: '#2dd4bf', // teal shield sparks
                alpha: 0.8,
                size: 2,
                decay: 0.04,
              });
            }
          } else {
            p.hp = Math.max(0, p.hp - rawDamage);
            screenshakeRef.current = Math.max(screenshakeRef.current, 5);
            
            // Trigger red screen flash & hurt retro sound periodically
            if (Math.random() < 0.08) {
              synth.playHurt();
              
              // Spurt damage particles
              for (let i = 0; i < 4; i++) {
                particlesRef.current.push({
                  x: p.x,
                  y: p.y,
                  vx: (Math.random() - 0.5) * 4,
                  vy: (Math.random() - 0.5) * 4,
                  color: '#f43f5e',
                  alpha: 0.9,
                  size: 2 + Math.random() * 2,
                  decay: 0.04,
                });
              }
            }
          }

          // Game over condition check
          if (p.hp <= 0) {
            synth.playExplosion();
            
            // Mega explosion particle blast
            for (let i = 0; i < 60; i++) {
              const angle = Math.random() * Math.PI * 2;
              const spd = 1 + Math.random() * 6;
              particlesRef.current.push({
                x: p.x,
                y: p.y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                color: Math.random() < 0.5 ? '#f43f5e' : '#f59e0b',
                alpha: 1,
                size: 3 + Math.random() * 5,
                decay: 0.01 + Math.random() * 0.02,
              });
            }

            // Save High Score and Coins
            const finalScore = p.score;
            if (finalScore > highScore) {
              localStorage.setItem(HIGH_SCORE_KEY, finalScore.toString());
              setHighScore(finalScore);
            }
            
            // Persist coins collected
            const currentCoins = getCoins();
            saveCoins(currentCoins + p.coinsCollected);

            setScore(finalScore);
            setPhase('GAMEOVER');
          }
        }
      });

      // --- 6. HANDLE DEFEATED ENEMIES & SPAWN GEMS / POWERUPS ---
      enemiesRef.current.forEach(e => {
        if (e.hp <= 0) {
          p.kills++;
          p.score += e.scoreValue;

          // Sound effect of small crash
          synth.playExplosion();

          // Burst of pixels on death
          const particleCount = e.type === 'boss' ? 40 : e.type === 'tank' ? 18 : 8;
          for (let i = 0; i < particleCount; i++) {
            particlesRef.current.push({
              x: e.x,
              y: e.y,
              vx: (Math.random() - 0.5) * (e.type === 'boss' ? 8 : 5),
              vy: (Math.random() - 0.5) * (e.type === 'boss' ? 8 : 5),
              color: e.color,
              alpha: 1,
              size: 2 + Math.random() * (e.type === 'boss' ? 4.5 : 2.5),
              decay: 0.03 + Math.random() * 0.02,
            });
          }

          // Add screenshake on defeat based on size/rank
          if (e.type === 'boss') {
            screenshakeRef.current = Math.max(screenshakeRef.current, 15);
          } else if (e.type === 'tank') {
            screenshakeRef.current = Math.max(screenshakeRef.current, 6);
          } else {
            screenshakeRef.current = Math.max(screenshakeRef.current, 2);
          }

          // Spawn Experience Gem
          gemsRef.current.push({
            id: `gem_${Date.now()}_${Math.random()}`,
            x: e.x,
            y: e.y,
            value: e.xpValue,
            color: e.type === 'boss' ? '#f59e0b' : e.type === 'tank' ? '#fbbf24' : '#22d3ee', // gold for big enemies, blue for small
          });

          // Spawn Gold Coins
          let coinSpawnCount = 0;
          if (e.type === 'boss') {
            coinSpawnCount = Math.floor(Math.random() * 5) + 5; // 5 to 9 coins
          } else {
            const coinChance = e.type === 'tank' ? 0.35 : e.type === 'speeder' ? 0.16 : 0.12;
            if (Math.random() < coinChance) {
              coinSpawnCount = 1;
            }
          }

          for (let c = 0; c < coinSpawnCount; c++) {
            const offsetX = (Math.random() - 0.5) * 24;
            const offsetY = (Math.random() - 0.5) * 24;
            coinsRef.current.push({
              id: `coin_${Date.now()}_${Math.random()}`,
              x: e.x + offsetX,
              y: e.y + offsetY,
              value: 1,
              radius: 5,
            });
          }

          // Low percentage to spawn power-up box (Boss drops 80% of the time!)
          const powRoll = Math.random();
          if (powRoll < 0.055 || (e.type === 'boss' && powRoll < 0.85)) {
            // Drop rate: Health (35%), Shield (35%), Double Damage (20%), Nuke (10%)
            let type: 'health' | 'nuke' | 'shield' | 'double_damage' = 'health';
            const roll = Math.random();
            if (roll < 0.35) {
              type = 'health';
            } else if (roll < 0.70) {
              type = 'shield';
            } else if (roll < 0.90) {
              type = 'double_damage';
            } else {
              type = 'nuke';
            }

            powerupsRef.current.push({
              id: `pow_${Date.now()}_${Math.random()}`,
              x: e.x,
              y: e.y,
              type,
              color: type === 'health' ? '#10b981' : type === 'shield' ? '#00F2FF' : type === 'double_damage' ? '#FF00FF' : '#f59e0b',
              radius: 9,
            });
          }
        }
      });

      // Filter out dead enemies
      enemiesRef.current = enemiesRef.current.filter(e => e.hp > 0);

      // --- 7. EXPERIENCE GEMS & MAGNETISM LOGIC ---
      gemsRef.current.forEach(gem => {
        const dx = p.x - gem.x;
        const dy = p.y - gem.y;
        const dist = Math.hypot(dx, dy);

        // Magnet effect: slide towards player if inside magnet circle radius
        if (dist < p.magnetRadius) {
          const magnetSpeed = 4.5 + (120 / (dist + 1)); // Speeds up the closer it gets!
          gem.x += (dx / dist) * magnetSpeed;
          gem.y += (dy / dist) * magnetSpeed;
        }

        // Draw Gem as glowing diamond shape
        ctx.fillStyle = gem.color;
        ctx.shadowColor = gem.color;
        ctx.shadowBlur = 4;
        ctx.beginPath();
        ctx.moveTo(gem.x, gem.y - 5);
        ctx.lineTo(gem.x + 4, gem.y);
        ctx.lineTo(gem.x, gem.y + 5);
        ctx.lineTo(gem.x - 4, gem.y);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0; // reset

        // Collision with player -> collect gem
        if (dist < p.radius + 6) {
          p.xp += gem.value;
          p.score += gem.value * 5;
          synth.playLaser(); // tiny chime

          // Check level up condition
          if (p.xp >= p.xpToNextLevel) {
            triggerLevelUp(p);
          }
          
          // Mark as consumed by setting coordinate out of bounds
          gem.x = -9999;
        }
      });

      gemsRef.current = gemsRef.current.filter(g => g.x !== -9999);

      // --- 7.5. COIN ITEMS & MAGNETISM LOGIC ---
      coinsRef.current.forEach(coin => {
        const dx = p.x - coin.x;
        const dy = p.y - coin.y;
        const dist = Math.hypot(dx, dy);

        // Magnet effect: slide towards player if inside magnet circle radius
        if (dist < p.magnetRadius) {
          const magnetSpeed = 5.0 + (130 / (dist + 1)); // Speeds up the closer it gets!
          coin.x += (dx / dist) * magnetSpeed;
          coin.y += (dy / dist) * magnetSpeed;
        }

        // Draw Coin as glowing golden circle with an inner '$' glyph
        ctx.fillStyle = '#f59e0b'; // solid amber
        ctx.strokeStyle = '#fbbf24'; // light gold edge
        ctx.lineWidth = 1.5;
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(coin.x, coin.y, coin.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0A001F';
        ctx.font = 'bold 7px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', coin.x, coin.y);
        ctx.shadowBlur = 0; // reset

        // Collision with player -> collect coin
        if (dist < p.radius + coin.radius) {
          p.coinsCollected += coin.value;
          synth.playCoin(); // NES-style double-beep coin tone!

          // Spawn gold dust explosion
          for (let i = 0; i < 5; i++) {
            particlesRef.current.push({
              x: coin.x,
              y: coin.y,
              vx: (Math.random() - 0.5) * 3,
              vy: (Math.random() - 0.5) * 3,
              color: '#f59e0b',
              alpha: 0.9,
              size: 1.5,
              decay: 0.05,
            });
          }

          // Floating text
          floatingTextsRef.current.push({
            id: `float_coin_${Date.now()}_${Math.random()}`,
            x: coin.x,
            y: coin.y - 10,
            text: `+${coin.value} KOIN`,
            color: '#fbbf24',
            alpha: 1.0,
            size: 11,
            vy: -1.0,
          });

          // Mark as consumed
          coin.x = -9999;
        }
      });

      coinsRef.current = coinsRef.current.filter(c => c.x !== -9999);

      // --- 8. POWER-UPS LOGIC ---
      powerupsRef.current.forEach(pow => {
        const dist = Math.hypot(p.x - pow.x, p.y - pow.y);

        // Define colors based on powerup type
        let color = '#10b981'; // green for health
        let symbol = 'H';
        if (pow.type === 'nuke') {
          color = '#f59e0b'; // amber for nuke
          symbol = 'N';
        } else if (pow.type === 'shield') {
          color = '#00F2FF'; // cyan for shield
          symbol = 'S';
        } else if (pow.type === 'double_damage') {
          color = '#FF00FF'; // magenta for double damage
          symbol = '2X';
        }

        // Draw powerup container box with blinking retro outline
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.fillStyle = 'rgba(10, 0, 31, 0.9)';
        ctx.beginPath();
        ctx.rect(pow.x - pow.radius, pow.y - pow.radius, pow.radius * 2, pow.radius * 2);
        ctx.fill();
        ctx.stroke();

        // Draw inner glyph
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px "JetBrains Mono", Courier, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(symbol, pow.x, pow.y);

        // Hit logic
        if (dist < p.radius + pow.radius) {
          if (pow.type === 'health') {
            synth.playHeal();
            p.hp = Math.min(p.maxHp, p.hp + 35);
            floatingTextsRef.current.push({
              id: `float_${Date.now()}_${Math.random()}`,
              x: p.x,
              y: p.y - 15,
              text: '+35 INTEGRITAS',
              color: '#10b981',
              alpha: 1.0,
              size: 13,
              vy: -1.0,
            });
            // green sparks
            for (let i = 0; i < 15; i++) {
              particlesRef.current.push({
                x: p.x,
                y: p.y,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                color: '#10b981',
                alpha: 0.9,
                size: 2,
                decay: 0.03,
              });
            }
          } else if (pow.type === 'nuke') {
            synth.playNuke();
            enemiesRef.current.forEach(e => {
              // Deal massive damage so they get defeated properly and count for score
              e.hp = 0;
            });
            floatingTextsRef.current.push({
              id: `float_${Date.now()}_${Math.random()}`,
              x: p.x,
              y: p.y - 15,
              text: 'NUKE BLAST!',
              color: '#f59e0b',
              alpha: 1.0,
              size: 14,
              vy: -1.0,
            });
            // screenshake
            screenshakeRef.current = 25;
            // Spawn gold dust explosion all over screen
            for (let i = 0; i < 80; i++) {
              particlesRef.current.push({
                x: cameraX + Math.random() * w,
                y: cameraY + Math.random() * h,
                vx: (Math.random() - 0.5) * 2,
                vy: (Math.random() - 0.5) * 2,
                color: '#f59e0b',
                alpha: 0.9,
                size: 2.5,
                decay: 0.02,
              });
            }
          } else if (pow.type === 'shield') {
            synth.playHeal();
            if (p.maxShieldStrength === 0) {
              // Unlock shield if not unlocked!
              p.maxShieldStrength = 40;
              p.shieldActive = true;
            }
            p.shieldStrength = p.maxShieldStrength;
            floatingTextsRef.current.push({
              id: `float_${Date.now()}_${Math.random()}`,
              x: p.x,
              y: p.y - 15,
              text: 'PERISAI MAKSIMAL',
              color: '#00F2FF',
              alpha: 1.0,
              size: 13,
              vy: -1.0,
            });
            // cyan sparks
            for (let i = 0; i < 15; i++) {
              particlesRef.current.push({
                x: p.x,
                y: p.y,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                color: '#00F2FF',
                alpha: 0.9,
                size: 2,
                decay: 0.03,
              });
            }
          } else if (pow.type === 'double_damage') {
            synth.playPowerUp();
            p.doubleDamageActive = true;
            p.doubleDamageTimeLeft = 10; // 10 seconds of pure chaos
            floatingTextsRef.current.push({
              id: `float_${Date.now()}_${Math.random()}`,
              x: p.x,
              y: p.y - 15,
              text: 'DOUBLE DAMAGE 10s!',
              color: '#FF00FF',
              alpha: 1.0,
              size: 14,
              vy: -1.2,
            });
            // magenta sparks
            for (let i = 0; i < 20; i++) {
              particlesRef.current.push({
                x: p.x,
                y: p.y,
                vx: (Math.random() - 0.5) * 5,
                vy: (Math.random() - 0.5) * 5,
                color: '#FF00FF',
                alpha: 0.9,
                size: 2,
                decay: 0.03,
              });
            }
          }
          // consume
          pow.x = -9999;
        }
      });

      powerupsRef.current = powerupsRef.current.filter(p => p.x !== -9999);

      // --- 9. RENDER PARTICLES AND DEBRIS ---
      particlesRef.current.forEach(part => {
        part.x += part.vx;
        part.y += part.vy;
        part.alpha -= part.decay;

        ctx.fillStyle = part.color;
        ctx.globalAlpha = Math.max(0, part.alpha);
        ctx.beginPath();
        ctx.arc(part.x, part.y, part.size, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.globalAlpha = 1.0; // reset transparency
      particlesRef.current = particlesRef.current.filter(p => p.alpha > 0);

      // --- 10. RENDER THE PLAYER SPACECRAFT ---
      // Rotate ship triangle facing movement direction
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(playerDirectionAngle.current);

      // Get color configurations from current selected character
      const activeChar = getSelectedCharacter();
      ctx.fillStyle = activeChar.colorBody;
      ctx.strokeStyle = activeChar.colorStroke;
      ctx.lineWidth = 2;

      ctx.beginPath();
      // nose tip
      ctx.moveTo(p.radius * 1.5, 0);
      // rear wing left
      ctx.lineTo(-p.radius, -p.radius * 0.9);
      // inner center tail
      ctx.lineTo(-p.radius * 0.5, 0);
      // rear wing right
      ctx.lineTo(-p.radius, p.radius * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cockpit dome window
      ctx.fillStyle = activeChar.colorCockpit;
      ctx.beginPath();
      ctx.ellipse(p.radius * 0.2, 0, p.radius * 0.4, p.radius * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Draw Active Plasma Shield Bubble if unlocked
      if (p.maxShieldStrength > 0 && p.shieldStrength > 0) {
        ctx.strokeStyle = `rgba(0, 242, 255, ${0.4 + (p.shieldStrength / p.maxShieldStrength) * 0.4})`;
        ctx.lineWidth = 2;
        ctx.shadowColor = '#00F2FF';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0; // reset
      }

      // --- 11. UPDATE & RENDER FLOATING DAMAGE TEXTS ---
      floatingTextsRef.current.forEach(ft => {
        ft.y += ft.vy;
        ft.alpha -= 0.022; // smooth fade

        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.fillStyle = ft.color;
        ctx.shadowColor = ft.color;
        ctx.shadowBlur = 4;
        ctx.font = `bold ${ft.size}px "Space Grotesk", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      });
      floatingTextsRef.current = floatingTextsRef.current.filter(ft => ft.alpha > 0);

      // --- 12. DOUBLE DAMAGE STATUS TIMER ---
      if (p.doubleDamageActive) {
        p.doubleDamageTimeLeft -= dt / 1000;
        if (p.doubleDamageTimeLeft <= 0) {
          p.doubleDamageActive = false;
          p.doubleDamageTimeLeft = 0;
          floatingTextsRef.current.push({
            id: `float_${Date.now()}_${Math.random()}`,
            x: p.x,
            y: p.y - 20,
            text: 'DOUBLE DAMAGE SELESAI',
            color: '#ef4444',
            alpha: 1.0,
            size: 11,
            vy: -1.0,
          });
        }
      }

      // Restore from screenshake
      ctx.restore();

      // Sync data to HUD state reactively
      setHudPlayer({ ...p });

      // Request next frame
      requestRef.current = requestAnimationFrame(gameLoop);
    };

    requestRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [phase]);

  // Synchronize muted status of synth across states
  const handleMuteToggle = () => {
    synth.toggleMute();
    setIsMuted(!synth.isEnabled());
  };

  return (
    <div className="relative w-screen h-screen bg-[#0A001F] overflow-hidden select-none font-sans flex flex-col justify-center items-center">
      {/* 1. Main Interactive Menu Screen */}
      {phase === 'MENU' && (
        <MainMenu 
          onStartGame={startGame} 
          highScore={highScore} 
        />
      )}

      {/* 2. Interactive Game Canvas Stage */}
      <div 
        ref={containerRef} 
        className="absolute inset-0 w-full h-full"
        style={{ display: phase === 'MENU' ? 'none' : 'block' }}
      >
        <canvas 
          ref={canvasRef} 
          className="absolute inset-0 w-full h-full block"
        />

        {/* 3. Overlay Game HUD UI */}
        {(phase === 'PLAYING' || phase === 'PAUSED') && (
          <GameUI
            player={hudPlayer}
            survivalTimeSec={survivalTime}
            onPauseToggle={() => {
              synth.playHeal();
              setPhase(phase === 'PLAYING' ? 'PAUSED' : 'PLAYING');
              if (phase === 'PAUSED') lastTimeRef.current = performance.now(); // reset delta frame
            }}
            isPaused={phase === 'PAUSED'}
            score={hudPlayer.score}
            onMuteToggle={handleMuteToggle}
            isMuted={isMuted}
          />
        )}

        {/* Touch Joystick & Action Button overlay for Mobile & Touchscreen devices */}
        {phase === 'PLAYING' && (
          <TouchControls
            onMove={(tdx, tdy) => {
              touchInputRef.current = { dx: tdx, dy: tdy };
            }}
            onTriggerPulse={triggerPulse}
            pulseCooldownRatio={Math.min(1, (performance.now() - hudPlayer.lastPulseFired) / hudPlayer.pulseCooldown)}
            canTriggerPulse={performance.now() - hudPlayer.lastPulseFired >= hudPlayer.pulseCooldown}
          />
        )}

        {/* 4. In-Game Pause overlay menu */}
        <AnimatePresence>
          {phase === 'PAUSED' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center gap-6"
            >
              <div className="bg-[#14082D]/95 border-2 border-[#FF00FF] rounded-2xl p-8 max-w-sm w-full text-center shadow-[0_0_25px_#FF00FF66]">
                <h3 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#FF00FF] to-[#00F2FF] tracking-tight mb-2 uppercase">GAME DI-PAUSE</h3>
                <p className="text-xs text-slate-300 font-mono mb-6 tracking-wide uppercase">INTEGRITAS KAPAL DAN SIMULASI STABIL</p>
                <div className="flex flex-col gap-4">
                  <button
                    onClick={() => {
                      synth.playHeal();
                      setPhase('PLAYING');
                      lastTimeRef.current = performance.now();
                    }}
                    className="w-full py-3.5 bg-[#FF00FF] hover:bg-white text-black font-black text-sm rounded-full border-2 border-white shadow-[0_0_15px_#FF00FF] hover:shadow-[0_0_20px_#00F2FF] transition-all cursor-pointer uppercase tracking-widest"
                  >
                    LANJUTKAN SIMULASI
                  </button>
                  <button
                    onClick={() => {
                      synth.playPowerUp();
                      setPhase('MENU');
                    }}
                    className="w-full py-3.5 bg-[#1A0B3D] hover:bg-[#FF00FF]/15 text-white font-bold text-xs rounded-full border-2 border-[#7000FF] transition-colors cursor-pointer uppercase tracking-widest"
                  >
                    KEMBALI KE MENU UTAMA
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 5. Upgrade Selection Screen when leveling up */}
        <AnimatePresence>
          {phase === 'UPGRADE' && (
            <UpgradeScreen
              options={upgradeOptions}
              onSelectUpgrade={handleSelectUpgrade}
              level={hudPlayer.level}
            />
          )}
        </AnimatePresence>

        {/* 6. Game Over Score Summary Screen */}
        <AnimatePresence>
          {phase === 'GAMEOVER' && (
            <GameOver
              score={hudPlayer.score}
              highScore={highScore}
              level={hudPlayer.level}
              kills={hudPlayer.kills}
              survivalTimeSec={survivalTime}
              coinsCollected={hudPlayer.coinsCollected}
              onRestart={startGame}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
