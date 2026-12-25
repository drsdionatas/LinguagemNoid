import React, { useState } from 'react';
import { Volume2, Snail, Repeat } from 'lucide-react';
import { mandarinAudio } from '../utils/audio';
import { getToneInfo } from '../utils/quizLogic';

interface AudioControlsProps {
  hanzi: string;
  tom: number;
  autoPlay: boolean;
  onToggleAutoPlay: () => void;
  className?: string;
  compact?: boolean;
}

export const AudioControls: React.FC<AudioControlsProps> = ({
  hanzi,
  tom,
  autoPlay,
  onToggleAutoPlay,
  className = '',
  compact = false,
}) => {
  const [isPlayingNormal, setIsPlayingNormal] = useState(false);
  const [isPlayingSlow, setIsPlayingSlow] = useState(false);

  const toneInfo = getToneInfo(tom);

  const handlePlayNormal = () => {
    setIsPlayingNormal(true);
    mandarinAudio.speak(hanzi, 1.0, () => {
      setIsPlayingNormal(false);
    });
  };

  const handlePlaySlow = () => {
    setIsPlayingSlow(true);
    mandarinAudio.speak(hanzi, 0.65, () => {
      setIsPlayingSlow(false);
    });
  };

  return (
    <div className={`w-full flex flex-col gap-3 ${className}`}>
      {/* Tom + contorno */}
      <div className="flex items-center gap-3">
        <span
          className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: `${toneInfo.color}1A`, boxShadow: `inset 0 0 0 1px ${toneInfo.color}55` }}
          title={`Contorno: ${toneInfo.contour}`}
          aria-hidden="true"
        >
          <svg width="26" height="22" viewBox="0 0 32 32" className="overflow-visible">
            <path
              d={toneInfo.iconPitch}
              fill="none"
              stroke={toneInfo.color}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-bold leading-tight" style={{ color: toneInfo.color }}>
            {toneInfo.number === 0 ? 'Tom neutro' : `${toneInfo.number}º tom`}
            <span className="font-normal text-paper-4 tabular-nums"> · {toneInfo.contour}</span>
          </p>
          <p className="text-[12px] text-paper-3 leading-snug mt-0.5">{toneInfo.description}</p>
        </div>
      </div>

      {/* Ouvir normal / lento + auto */}
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          onClick={handlePlayNormal}
          className={`flex-1 h-12 flex items-center justify-center gap-2 rounded-xl text-sm font-bold tap ${
            isPlayingNormal ? 'bg-paper text-ink' : 'bg-paper/[0.08] text-paper'
          }`}
          aria-label={`Ouvir ${hanzi}`}
        >
          <Volume2 size={18} className={isPlayingNormal ? 'animate-pulse' : ''} />
          <span>Ouvir</span>
        </button>

        <button
          type="button"
          onClick={handlePlaySlow}
          className={`flex-1 h-12 flex items-center justify-center gap-2 rounded-xl text-sm font-bold tap ${
            isPlayingSlow ? 'bg-sky text-ink' : 'bg-sky/10 text-sky'
          }`}
          aria-label={`Ouvir ${hanzi} devagar`}
        >
          <Snail size={18} className={isPlayingSlow ? 'animate-pulse' : ''} />
          <span>Devagar</span>
        </button>

        <button
          type="button"
          onClick={onToggleAutoPlay}
          className={`w-12 h-12 flex flex-col items-center justify-center rounded-xl border tap ${
            autoPlay ? 'border-jade/60 text-jade bg-jade/10' : 'border-line text-paper-4'
          }`}
          aria-pressed={autoPlay}
          aria-label={autoPlay ? 'Tocar sozinho: ligado' : 'Tocar sozinho: desligado'}
          title="Tocar sozinho ao trocar de palavra"
        >
          <Repeat size={15} />
          <span className="text-[9px] font-bold mt-0.5">AUTO</span>
        </button>
      </div>
    </div>
  );
};
