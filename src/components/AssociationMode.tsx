import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Snail, Check, X, Flame, ArrowRight } from 'lucide-react';
import { VocabItem } from '../types';
import { pickAnswerOptions, getToneInfo } from '../utils/quizLogic';
import { mandarinAudio } from '../utils/audio';

interface AssociationModeProps {
  pool: VocabItem[];
  onCorrectAnswer: (vocabId: string) => void;
  onMistakeAnswer: (vocabId: string) => void;
  currentStreak: number;
}

export const AssociationMode: React.FC<AssociationModeProps> = ({
  pool,
  onCorrectAnswer,
  onMistakeAnswer,
  currentStreak,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [options, setOptions] = useState<VocabItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [sessionScore, setSessionScore] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const target = pool[currentIndex] || pool[0];
  const toneInfo = target ? getToneInfo(target.tom) : null;

  // Setup options and auto-speak when target changes
  useEffect(() => {
    if (!target || pool.length < 4) return;
    const newOptions = pickAnswerOptions(target, pool, 4);
    setOptions(newOptions);
    setSelectedId(null);
    setIsAnswered(false);
    setIsCorrect(null);

    // Auto-speak target in high and clear standard Mandarin
    mandarinAudio.speak(target.hanzi, 1.0);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [currentIndex, target?.id, pool.length]);

  const handleCardClick = (option: VocabItem) => {
    if (isAnswered) return;

    setSelectedId(option.id);
    setIsAnswered(true);

    const correct = option.id === target.id;
    setIsCorrect(correct);

    if (correct) {
      mandarinAudio.playSuccessSound();
      onCorrectAnswer(target.id);
      setSessionScore(prev => prev + 1);
      setSessionCount(prev => prev + 1);

      // Advances automatically after 1 second
      timerRef.current = setTimeout(() => {
        handleNextCard();
      }, 1000);
    } else {
      mandarinAudio.playErrorSound();
      onMistakeAnswer(target.id);
      setSessionCount(prev => prev + 1);

      // Repeat speech in Mandarin
      timerRef.current = setTimeout(() => {
        mandarinAudio.speak(target.hanzi, 0.8);
      }, 300);
    }
  };

  const handleNextCard = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (pool.length <= 1) return;
    let nextIdx = Math.floor(Math.random() * pool.length);
    if (nextIdx === currentIndex) {
      nextIdx = (nextIdx + 1) % pool.length;
    }
    setCurrentIndex(nextIdx);
  };

  const handleReplayNormal = () => {
    if (target) {
      mandarinAudio.speak(target.hanzi, 1.0);
    }
  };

  const handleReplaySlow = () => {
    if (target) {
      mandarinAudio.speak(target.hanzi, 0.65);
    }
  };

  if (!target || pool.length < 4) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-paper-3">
        <p className="text-sm">Escolha uma categoria com pelo menos 4 palavras para associar.</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col max-w-2xl mx-auto min-h-0 pt-2">
      {/* Placar */}
      <div className="flex items-center justify-between mb-3">
        <span className="eyebrow">Som · Hanzi · Imagem</span>
        <div className="flex items-center gap-2 text-xs tabular-nums">
          <span className="flex items-center gap-1 text-gold font-bold">
            <Flame size={14} className="fill-gold/30" /> {currentStreak}
          </span>
          <span className="text-paper-4">|</span>
          <span className="text-paper-2 font-semibold">
            {sessionScore}
            <span className="text-paper-4">/{sessionCount}</span>
          </span>
        </div>
      </div>

      {/* Palavra-alvo */}
      <div className="relative rounded-2xl border border-line bg-ink-1 px-4 pt-5 pb-4 flex flex-col items-center text-center">
        {toneInfo && (
          <span
            className="absolute top-3 left-3 text-[11px] font-bold px-2 py-0.5 rounded-full"
            style={{ color: toneInfo.color, backgroundColor: `${toneInfo.color}1A` }}
          >
            {toneInfo.number === 0 ? 'neutro' : `${toneInfo.number}º tom`}
          </span>
        )}

        {isAnswered && (
          <span
            className={`stamp seal-outline absolute top-3 right-3 w-11 h-11 text-2xl ${isCorrect ? 'text-jade' : 'text-seal'}`}
            lang="zh-CN"
            aria-label={isCorrect ? 'Certo' : 'Errado'}
          >
            {isCorrect ? '对' : '错'}
          </span>
        )}

        <div className="font-hanzi text-[64px] sm:text-7xl font-bold text-paper leading-none mt-2" lang="zh-CN">
          {target.hanzi}
        </div>
        <div className="font-pinyin text-xl font-semibold text-paper-2 mt-2">{target.pinyin}</div>

        <div className="flex items-center gap-2 mt-4">
          <button
            type="button"
            onClick={handleReplayNormal}
            className="h-10 flex items-center gap-1.5 px-4 rounded-full bg-paper/[0.08] text-paper text-xs font-bold tap"
            aria-label="Ouvir de novo"
          >
            <Volume2 size={15} /> Ouvir
          </button>
          <button
            type="button"
            onClick={handleReplaySlow}
            className="h-10 flex items-center gap-1.5 px-4 rounded-full bg-sky/10 text-sky text-xs font-bold tap"
            aria-label="Ouvir devagar"
          >
            <Snail size={15} /> Devagar
          </button>
        </div>
      </div>

      {/* 4 cartões */}
      <div className="grid grid-cols-2 gap-2.5 flex-1 min-h-0 mt-3 auto-rows-fr">
        {options.map((option, idx) => {
          const isThisSelected = selectedId === option.id;
          const isTarget = option.id === target.id;

          let cardStyle = 'border-line bg-ink-1 text-paper';
          if (isAnswered) {
            if (isTarget) cardStyle = 'border-jade bg-jade/10 text-paper';
            else if (isThisSelected) cardStyle = 'border-seal bg-seal/10 text-paper';
            else cardStyle = 'border-line bg-ink opacity-30';
          }

          return (
            <button
              key={`${option.id}_${idx}`}
              type="button"
              onClick={() => handleCardClick(option)}
              disabled={isAnswered && isCorrect === true}
              className={`relative flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border-[1.5px] min-h-[104px] tap ${cardStyle}`}
              aria-label={`Opção ${idx + 1}: ${option.traducao}`}
            >
              <span className="absolute top-2 left-2.5 text-[10px] font-bold text-paper-4 tabular-nums">{idx + 1}</span>

              {isAnswered && isTarget && (
                <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-jade text-ink flex items-center justify-center">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
              {isAnswered && isThisSelected && !isTarget && (
                <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-seal text-paper flex items-center justify-center">
                  <X size={12} strokeWidth={3} />
                </span>
              )}

              <span className="text-[44px] sm:text-6xl leading-none" aria-hidden="true">
                {option.icone}
              </span>
              <span className="text-[13px] font-semibold leading-tight text-center text-paper-2">{option.traducao}</span>
            </button>
          );
        })}
      </div>

      {/* Rodapé */}
      <div className="shrink-0 py-2.5 min-h-[68px] flex items-center">
        {isAnswered && !isCorrect ? (
          <button
            type="button"
            onClick={handleNextCard}
            className="rise w-full h-12 rounded-full bg-seal text-paper font-bold text-[15px] flex items-center justify-center gap-2 tap"
          >
            <span>Próxima palavra</span>
            <ArrowRight size={18} />
          </button>
        ) : (
          <p className="w-full text-xs text-paper-4 text-center">
            {isAnswered ? 'Isso! Indo para a próxima…' : 'Toque na imagem que combina com o som'}
          </p>
        )}
      </div>
    </div>
  );
};
