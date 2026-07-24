import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Play, Volume2, VolumeX, Shield, Swords, Sparkles, HelpCircle, Coins, Zap } from 'lucide-react';
import { synth } from '../audio';
import { CHARACTERS, getCoins, getUnlockedCharacters, getSelectedCharacterId, setSelectedCharacterId, unlockCharacter, saveCoins } from '../characters';
import { GameCharacter } from '../types';

interface MainMenuProps {
  onStartGame: () => void;
  highScore: number;
}

export const MainMenu: React.FC<MainMenuProps> = ({ onStartGame, highScore }) => {
  const [muted, setMuted] = useState(!synth.isEnabled());
  const [volume, setVolume] = useState(synth.getVolume());
  const [coins, setCoins] = useState(getCoins());
  const [unlocked, setUnlocked] = useState(getUnlockedCharacters());
  const [selectedId, setSelectedId] = useState(getSelectedCharacterId());

  const handleToggleMute = () => {
    synth.toggleMute();
    setMuted(!synth.isEnabled());
    synth.playHeal(); // Play a tiny confirmation tone
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    synth.setVolume(val);
    setVolume(val);
    if (muted && val > 0) {
      synth.toggleMute();
      setMuted(false);
    }
  };

  const handleBuyCharacter = (char: GameCharacter) => {
    if (coins >= char.cost) {
      const newCoins = coins - char.cost;
      saveCoins(newCoins);
      unlockCharacter(char.id);
      setSelectedCharacterId(char.id);
      
      // Update state
      setCoins(newCoins);
      setUnlocked(getUnlockedCharacters());
      setSelectedId(char.id);
      
      synth.playPowerUp();
    } else {
      // Rejection beep
      synth.playHurt();
    }
  };

  const handleSelectCharacter = (id: string) => {
    setSelectedCharacterId(id);
    setSelectedId(id);
    synth.playHeal();
  };

  return (
    <div className="relative w-full min-h-full flex flex-col items-center justify-start bg-[#0A001F] text-white p-4 md:p-8 overflow-y-auto select-none">
      {/* Background glowing decorations */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#00F2FF]/5 rounded-full blur-3xl animate-pulse pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#FF00FF]/5 rounded-full blur-3xl animate-pulse pointer-events-none" />

      {/* Retro Grid Background */}
      <div 
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(to right, #7000FF 1px, transparent 1px),
            linear-gradient(to bottom, #7000FF 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative z-10 max-w-5xl w-full flex flex-col items-center">
        {/* Top Header Row */}
        <div className="w-full flex flex-col md:flex-row items-center justify-between gap-4 mb-6 border-b border-[#7000FF]/25 pb-4">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2.5"
          >
            <Sparkles className="w-5 h-5 text-[#00F2FF]" />
            <span className="font-mono text-xs font-black tracking-widest text-[#00F2FF] uppercase bg-[#00F2FF]/10 border border-[#00F2FF]/30 px-3 py-1 rounded-full">
              VERSION 1.1.0 • SPACE GARAGE
            </span>
          </motion.div>

          {/* Wallet Balance */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3 bg-[#f59e0b]/15 border border-[#f59e0b]/50 px-4 py-2 rounded-2xl shadow-[0_0_15px_rgba(245,158,11,0.15)] animate-pulse"
          >
            <Coins className="w-5 h-5 text-[#f59e0b] filter drop-shadow-[0_0_4px_#f59e0b]" />
            <div className="flex flex-col text-left font-mono">
              <span className="text-[9px] text-white/50 leading-none font-bold">SALDO DOMPET</span>
              <span className="text-base font-black text-[#f59e0b] leading-none mt-1">{coins} KOIN</span>
            </div>
          </motion.div>
        </div>

        {/* Title */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-6"
        >
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-[#FF00FF] via-[#00F2FF] to-[#CCFF00] drop-shadow-[0_0_15px_rgba(255,0,255,0.3)]">
            SPACE SURVIVORS
          </h1>
          <p className="mt-1.5 text-[#00F2FF] font-mono text-[10px] md:text-xs tracking-widest font-bold uppercase">
            Hancurkan virus komputer kosmis dengan armada tempur legendarismu
          </p>
        </motion.div>

        {/* Play & High Score Row */}
        <div className="w-full max-w-md flex flex-col items-center gap-4 mb-10">
          {highScore > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="px-5 py-1.5 bg-[#1A0B3D]/80 border-2 border-[#CCFF00] rounded-full font-mono text-xs text-white shadow-[0_0_10px_rgba(204,255,0,0.15)]"
            >
              SKOR TERTINGGI: <span className="text-[#CCFF00] font-black">{highScore.toLocaleString()} PTS</span>
            </motion.div>
          )}

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              synth.playPowerUp();
              onStartGame();
            }}
            id="start-game-button"
            className="group relative w-72 py-4 px-8 bg-[#FF00FF] hover:bg-white text-black font-black text-lg rounded-full border-2 border-white shadow-[0_0_25px_rgba(255,0,255,0.4)] hover:shadow-[0_0_35px_rgba(0,242,255,0.5)] transition-all duration-200 cursor-pointer overflow-hidden uppercase tracking-widest"
          >
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
            <div className="flex items-center justify-center gap-2.5">
              <Play className="w-5 h-5 fill-black" />
              MULAI BERMAIN
            </div>
          </motion.button>
        </div>

        {/* Section Title */}
        <div className="w-full text-left font-mono mb-4 flex items-center gap-2 border-b border-[#7000FF]/30 pb-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#00F2FF] animate-ping" />
          <h2 className="text-sm font-black tracking-widest text-[#00F2FF] uppercase">GARASI & TOKO SPACECRAFT</h2>
        </div>

        {/* Characters Bento Grid */}
        <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {CHARACTERS.map((char) => {
            const isUnlocked = unlocked.includes(char.id);
            const isSelected = selectedId === char.id;
            const canAfford = coins >= char.cost;

            return (
              <motion.div
                key={char.id}
                whileHover={{ y: -4 }}
                className={`relative bg-[#14082D]/95 rounded-2xl p-5 border-2 flex flex-col justify-between shadow-xl transition-all duration-300 ${
                  isSelected 
                    ? 'border-[#00F2FF] bg-[#00F2FF]/5 shadow-[0_0_20px_rgba(0,242,255,0.2)]' 
                    : isUnlocked 
                      ? 'border-[#7000FF]/40 hover:border-[#7000FF]/90' 
                      : 'border-white/10 hover:border-white/20'
                }`}
              >
                {/* Active Indicator tag */}
                {isSelected && (
                  <span className="absolute top-3 right-3 text-[8px] bg-[#00F2FF] text-black font-black px-2 py-0.5 rounded tracking-widest uppercase">
                    AKTIF
                  </span>
                )}

                {/* Top Section: Icon & Name */}
                <div className="flex flex-col items-center text-center mt-2">
                  {/* Spacecraft Preview (Custom SVG representation of ship path) */}
                  <div className="w-14 h-14 bg-black/40 rounded-full flex items-center justify-center border border-white/5 mb-3.5 shadow-inner">
                    <svg 
                      width="44" 
                      height="44" 
                      viewBox="-15 -15 30 30" 
                      className="drop-shadow-[0_0_6px_var(--shadow-color)] transition-transform duration-500 hover:rotate-12"
                      style={{ '--shadow-color': char.colorBody } as React.CSSProperties}
                    >
                      <polygon
                        points="16,0 -12,-9 -5,0 -12,9"
                        fill={char.colorBody}
                        stroke={char.colorStroke}
                        strokeWidth="2.5"
                      />
                      <ellipse cx="2" cy="0" rx="4.5" ry="2.2" fill={char.colorCockpit} />
                    </svg>
                  </div>

                  <h3 className="text-sm font-black tracking-wider uppercase">{char.name}</h3>
                  <span className="text-[10px] text-slate-400 font-bold mt-0.5 leading-none bg-[#7000FF]/15 px-2 py-0.5 rounded-md border border-[#7000FF]/20">
                    {char.specialTrait}
                  </span>
                  
                  <p className="text-[10px] text-slate-300 leading-relaxed font-sans mt-3 px-1 h-12 flex items-center justify-center">
                    {char.description}
                  </p>
                </div>

                {/* Middle Section: Attributes / Stats */}
                <div className="mt-4 pt-4 border-t border-white/5 flex flex-col gap-2 font-mono text-[9px] text-slate-300">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-white/50">
                      <Shield className="w-3 h-3 text-red-400" /> INTEGRITAS
                    </span>
                    <span className="font-bold text-white">{char.maxHp} HP</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-white/50">
                      <Zap className="w-3 h-3 text-[#CCFF00]" /> KECEPATAN
                    </span>
                    <span className="font-bold text-white">{(char.speed * 10).toFixed(0)} KT</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-white/50">
                      <Swords className="w-3 h-3 text-[#FF00FF]" /> SENJATA AWAL
                    </span>
                    <span className="font-bold text-[#00F2FF] uppercase">
                      {char.starterWeapon === 'orbit' ? 'Beacon' : char.starterWeapon === 'rockets' ? 'Rockets' : 'Blaster'}
                    </span>
                  </div>
                </div>

                {/* Bottom Action Button */}
                <div className="mt-5">
                  {isSelected ? (
                    <button
                      className="w-full py-2 bg-[#00F2FF]/10 text-[#00F2FF] border border-[#00F2FF] rounded-xl font-black text-[10px] tracking-widest uppercase cursor-not-allowed"
                      disabled
                    >
                      DILENGKAPI
                    </button>
                  ) : isUnlocked ? (
                    <button
                      onClick={() => handleSelectCharacter(char.id)}
                      className="w-full py-2 bg-transparent hover:bg-[#7000FF]/20 border border-[#7000FF] rounded-xl text-white font-black text-[10px] tracking-widest uppercase cursor-pointer transition-all duration-150"
                    >
                      PILIH ARMED
                    </button>
                  ) : (
                    <button
                      onClick={() => handleBuyCharacter(char)}
                      disabled={!canAfford}
                      className={`w-full py-2 border rounded-xl flex items-center justify-center gap-1 font-black text-[10px] tracking-widest uppercase transition-all duration-150 ${
                        canAfford 
                          ? 'bg-[#f59e0b] hover:bg-white text-black border-white shadow-[0_0_10px_rgba(245,158,11,0.2)] cursor-pointer' 
                          : 'bg-slate-900 text-white/30 border-white/5 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3 h-3" />
                      BELI ({char.cost})
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Controls & Tips Footer */}
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Guide Card */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="col-span-1 md:col-span-2 bg-[#14082D]/90 border border-[#7000FF]/30 rounded-2xl p-5 text-left text-slate-300 font-mono text-xs shadow-md"
          >
            <div className="flex items-center gap-1.5 text-[#00F2FF] font-bold mb-3 tracking-wider">
              <HelpCircle className="w-4 h-4" />
              PANDUAN KONTROL & STRATEGI
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-white/60 font-bold uppercase tracking-wider block mb-1">MANUVER KAPAL:</span>
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 bg-[#1F0E4D] border border-[#FF00FF]/40 rounded text-white font-sans font-bold">W</span>
                  <span className="px-2 py-0.5 bg-[#1F0E4D] border border-[#FF00FF]/40 rounded text-white font-sans font-bold">A</span>
                  <span className="px-2 py-0.5 bg-[#1F0E4D] border border-[#FF00FF]/40 rounded text-white font-sans font-bold">S</span>
                  <span className="px-2 py-0.5 bg-[#1F0E4D] border border-[#FF00FF]/40 rounded text-white font-sans font-bold">D</span>
                  <span className="text-slate-500 text-[10px]">/</span>
                  <span className="px-1.5 py-0.5 bg-[#1F0E4D] border border-[#FF00FF]/40 rounded text-white font-sans font-bold">←↑↓→</span>
                </div>
              </div>
              <div>
                <span className="text-white/60 font-bold uppercase tracking-wider block mb-1">KEMAMPUAN AKTIF:</span>
                <div className="flex items-center gap-1.5">
                  <span className="px-3 py-0.5 bg-[#1F0E4D] border border-[#00F2FF]/40 rounded text-[#00F2FF] font-bold">SPASI</span>
                  <span className="text-slate-400 text-[10px]">PULSE SHOCKWAVE (BLAST)</span>
                </div>
              </div>
            </div>
            <div className="mt-4 border-t border-[#7000FF]/25 pt-3 text-[10px] text-slate-400 leading-relaxed font-sans">
              <span className="text-[#CCFF00] font-black tracking-wider uppercase font-mono mr-1.5">CARA MENDAPATKAN KOIN:</span>
              Kalahkan virus di dalam arena! Boss dijamin menjatuhkan bertumpuk koin emas berharga saat hancur.
            </div>
          </motion.div>

          {/* Audio Controls Card */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-[#14082D]/90 border border-[#7000FF]/30 rounded-2xl p-5 flex flex-col justify-between text-left text-slate-300 font-mono text-xs shadow-md"
          >
            <div className="text-white/60 font-bold uppercase tracking-wider mb-2">SUARA & MUSIK</div>
            <div className="flex items-center gap-3 bg-[#1A0B3D]/80 px-4 py-2.5 rounded-full border border-[#7000FF]/50 shadow-md">
              <button
                onClick={handleToggleMute}
                className="p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                id="toggle-mute-button"
                title={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? <VolumeX className="w-4 h-4 text-[#FF00FF]" /> : <Volume2 className="w-4 h-4 text-[#00F2FF]" />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={handleVolumeChange}
                className="w-full accent-[#00F2FF] bg-[#1F0E4D] h-1 rounded-lg appearance-none cursor-pointer"
                id="volume-slider"
              />
              <span className="text-[10px] text-white/70 w-6 text-right font-bold">
                {Math.round(volume * 100)}%
              </span>
            </div>
            <div className="text-[9px] text-slate-500 text-center mt-3 leading-none">
              SPEAKER: RETRO OSCILLATOR CHIP v1
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};
