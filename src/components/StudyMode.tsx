import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Shuffle, Star, Check, Eye, EyeOff, Grid3x3 } from 'lucide-react';
import { VocabItem } from '../types';
import { TianzigeGrid } from './TianzigeGrid';
import { AudioControls } from './AudioControls';
import { mandarinAudio } from '../utils/audio';

interface StudyModeProps {
  vocabList: VocabItem[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  isLearned: boolean;
  onToggleLearned: (id: string) => void;
  autoPlay: boolean;
  onToggleAutoPlay: () => void;
}

export const StudyMode: React.FC<StudyModeProps> = ({
  vocabList,
  currentIndex,
  onIndexChange,
  isFavorite,
  onToggleFavorite,
  isLearned,
  onToggleLearned,
  autoPlay,
  onToggleAutoPlay,
}) => {
  const [hidePinyinAndTranslation, setHidePinyinAndTranslation] = useState(false);
  const [gridType, setGridType] = useState<'tian' | 'mi'>('mi');

  const currentItem = vocabList[currentIndex] || vocabList[0];

  // Auto-play pronunciation when item changes if enabled
  useEffect(() => {
    if (autoPlay && currentItem) {
      mandarinAudio.speak(currentItem.hanzi, 1.0);
    }
  }, [currentItem?.id, autoPlay]);

  const handlePrev = () => {
    if (vocabList.length === 0) return;
    const nextIdx = (currentIndex - 1 + vocabList.length) % vocabList.length;
    onIndexChange(nextIdx);
  };

  const handleNext = () => {
    if (vocabList.length === 0) return;
    const nextIdx = (currentIndex + 1) % vocabList.length;
    onIndexChange(nextIdx);
  };

  const handleShuffle = () => {
    if (vocabList.length <= 1) return;
    let randomIdx = Math.floor(Math.random() * vocabList.length);
    if (randomIdx === currentIndex) {
      randomIdx = (randomIdx + 1) % vocabList.length;
    }
    onIndexChange(randomIdx);
  };

  if (!currentItem) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center text-paper-3">
        <p className="text-sm">Nenhuma palavra encontrada nesta categoria.</p>
      </div>
    );
  }

  const hide = hidePinyinAndTranslation;

  return (
    <div className="w-full h-full flex flex-col max-w-4xl mx-auto min-h-0">
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar flex flex-col landscape:flex-row landscape:items-start landscape:gap-6 pb-3">
        {/* ===== Grade + ferramentas ===== */}
        <section className="flex flex-col items-center pt-2 landscape:w-1/2 landscape:sticky landscape:top-0">
          <div className="w-full max-w-[340px] flex items-center justify-between mb-2.5 short:mb-1.5">
            <span className="eyebrow truncate mr-2">
              {currentItem.categoriaNome}
              <span className="text-paper-4"> · </span>
              <span className="text-paper-2 tabular-nums">
                {currentIndex + 1}/{vocabList.length}
              </span>
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setGridType(gridType === 'mi' ? 'tian' : 'mi')}
                className="h-8 w-8 flex items-center justify-center rounded-full border border-line text-paper-3 tap"
                aria-label={gridType === 'mi' ? 'Trocar para grade 田字格' : 'Trocar para grade 米字格'}
                title="Alternar 田字格 / 米字格"
              >
                <Grid3x3 size={15} />
              </button>
              <button
                type="button"
                onClick={() => setHidePinyinAndTranslation(!hide)}
                className={`h-8 flex items-center gap-1.5 px-3 rounded-full border text-[11px] font-semibold tap ${
                  hide ? 'bg-gold text-ink border-gold' : 'border-line text-paper-3'
                }`}
                aria-pressed={hide}
                title="Esconde pinyin e tradução para treinar a leitura do Hanzi"
              >
                {hide ? <EyeOff size={13} /> : <Eye size={13} />}
                <span>Leitura pura</span>
              </button>
            </div>
          </div>

          <TianzigeGrid hanzi={currentItem.hanzi} pinyin={currentItem.pinyin} gridType={gridType} />
        </section>

        {/* ===== Significado, áudio e contexto ===== */}
        <section className="mt-4 landscape:mt-2 landscape:w-1/2 flex flex-col gap-3">
          <div className="rounded-2xl border border-line bg-ink-1 p-4">
            <div className="flex items-start gap-3">
              <span className="text-[34px] leading-none mt-0.5" role="img" aria-label={currentItem.traducao}>
                {currentItem.icone}
              </span>

              <div className="flex-1 min-w-0">
                {hide ? (
                  <button
                    type="button"
                    onClick={() => setHidePinyinAndTranslation(false)}
                    className="w-full text-left tap"
                  >
                    <span className="block h-7 w-32 rounded-md bg-ink-3" aria-hidden="true" />
                    <span className="block h-4 w-24 rounded mt-2 bg-ink-3" aria-hidden="true" />
                    <span className="block text-[11px] text-gold mt-2 font-semibold">Toque para revelar</span>
                  </button>
                ) : (
                  <>
                    <p className="font-pinyin text-[26px] font-semibold leading-tight tracking-wide text-paper">
                      {currentItem.pinyin}
                    </p>
                    <p className="font-display text-[17px] leading-snug text-paper-2 mt-0.5">{currentItem.traducao}</p>
                  </>
                )}
              </div>

              <div className="flex gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(currentItem.id)}
                  className={`w-10 h-10 flex items-center justify-center rounded-full border tap ${
                    isFavorite ? 'bg-gold/15 text-gold border-gold/60' : 'text-paper-4 border-line'
                  }`}
                  aria-pressed={isFavorite}
                  aria-label={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                >
                  <Star size={17} fill={isFavorite ? 'currentColor' : 'none'} />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLearned(currentItem.id)}
                  className={`w-10 h-10 flex items-center justify-center rounded-full border tap ${
                    isLearned ? 'bg-jade/15 text-jade border-jade/60' : 'text-paper-4 border-line'
                  }`}
                  aria-pressed={isLearned}
                  aria-label={isLearned ? 'Desmarcar como aprendida' : 'Marcar como aprendida'}
                >
                  <Check size={17} strokeWidth={2.5} />
                </button>
              </div>
            </div>

            <div className="mt-4">
              <AudioControls
                hanzi={currentItem.hanzi}
                tom={currentItem.tom}
                autoPlay={autoPlay}
                onToggleAutoPlay={onToggleAutoPlay}
              />
            </div>
          </div>

          {!hide && currentItem.exemplo_curto && (
            <div className="rounded-2xl border border-line p-4 relative overflow-hidden">
              <span className="absolute left-0 top-4 bottom-4 w-[3px] rounded-r bg-seal" aria-hidden="true" />
              <p className="eyebrow mb-2">No dia a dia</p>
              <p className="font-hanzi text-[17px] text-paper leading-relaxed" lang="zh-CN">
                {currentItem.exemplo_curto.hanzi}
              </p>
              <p className="font-pinyin text-[13px] text-paper-3 leading-normal mt-0.5">
                {currentItem.exemplo_curto.pinyin}
              </p>
              <p className="font-display text-sm text-paper-2 mt-1.5 italic">{currentItem.exemplo_curto.traducao}</p>
            </div>
          )}

          {!hide && (currentItem.radical || currentItem.dica) && (
            <div className="rounded-2xl bg-ink-1 border border-line p-4 text-[13px] leading-relaxed">
              {currentItem.radical && (
                <p className="text-paper-2">
                  <span className="eyebrow mr-2">Radical</span>
                  <span lang="zh-CN">{currentItem.radical}</span>
                </p>
              )}
              {currentItem.dica && <p className="text-paper-3 mt-1.5">{currentItem.dica}</p>}
            </div>
          )}
        </section>
      </div>

      {/* ===== Navegação ===== */}
      <div className="shrink-0 py-2.5 short:py-1.5 flex items-center gap-2">
        <button
          type="button"
          onClick={handlePrev}
          className="w-12 h-12 short:h-10 flex items-center justify-center rounded-full border border-line-2 text-paper tap"
          aria-label="Palavra anterior"
        >
          <ChevronLeft size={22} />
        </button>
        <button
          type="button"
          onClick={handleShuffle}
          className="w-12 h-12 short:h-10 flex items-center justify-center rounded-full border border-line-2 text-paper-2 tap"
          aria-label="Palavra aleatória"
          title="Palavra aleatória"
        >
          <Shuffle size={18} />
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="flex-1 h-12 short:h-10 flex items-center justify-center gap-1.5 rounded-full bg-seal text-paper text-[15px] font-bold tap"
          aria-label="Próxima palavra"
        >
          <span>Próxima</span>
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
};
