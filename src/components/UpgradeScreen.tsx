import React from 'react';
import { motion } from 'motion/react';
import { 
  Shield, Swords, Zap, Heart, Disc, RotateCw, Sparkles, AlertCircle 
} from 'lucide-react';
import { UpgradeOption } from '../types';
import { synth } from '../audio';

interface UpgradeScreenProps {
  options: UpgradeOption[];
  onSelectUpgrade: (upgrade: UpgradeOption) => void;
  level: number;
}

export const UpgradeScreen: React.FC<UpgradeScreenProps> = ({ options, onSelectUpgrade, level }) => {
  
  // Icon selector helper
  const getIcon = (iconName: string, rarity: string) => {
    const className = `w-8 h-8 ${
      rarity === 'epic' 
        ? 'text-[#FF00FF]' 
        : rarity === 'rare' 
          ? 'text-[#00F2FF]' 
          : 'text-[#CCFF00]'
    }`;

    switch (iconName) {
      case 'swords': return <Swords className={className} />;
      case 'shield': return <Shield className={className} />;
      case 'zap': return <Zap className={className} />;
      case 'heart': return <Heart className={className} />;
      case 'disc': return <Disc className={className} />;
      case 'rotate-cw': return <RotateCw className={className} />;
      default: return <Sparkles className={className} />;
    }
  };

  const getRarityBadge = (rarity: string) => {
    switch (rarity) {
      case 'epic':
        return (
          <span className="px-3 py-1 text-[10px] font-black font-mono tracking-widest uppercase bg-[#FF00FF]/15 border-2 border-[#FF00FF] rounded-full text-[#FF00FF] shadow-[0_0_12px_rgba(255,0,255,0.4)]">
            EPIC UPGRADE
          </span>
        );
      case 'rare':
        return (
          <span className="px-3 py-1 text-[10px] font-black font-mono tracking-widest uppercase bg-[#00F2FF]/15 border-2 border-[#00F2FF] rounded-full text-[#00F2FF] shadow-[0_0_12px_rgba(0,242,255,0.4)]">
            RARE MODULE
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 text-[10px] font-black font-mono tracking-widest uppercase bg-[#CCFF00]/10 border-2 border-[#CCFF00] rounded-full text-[#CCFF00] shadow-[0_0_10px_rgba(204,255,0,0.2)]">
            STANDARD
          </span>
        );
    }
  };

  const getCardBorder = (rarity: string) => {
    switch (rarity) {
      case 'epic':
        return 'border-2 border-[#FF00FF] hover:border-white bg-[#1A0B3D]/95 hover:shadow-[0_0_25px_#FF00FF88]';
      case 'rare':
        return 'border-2 border-[#00F2FF] hover:border-white bg-[#1A0B3D]/95 hover:shadow-[0_0_25px_#00F2FF88]';
      default:
        return 'border-2 border-[#7000FF]/60 hover:border-[#CCFF00] bg-[#14082D]/95 hover:shadow-[0_0_20px_rgba(112,0,255,0.4)]';
    }
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-md p-6 select-none">
      <div className="max-w-3xl w-full flex flex-col items-center">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#CCFF00]/15 border-2 border-[#CCFF00] rounded-full text-[#CCFF00] text-xs font-mono font-bold tracking-widest mb-4 shadow-[0_0_12px_rgba(204,255,0,0.25)]">
            <Sparkles className="w-3.5 h-3.5" />
            INSTALLING MODULES
          </div>
          <h2 className="text-3xl md:text-4xl font-black tracking-tight text-white uppercase">
            SHIP UPGRADE READY: <span className="text-[#00F2FF] italic">LEVEL {level}</span>
          </h2>
          <p className="text-slate-400 font-mono text-xs mt-3 tracking-wider uppercase">
            Sistem mendeteksi peningkatan level. Pilih modul di bawah untuk sinkronisasi.
          </p>
        </motion.div>

        {/* Grid of Options */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
          {options.map((option, idx) => (
            <motion.div
              key={option.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              onClick={() => {
                synth.playPowerUp();
                onSelectUpgrade(option);
              }}
              className={`flex flex-col items-center text-center p-6 rounded-2xl cursor-pointer shadow-lg hover:scale-103 active:scale-97 transition-all duration-200 group ${getCardBorder(
                option.rarity
              )}`}
              id={`upgrade-option-${option.id}`}
            >
              {/* Rarity Tag */}
              <div className="mb-5">{getRarityBadge(option.rarity)}</div>

              {/* Icon Container */}
              <div className="p-4 bg-[#0A001F]/90 rounded-2xl border-2 border-white/10 mb-5 group-hover:scale-110 group-hover:border-[#CCFF00] transition-all duration-200 shadow-inner">
                {getIcon(option.icon, option.rarity)}
              </div>

              {/* Name */}
              <h3 className="text-lg font-black text-white mb-2.5 tracking-wide group-hover:text-[#CCFF00] transition-colors uppercase">
                {option.name}
              </h3>

              {/* Description */}
              <p className="text-xs text-slate-300 font-sans leading-relaxed flex-grow">
                {option.description}
              </p>

              {/* Action Prompt */}
              <div className="mt-6 text-[10px] font-mono font-bold text-slate-400 group-hover:text-[#00F2FF] transition-colors tracking-widest uppercase">
                [ PILIH SINKRONISASI ]
              </div>
            </motion.div>
          ))}
        </div>

        {/* Warning Indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-10 flex items-center gap-1.5 text-[10px] font-mono text-[#FF00FF] font-bold tracking-widest uppercase animate-pulse"
        >
          <AlertCircle className="w-4 h-4" />
          DIAGNOSTICS: SISTEM DI-PAUSE SEMENTARA UNTUK INSTALASI MODUL
        </motion.div>
      </div>
    </div>
  );
};
