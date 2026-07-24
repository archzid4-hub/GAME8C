import React, { useRef, useState, useEffect } from 'react';
import { Zap } from 'lucide-react';

interface TouchControlsProps {
  onMove: (dx: number, dy: number) => void;
  onTriggerPulse: () => void;
  pulseCooldownRatio: number;
  canTriggerPulse: boolean;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onMove,
  onTriggerPulse,
  pulseCooldownRatio,
  canTriggerPulse,
}) => {
  const joystickContainerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const touchIdRef = useRef<number | null>(null);

  const maxRadius = 45; // Max drag radius for joystick knob

  const handleTouchStart = (e: React.TouchEvent) => {
    if (touchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    touchIdRef.current = touch.identifier;
    setActive(true);
    updateJoystick(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === touchIdRef.current) {
        updateJoystick(touch.clientX, touch.clientY);
        break;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === touchIdRef.current) {
        touchIdRef.current = null;
        setActive(false);
        setKnobPos({ x: 0, y: 0 });
        onMove(0, 0);
        break;
      }
    }
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    if (!joystickContainerRef.current) return;
    const rect = joystickContainerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let deltaX = clientX - centerX;
    let deltaY = clientY - centerY;
    const distance = Math.hypot(deltaX, deltaY);

    let normX = 0;
    let normY = 0;

    if (distance > 0) {
      normX = deltaX / distance;
      normY = deltaY / distance;
    }

    const clampedDist = Math.min(distance, maxRadius);
    const knobX = normX * clampedDist;
    const knobY = normY * clampedDist;

    setKnobPos({ x: knobX, y: knobY });

    // Send normalized dx and dy (-1 to 1) to game loop
    const intensity = clampedDist / maxRadius;
    onMove(normX * intensity, normY * intensity);
  };

  // Prevent default touch gestures scrolling on controls
  useEffect(() => {
    const preventScroll = (e: TouchEvent) => {
      if ((e.target as HTMLElement)?.closest('.touch-control-zone')) {
        e.preventDefault();
      }
    };
    document.addEventListener('touchmove', preventScroll, { passive: false });
    return () => document.removeEventListener('touchmove', preventScroll);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-30 flex justify-between items-end p-6 md:p-10 select-none touch-none">
      {/* Left Zone: Virtual Joystick */}
      <div className="pointer-events-auto touch-control-zone flex items-center justify-center">
        <div
          ref={joystickContainerRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          className={`relative w-28 h-28 rounded-full border-2 transition-colors flex items-center justify-center backdrop-blur-sm ${
            active
              ? 'bg-[#7000FF]/30 border-[#00F2FF] shadow-[0_0_20px_rgba(0,242,255,0.3)]'
              : 'bg-black/30 border-white/20'
          }`}
        >
          {/* Inner ring marker */}
          <div className="w-12 h-12 rounded-full border border-white/10 pointer-events-none" />

          {/* Joystick Knob */}
          <div
            className={`absolute w-12 h-12 rounded-full border-2 transition-transform shadow-lg flex items-center justify-center ${
              active
                ? 'bg-[#00F2FF] border-white shadow-[0_0_15px_#00F2FF]'
                : 'bg-white/20 border-white/40'
            }`}
            style={{
              transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
            }}
          >
            <div className="w-3 h-3 rounded-full bg-white/60" />
          </div>
        </div>
      </div>

      {/* Right Zone: Action Button (Pulse Shockwave) */}
      <div className="pointer-events-auto touch-control-zone flex flex-col items-end gap-3">
        <button
          onTouchStart={(e) => {
            e.preventDefault();
            if (canTriggerPulse) onTriggerPulse();
          }}
          onClick={(e) => {
            e.preventDefault();
            if (canTriggerPulse) onTriggerPulse();
          }}
          className={`relative w-20 h-20 rounded-full border-2 flex flex-col items-center justify-center font-mono font-black text-xs uppercase tracking-wider transition-all shadow-lg active:scale-95 ${
            canTriggerPulse
              ? 'bg-[#FF00FF]/80 hover:bg-[#FF00FF] border-white text-white shadow-[0_0_20px_rgba(255,0,255,0.5)] cursor-pointer'
              : 'bg-slate-900/80 border-white/10 text-white/30 cursor-not-allowed'
          }`}
        >
          {/* Cooldown Ring / Fill overlay */}
          {!canTriggerPulse && (
            <div
              className="absolute inset-0 bg-black/60 rounded-full overflow-hidden"
              style={{
                clipPath: `polygon(50% 50%, -50% -50%, ${100 - pulseCooldownRatio * 100}% 150%)`,
              }}
            />
          )}

          <Zap className={`w-7 h-7 mb-0.5 ${canTriggerPulse ? 'text-white animate-bounce' : 'text-white/20'}`} />
          <span className="text-[9px]">BLAST</span>
        </button>
      </div>
    </div>
  );
};
