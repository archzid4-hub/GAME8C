import React from 'react';
import { motion } from 'motion/react';
import { RefreshCw, Trophy, Skull, Zap, Calendar, Clock, RotateCcw, Coins } from 'lucide-react';
import { synth } from '../audio';
import { getCoins } from '../characters';

interface GameOverProps {
  score: number;
  highScore: number;
  level: number;
  kills: number;
  survivalTimeSec: number;
  coinsCollected: number;
  onRestart: () => void;
}

export const GameOver: React.FC<GameOverProps> = ({
  score,
  highScore,
  level,
  kills,
  survivalTimeSec,
  coinsCollected,
  onRestart,
}) => {
  const isNewHighScore = score >= highScore && score > 0;

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = Math.floor(totalSeconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-md p-6 select-none">
      <div className="max-w-md w-full bg-[#14082D]/95 border-2 border-[#FF00FF] rounded-2xl p-8 shadow-[0_0_30px_rgba(255,0,255,0.3)] relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-[#00F2FF]/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-[#FF00FF]/20 rounded-full blur-3xl animate-pulse" />

        {/* Title */}
        <div className="text-center mb-6">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 100 }}
            className="inline-flex p-4 bg-[#FF00FF]/15 border-2 border-[#FF00FF] rounded-full mb-3 text-[#FF00FF] shadow-[0_0_15px_rgba(255,0,255,0.3)]"
          >
            <Skull className="w-8 h-8" />
          </motion.div>
          <motion.h2
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-3xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-[#FF00FF] via-[#00F2FF] to-[#CCFF00]"
          >
            SISTEM CRASH!
          </motion.h2>
          <p className="text-slate-300 font-mono text-xs mt-2 uppercase tracking-wide">Pemain telah dihancurkan oleh virus glitch</p>
        </div>

        {/* High Score Celebration */}
        {isNewHighScore && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, type: 'spring' }}
            className="mb-6 py-2.5 px-4 bg-[#CCFF00]/10 border-2 border-[#CCFF00] rounded-xl text-center flex items-center justify-center gap-2 shadow-[0_0_10px_rgba(204,255,0,0.15)]"
          >
            <Trophy className="w-4 h-4 text-[#CCFF00] animate-bounce" />
            <span className="font-mono text-xs font-black text-[#CCFF00] tracking-widest">
              REKOR BARU DICIPTAKAN!
            </span>
          </motion.div>
        )}

        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="space-y-3.5 mb-8"
        >
          <div className="flex justify-between items-center py-2.5 border-b border-[#7000FF]/30 font-mono text-xs font-bold uppercase tracking-wider">
            <span className="text-white/60 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-[#00F2FF]" /> SCORE
            </span>
            <span className="text-white font-black">{score.toLocaleString()} PTS</span>
          </div>

          <div className="flex justify-between items-center py-2.5 border-b border-[#7000FF]/30 font-mono text-xs font-bold uppercase tracking-wider">
            <span className="text-white/60 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#CCFF00]" /> LEVEL CAPAIAN
            </span>
            <span className="text-[#00F2FF] font-black">LV. {level}</span>
          </div>

          <div className="flex justify-between items-center py-2.5 border-b border-[#7000FF]/30 font-mono text-xs font-bold uppercase tracking-wider">
            <span className="text-white/60 flex items-center gap-1.5">
              <Skull className="w-4 h-4 text-[#FF00FF]" /> TOTAL ELIMINASI
            </span>
            <span className="text-[#FF00FF] font-black">{kills} VIRUS</span>
          </div>

          <div className="flex justify-between items-center py-2.5 border-b border-[#7000FF]/30 font-mono text-xs font-bold uppercase tracking-wider">
            <span className="text-white/60 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-slate-400" /> WAKTU SURVIVAL
            </span>
            <span className="text-slate-200 font-bold">{formatTime(survivalTimeSec)}</span>
          </div>

          <div className="flex justify-between items-center py-2.5 border-b border-[#7000FF]/30 font-mono text-xs font-bold uppercase tracking-wider">
            <span className="text-white/60 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-[#f59e0b]" /> KOIN DIDAPATKAN
            </span>
            <span className="text-[#f59e0b] font-black">+{coinsCollected} KOIN</span>
          </div>

          <div className="flex justify-between items-center py-2.5 border-b border-[#7000FF]/30 font-mono text-xs font-bold uppercase tracking-wider">
            <span className="text-white/60 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-[#fbbf24]" /> TOTAL SALDO DOMPET
            </span>
            <span className="text-white font-black">{getCoins()} KOIN</span>
          </div>
        </motion.div>

        {/* Restart Button */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex justify-center"
        >
          <button
            onClick={() => {
              synth.playPowerUp();
              onRestart();
            }}
            id="restart-game-button"
            className="group relative w-full py-4 px-6 bg-[#FF00FF] hover:bg-white text-black rounded-full border-2 border-white font-black text-sm shadow-[0_0_20px_#FF00FF] hover:shadow-[0_0_25px_#00F2FF] transition-all duration-200 cursor-pointer overflow-hidden flex items-center justify-center gap-2 uppercase tracking-widest"
          >
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
            <RotateCcw className="w-4 h-4 text-black stroke-[3]" />
            COBA LAGI
          </button>
        </motion.div>
      </div>
    </div>
  );
};
