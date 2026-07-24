import React from 'react';
import { 
  Heart, Shield, Swords, Flame, Skull, Clock, Trophy, Pause, Play, Volume2, VolumeX, Grid
} from 'lucide-react';
import { Player } from '../types';
import { synth } from '../audio';

interface GameUIProps {
  player: Player;
  survivalTimeSec: number;
  onPauseToggle: () => void;
  isPaused: boolean;
  score: number;
  onMuteToggle: () => void;
  isMuted: boolean;
}

export const GameUI: React.FC<GameUIProps> = ({
  player,
  survivalTimeSec,
  onPauseToggle,
  isPaused,
  score,
  onMuteToggle,
  isMuted,
}) => {
  const hpPercent = Math.max(0, (player.hp / player.maxHp) * 100);
  const xpPercent = Math.min(100, (player.xp / player.xpToNextLevel) * 100);
  
  const shieldPercent = player.maxShieldStrength > 0 
    ? (player.shieldStrength / player.maxShieldStrength) * 100 
    : 0;

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = Math.floor(totalSeconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getPilotRank = (level: number) => {
    if (level >= 8) return "NOVA COMMANDER";
    if (level >= 4) return "GALAXY GUARDIAN";
    return "ROOKIE PILOT";
  };

  const now = performance.now();
  const pulseElapsed = now - player.lastPulseFired;
  const pulseTimeRemaining = Math.max(0, player.pulseCooldown - pulseElapsed);
  const pulsePercent = Math.min(100, (pulseElapsed / player.pulseCooldown) * 100);
  const isPulseReady = pulseTimeRemaining <= 0;

  const doubleDamageTimeSec = Math.max(0, player.doubleDamageTimeLeft);
  const hasDoubleDamage = player.doubleDamageActive && doubleDamageTimeSec > 0;

  return (
    <div className="absolute inset-0 pointer-events-none z-40 select-none flex flex-col justify-between p-6 font-mono text-white">
      
      {/* TOP HEADER: Vibrant Top Bar from mockup */}
      <div className="w-full flex flex-col gap-4">
        
        {/* Top bar with Pilot Rank, Level, Timer, Score, and Pause */}
        <div className="w-full flex flex-wrap items-center justify-between gap-4 pointer-events-auto">
          
          {/* Pilot Rank & Stage */}
          <div className="flex gap-6 items-center bg-[#1A0B3D]/95 border-b-4 border-[#FF00FF] px-5 py-2.5 rounded-xl shadow-[0_4px_20px_rgba(255,0,255,0.15)]">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-widest text-[#00F2FF] font-bold">Pilot Rank</span>
              <span className="text-sm font-black text-white">{getPilotRank(player.level)}</span>
            </div>
            <div className="h-8 w-px bg-white/20"></div>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-widest text-[#00F2FF] font-bold">Current Level</span>
              <span className="text-sm font-black text-white italic">STAGE {player.level.toString().padStart(2, '0')}: NEBULA RIM</span>
            </div>
          </div>

          {/* XP Progress Bar Container (Sleek integration) */}
          <div className="flex-1 max-w-xs bg-[#14082D]/90 border border-white/10 rounded-xl px-4 py-2 flex items-center gap-3">
            <div className="flex flex-col">
              <span className="text-[8px] text-[#00F2FF] font-bold leading-none">XP</span>
              <span className="text-xs font-black text-white mt-0.5">LV.{player.level}</span>
            </div>
            <div className="flex-1 flex flex-col gap-1">
              <div className="w-full bg-black h-2 rounded-full overflow-hidden border border-white/10">
                <div 
                  className="bg-gradient-to-r from-[#7000FF] to-[#00F2FF] h-full transition-all duration-300 shadow-[0_0_8px_#00F2FF]"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-[8px] text-white/40 leading-none font-bold">
                <span>XP PROGRESS</span>
                <span>{player.xp}/{player.xpToNextLevel}</span>
              </div>
            </div>
          </div>

          {/* Score & Timer Area */}
          <div className="flex items-center gap-3">
            {/* Time */}
            <div className="bg-[#14082D]/95 px-4 py-2 border border-white/10 rounded-full flex items-center gap-1.5 shadow-md">
              <Clock className="w-3.5 h-3.5 text-[#00F2FF] animate-pulse" />
              <span className="text-xs font-bold tracking-wider text-slate-200">{formatTime(survivalTimeSec)}</span>
            </div>

            {/* Score */}
            <div className="bg-black/40 rounded-full px-5 py-2 border-2 border-[#CCFF00] flex items-center gap-2.5 shadow-[0_0_10px_rgba(204,255,0,0.15)]">
              <div className="w-2.5 h-2.5 rounded-full bg-[#CCFF00] shadow-[0_0_8px_#CCFF00]" />
              <span className="text-sm font-bold tracking-tighter text-white">{score.toLocaleString()} PTS</span>
            </div>

            {/* Mute */}
            <button
              onClick={onMuteToggle}
              id="hud-mute-button"
              className="p-2 bg-[#1A0B3D]/95 border border-[#7000FF]/40 rounded-full text-slate-300 hover:text-white transition-all cursor-pointer shadow-md"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-[#FF00FF]" /> : <Volume2 className="w-4 h-4 text-[#00F2FF]" />}
            </button>

            {/* Pause */}
            <button
              onClick={onPauseToggle}
              id="hud-pause-button"
              className="bg-[#FF00FF] hover:bg-white text-black px-6 py-2 rounded-full font-black text-xs uppercase tracking-wider cursor-pointer shadow-[0_0_15px_rgba(255,0,255,0.4)] hover:shadow-[0_0_20px_white] transition-all duration-200"
            >
              PAUSE
            </button>
          </div>

        </div>

        {/* HP & Shield Status Bars: Redesigned matching left sidebar stats */}
        <div className="max-w-sm w-full bg-[#14082D]/95 border border-white/10 rounded-2xl p-4 shadow-xl flex flex-col gap-3">
          
          {/* Hull Integrity (HP) */}
          <div className="flex flex-col">
            <div className="flex justify-between items-center text-[10px] uppercase font-bold text-white/50 mb-1.5 leading-none">
              <span className="text-white flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 fill-[#FF00FF] text-[#FF00FF] animate-pulse" /> Ship Hull Integrity
              </span>
              <span className="text-white font-black">{Math.ceil(hpPercent)}%</span>
            </div>
            <div className="h-4 w-full bg-black rounded-full overflow-hidden border border-white/20">
              <div 
                className="h-full bg-gradient-to-r from-[#FF00FF] to-[#00F2FF] transition-all duration-150 shadow-[0_0_10px_#FF00FF]"
                style={{ width: `${hpPercent}%` }}
              />
            </div>
          </div>

          {/* Plasma Shield */}
          {player.maxShieldStrength > 0 && (
            <div className="flex flex-col">
              <div className="flex justify-between items-center text-[10px] uppercase font-bold text-white/50 mb-1.5 leading-none">
                <span className="text-teal-400 flex items-center gap-1">
                  <Shield className="w-3 h-3 text-teal-400" /> Plasma Shield Core
                </span>
                <span className="text-teal-400 font-black">{Math.ceil(shieldPercent)}%</span>
              </div>
              <div className="h-3 w-full bg-black rounded-full overflow-hidden border border-white/20">
                <div 
                  className="h-full bg-gradient-to-r from-[#00F2FF] to-teal-500 transition-all duration-150 shadow-[0_0_8px_#00F2FF]"
                  style={{ width: `${shieldPercent}%` }}
                />
              </div>
            </div>
          )}

        </div>

      </div>

      {/* BOTTOM FOOTER: Modular Weapons equipped & Diagnostic Footer */}
      <div className="w-full flex flex-col gap-4">
        
        <div className="w-full flex items-end justify-between">
          {/* Weapon Modules equipped */}
          <div className="flex flex-col gap-1.5 bg-[#14082D]/95 border border-white/10 rounded-2xl p-4 shadow-xl max-w-sm">
            <span className="text-[9px] text-[#00F2FF] font-bold leading-none uppercase tracking-widest flex items-center gap-1.5">
              <Grid className="w-3 h-3 text-[#00F2FF]" /> INSTALASI MODUL SENJATA
            </span>
            <div className="flex flex-wrap gap-2 mt-2">
              {player.weapons.map((w) => (
                <div 
                  key={w.id} 
                  className="flex items-center gap-1.5 px-3 py-1 bg-[#1A0B3D] border border-white/10 rounded-xl text-[11px] font-bold"
                >
                  <div className="w-2 h-2 rounded-full bg-[#CCFF00] shadow-[0_0_6px_#CCFF00] animate-pulse" />
                  <span className="text-white">{w.name}</span>
                  <span className="text-[#00F2FF] font-black text-[9px] bg-[#00F2FF]/10 px-1.5 py-0.5 rounded ml-1">LV.{w.level}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Active Ability (Pulse Shockwave) */}
          <div className="flex flex-col gap-1.5 bg-[#14082D]/95 border border-white/10 rounded-2xl p-4 shadow-xl min-w-[210px] pointer-events-auto">
            <span className="text-[9px] text-[#FF00FF] font-bold leading-none uppercase tracking-widest flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[#FF00FF] animate-pulse" /> SENJATA AKTIF [SPASI]
            </span>
            <div className="mt-2 flex flex-col gap-1.5">
              {isPulseReady ? (
                <div className="flex items-center justify-between gap-2 bg-[#FF00FF]/15 border border-[#FF00FF]/80 px-3 py-1.5 rounded-xl animate-bounce shadow-[0_0_12px_rgba(255,0,255,0.4)]">
                  <span className="text-[10px] font-black text-[#FF00FF] tracking-wider animate-pulse">SIAP BLUST!</span>
                  <span className="text-[8px] bg-[#FF00FF] text-black px-1.5 py-0.5 rounded font-black">SPASI</span>
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  <div className="w-full bg-black h-2 rounded-full overflow-hidden border border-white/10">
                    <div 
                      className="bg-[#7000FF] h-full transition-all duration-100 shadow-[0_0_6px_#7000FF]"
                      style={{ width: `${pulsePercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[8px] text-white/50 leading-none font-bold mt-1">
                    <span>MENGISI DAYA</span>
                    <span>{(pulseTimeRemaining / 1000).toFixed(1)}s</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Status Indicators (Right Side) */}
          <div className="flex flex-col gap-2 items-end">
            {/* Double Damage Indicator */}
            {hasDoubleDamage && (
              <div className="flex items-center gap-2 bg-red-950/90 border border-red-500 rounded-xl px-3.5 py-1.5 shadow-[0_0_12px_rgba(239,68,68,0.5)] animate-pulse pointer-events-auto">
                <Flame className="w-3.5 h-3.5 text-red-400 fill-red-400 animate-bounce" />
                <span className="text-[9px] font-black text-red-400 tracking-wider">DOUBLE DAMAGE: {doubleDamageTimeSec.toFixed(1)}s</span>
              </div>
            )}

            {/* Kill Count */}
            <div className="flex items-center gap-3 bg-[#14082D]/95 border border-white/10 rounded-2xl p-4 shadow-xl">
              <Skull className="w-5 h-5 text-[#FF00FF] filter drop-shadow-[0_0_4px_#FF00FF]" />
              <div className="flex flex-col">
                <span className="text-[9px] text-white/50 font-bold leading-none uppercase tracking-wider">VIRUS DIHAPUS</span>
                <span className="text-base font-black text-[#FF00FF] leading-none mt-1">{player.kills}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Info Diagnostics Footer from the design specs */}
        <div className="w-full bg-black/80 h-10 px-4 rounded-xl border border-white/10 flex items-center justify-between text-[8px] md:text-[9px] font-mono tracking-widest text-white/40 uppercase pointer-events-auto">
          <div>CONNECTION: STABLE [LATENCY 14MS]</div>
          <div className="hidden md:block">VERSION 1.0.0-ARCADE | © 2026 SPACE SURVIVORS</div>
          <div className="flex items-center gap-4">
            <span className="text-[#CCFF00] font-bold">FPS: 144</span>
            <span className="text-[#FF00FF] font-bold">GPU TEMP: 58°C</span>
          </div>
        </div>

      </div>

    </div>
  );
};
