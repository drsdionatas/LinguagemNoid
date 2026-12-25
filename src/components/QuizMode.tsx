import React, { useState, useEffect } from 'react';
import { Volume2, Snail, Check, X, Flame, ArrowRight, CircleAlert } from 'lucide-react';
import { VocabItem } from '../types';
import { createQuizQuestion, QuizQuestion, getToneInfo } from '../utils/quizLogic';
import { mandarinAudio } from '../utils/audio';

interface QuizModeProps {
  allVocab: VocabItem[];
  mistakeIds: string[];
  currentStreak: number;
  onCorrectAnswer: (vocabId: string) => void;
  onMistakeAnswer: (vocabId: string) => void;
  onClearMistakes: () => void;
}

export const QuizMode: React.FC<QuizModeProps> = ({
  allVocab,
  mistakeIds,
  currentStreak,
  onCorrectAnswer,
  onMistakeAnswer,
  onClearMistakes,
}) => {
  const [onlyMistakes, setOnlyMistakes] = useState(false);
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizTotal, setQuizTotal] = useState(0);

  // Active pool: either mistake words or full vocabulary
  const activePool = onlyMistakes
    ? allVocab.filter(item => mistakeIds.includes(item.id))
    : allVocab;

  const nextQuestion = () => {
    if (activePool.length < 4) {
      // Need at least 4 items, borrow distractors from allVocab if activePool has fewer
      if (activePool.length === 0) {
        setQuestion(null);
        return;
      }
      const randomTarget = activePool[Math.floor(Math.random() * activePool.length)];
      const q = createQuizQuestion(randomTarget, allVocab);
      setQuestion(q);
    } else {
      const randomTarget = activePool[Math.floor(Math.random() * activePool.length)];
      const q = createQuizQuestion(randomTarget, activePool);
      setQuestion(q);
    }

    setSelectedId(null);
    setIsAnswered(false);
    setIsCorrect(null);
  };

  useEffect(() => {
    nextQuestion();
  }, [onlyMistakes, allVocab]);

  // When question is audio-to-hanzi, auto-play speech
  useEffect(() => {
    if (question && question.type === 'audio_to_hanzi') {
      mandarinAudio.speak(question.target.hanzi, 1.0);
    }
  }, [question?.id]);

  const handleSelectOption = (option: VocabItem) => {
    if (isAnswered || !question) return;

    setSelectedId(option.id);
    setIsAnswered(true);

    const correct = option.id === question.target.id;
    setIsCorrect(correct);

    if (correct) {
      mandarinAudio.playSuccessSound();
      onCorrectAnswer(question.target.id);
      setQuizScore(prev => prev + 1);
      setQuizTotal(prev => prev + 1);
    } else {
      mandarinAudio.playErrorSound();
      onMistakeAnswer(question.target.id);
      setQuizTotal(prev => prev + 1);
      // Play audio of target to reinforce correct pronunciation
      setTimeout(() => {
        mandarinAudio.speak(question.target.hanzi, 0.8);
      }, 300);
    }
  };

  const playQuestionAudio = (rate = 1.0) => {
    if (question) {
      mandarinAudio.speak(question.target.hanzi, rate);
    }
  };

  if (onlyMistakes && mistakeIds.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto">
        <span className="stamp seal-outline w-20 h-20 text-5xl text-jade mb-5" lang="zh-CN" aria-hidden="true">
          好
        </span>
        <h3 className="font-display text-2xl font-bold mb-2">Nenhum erro pendente</h3>
        <p className="text-sm text-paper-3 mb-6">Você revisou todas as palavras que tinha errado.</p>
        <button
          type="button"
          onClick={() => setOnlyMistakes(false)}
          className="h-12 px-6 rounded-full bg-paper text-ink font-bold text-sm tap"
        >
          Voltar ao treino completo
        </button>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-center text-paper-3">
        <p className="text-sm">Carregando perguntas…</p>
      </div>
    );
  }

  const toneInfo = getToneInfo(question.target.tom);
  const isAudio = question.type === 'audio_to_hanzi';

  return (
    <div className="w-full h-full flex flex-col max-w-2xl mx-auto min-h-0 pt-3">
      {/* Topo: revisar erros + placar */}
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => setOnlyMistakes(!onlyMistakes)}
          className={`h-8 flex items-center gap-1.5 text-xs px-3 rounded-full border font-semibold tap ${
            onlyMistakes ? 'bg-seal text-paper border-seal' : 'text-paper-3 border-line'
          }`}
          aria-pressed={onlyMistakes}
          aria-label={onlyMistakes ? 'Voltar ao treino geral' : 'Revisar só as erradas'}
        >
          <CircleAlert size={14} />
          <span>Revisar erros ({mistakeIds.length})</span>
        </button>

        <div className="flex items-center gap-2 text-xs tabular-nums">
          <span className="flex items-center gap-1 text-gold font-bold">
            <Flame size={14} className="fill-gold/30" /> {currentStreak}
          </span>
          <span className="text-paper-4">|</span>
          <span className="text-paper-2 font-semibold">
            {quizScore}
            <span className="text-paper-4">/{quizTotal}</span>
          </span>
        </div>
      </div>

      {/* Pergunta */}
      <div className="relative rounded-2xl border border-line bg-ink-1 px-4 pt-4 pb-5 flex flex-col items-center text-center min-h-[190px]">
        <p className="eyebrow self-start">{isAudio ? 'Ouça e escolha o Hanzi' : 'O que significa?'}</p>

        {isAnswered && (
          <span
            className={`stamp seal-outline absolute top-3 right-3 w-11 h-11 text-2xl ${isCorrect ? 'text-jade' : 'text-seal'}`}
            lang="zh-CN"
            aria-label={isCorrect ? 'Certo' : 'Errado'}
          >
            {isCorrect ? '对' : '错'}
          </span>
        )}

        {isAudio ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 mt-3">
            <button
              type="button"
              onClick={() => playQuestionAudio(1.0)}
              className="w-[84px] h-[84px] rounded-full bg-seal text-paper flex items-center justify-center tap"
              aria-label="Ouvir a palavra em mandarim"
            >
              <Volume2 size={36} />
            </button>
            <button
              type="button"
              onClick={() => playQuestionAudio(0.65)}
              className="h-9 px-4 rounded-full bg-sky/10 text-sky text-xs font-bold flex items-center gap-1.5 tap"
            >
              <Snail size={14} /> Ouvir devagar
            </button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center mt-2">
            <div className="font-hanzi text-[64px] sm:text-7xl font-bold text-paper leading-none" lang="zh-CN">
              {question.target.hanzi}
            </div>
            <button
              type="button"
              onClick={() => playQuestionAudio(1.0)}
              className="mt-3 h-9 px-3 rounded-full flex items-center gap-2 text-paper-2 tap"
              aria-label="Ouvir a palavra"
            >
              <span className="font-pinyin text-lg font-semibold">{question.target.pinyin}</span>
              <Volume2 size={16} className="text-paper-3" />
            </button>
          </div>
        )}

        {isAnswered && (
          <div className="rise mt-3 w-full flex items-center justify-center gap-2 text-sm border-t border-line pt-3">
            <span className="text-xl" aria-hidden="true">{question.target.icone}</span>
            <span className="font-hanzi font-bold text-paper" lang="zh-CN">{question.target.hanzi}</span>
            <span className="font-pinyin" style={{ color: toneInfo.color }}>{question.target.pinyin}</span>
            <span className="text-paper-4">=</span>
            <span className="font-display text-paper-2">{question.target.traducao}</span>
          </div>
        )}
      </div>

      {/* Opções */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
        {question.options.map((option, idx) => {
          const isThisSelected = selectedId === option.id;
          const isTarget = option.id === question.target.id;

          let btnStyle = 'border-line bg-ink-1';
          if (isAnswered) {
            if (isTarget) btnStyle = 'border-jade bg-jade/10';
            else if (isThisSelected) btnStyle = 'border-seal bg-seal/10';
            else btnStyle = 'border-line bg-ink opacity-30';
          }

          return (
            <button
              key={`${option.id}_${idx}`}
              type="button"
              onClick={() => handleSelectOption(option)}
              disabled={isAnswered}
              className={`min-h-[58px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl border-[1.5px] text-left tap ${btnStyle}`}
              aria-label={`Opção ${String.fromCharCode(65 + idx)}`}
            >
              <span className="w-7 h-7 shrink-0 rounded-full border border-line-2 text-[11px] font-bold flex items-center justify-center text-paper-3">
                {String.fromCharCode(65 + idx)}
              </span>

              {isAudio ? (
                <span className="flex-1 flex items-baseline gap-2 min-w-0">
                  <span className="font-hanzi text-2xl font-bold text-paper" lang="zh-CN">{option.hanzi}</span>
                  {isAnswered && <span className="font-pinyin text-xs text-paper-3 truncate">{option.pinyin}</span>}
                </span>
              ) : (
                <span className="flex-1 flex items-center gap-2.5 min-w-0">
                  <span className="text-xl" aria-hidden="true">{option.icone}</span>
                  <span className="text-[15px] font-semibold text-paper leading-tight">{option.traducao}</span>
                </span>
              )}

              {isAnswered && isTarget && (
                <span className="w-6 h-6 shrink-0 rounded-full bg-jade text-ink flex items-center justify-center">
                  <Check size={14} strokeWidth={3} />
                </span>
              )}
              {isAnswered && isThisSelected && !isTarget && (
                <span className="w-6 h-6 shrink-0 rounded-full bg-seal text-paper flex items-center justify-center">
                  <X size={14} strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex-1" />

      {/* Avançar */}
      <div className="shrink-0 py-2.5 min-h-[68px] flex items-center">
        {isAnswered ? (
          <button
            type="button"
            onClick={nextQuestion}
            className="rise w-full h-12 rounded-full bg-paper text-ink font-bold text-[15px] flex items-center justify-center gap-2 tap"
          >
            <span>Próxima pergunta</span>
            <ArrowRight size={18} />
          </button>
        ) : (
          <p className="w-full text-xs text-paper-4 text-center">Escolha uma das 4 opções</p>
        )}
      </div>
    </div>
  );
};
