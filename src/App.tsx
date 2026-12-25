import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { List, Flame } from 'lucide-react';
import { AppMode, CategoryKey, UserStats, VocabItem } from './types';
import { VOCABULARY_DATA, CATEGORIES } from './data/vocabulary';
import { INITIAL_USER_STATS, updateStatsOnAnswer } from './utils/quizLogic';
import { mandarinAudio } from './utils/audio';
import { StudyMode } from './components/StudyMode';

// Modos secundários só são baixados quando usados (abre mais rápido, usa menos memória)
const AssociationMode = lazy(() => import('./components/AssociationMode').then(m => ({ default: m.AssociationMode })));
const QuizMode = lazy(() => import('./components/QuizMode').then(m => ({ default: m.QuizMode })));
const VocabularyListModal = lazy(() =>
  import('./components/VocabularyListModal').then(m => ({ default: m.VocabularyListModal }))
);

const STATS_KEY = 'linguagemnoid:stats:v1';
const AUTOPLAY_KEY = 'linguagemnoid:autoplay:v1';

function loadStats(): UserStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) return { ...INITIAL_USER_STATS, ...JSON.parse(raw) };
  } catch {
    /* ignora dados corrompidos */
  }
  return INITIAL_USER_STATS;
}

const MODES: { key: AppMode; label: string; glyph: string }[] = [
  { key: 'study', label: 'Estudar', glyph: '学' },
  { key: 'match', label: 'Associar', glyph: '配' },
  { key: 'quiz', label: 'Quiz', glyph: '考' },
];

const toggleId = (list: string[], id: string) =>
  list.includes(id) ? list.filter(x => x !== id) : [...list, id];

const Loading = () => (
  <div className="flex-1 flex items-center justify-center text-xs text-paper-4">Carregando…</div>
);

export default function App() {
  const [mode, setMode] = useState<AppMode>('study');
  const [category, setCategory] = useState<CategoryKey>('todas');
  const [studyIndex, setStudyIndex] = useState(0);
  const [isListOpen, setIsListOpen] = useState(false);
  const [stats, setStats] = useState<UserStats>(loadStats);
  const [autoPlay, setAutoPlay] = useState<boolean>(() => localStorage.getItem(AUTOPLAY_KEY) === 'true');

  useEffect(() => {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem(AUTOPLAY_KEY, String(autoPlay));
  }, [autoPlay]);

  // Para voz e efeitos sonoros quando o app sai da tela (economia de bateria)
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) mandarinAudio.pause();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // useMemo evita recriar a lista a cada render (isso reiniciava as perguntas)
  const filteredVocab = useMemo<VocabItem[]>(
    () => (category === 'todas' ? VOCABULARY_DATA : VOCABULARY_DATA.filter(v => v.categoria === category)),
    [category]
  );

  const currentStudyItem = filteredVocab[studyIndex] ?? filteredVocab[0];

  const handleCorrect = useCallback((id: string) => {
    setStats(prev => updateStatsOnAnswer(prev, true, id));
  }, []);

  const handleMistake = useCallback((id: string) => {
    setStats(prev => updateStatsOnAnswer(prev, false, id));
  }, []);

  const handleToggleFavorite = useCallback((id: string) => {
    setStats(prev => ({ ...prev, favoriteIds: toggleId(prev.favoriteIds, id) }));
  }, []);

  const handleToggleLearned = useCallback((id: string) => {
    setStats(prev => ({ ...prev, learnedIds: toggleId(prev.learnedIds, id) }));
  }, []);

  const handleClearMistakes = useCallback(() => {
    setStats(prev => ({ ...prev, mistakeIds: [] }));
  }, []);

  const handleSelectCategory = (key: CategoryKey) => {
    setCategory(key);
    setStudyIndex(0);
  };

  const handleSelectMode = (key: AppMode) => {
    mandarinAudio.stop();
    setMode(key);
  };

  const handleSelectWord = (word: VocabItem) => {
    setCategory('todas');
    setMode('study');
    setStudyIndex(Math.max(0, VOCABULARY_DATA.findIndex(v => v.id === word.id)));
  };

  const accuracy = stats.totalAnswered > 0 ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100) : 0;

  const learnedPct = Math.round((stats.learnedIds.length / VOCABULARY_DATA.length) * 100);

  return (
    <div className="h-[100dvh] flex flex-col bg-ink text-paper safe-area overflow-hidden">
      {/* ===== Cabeçalho ===== */}
      <header className="shrink-0 z-30 bg-ink px-4 pt-3 pb-2 short:pt-1.5 short:pb-1">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="seal w-9 h-9 short:w-7 short:h-7 short:text-base text-xl -rotate-6 shrink-0" aria-hidden="true">语</span>
            <div className="min-w-0">
              <h1 className="font-display text-[19px] font-bold leading-none tracking-tight truncate">
                Linguagem<span className="text-seal">Noid</span>
              </h1>
              <p className="eyebrow mt-1 !text-[9px] short:hidden">Mandarim · 普通话</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="flex items-center gap-1.5 h-9 pl-2.5 pr-3 rounded-full border border-line bg-ink-1"
              title="Sequência atual / recorde"
              aria-label={`Sequência ${stats.currentStreak}, recorde ${stats.bestStreak}`}
            >
              <Flame size={15} className={stats.currentStreak > 0 ? 'text-gold fill-gold/30' : 'text-paper-4'} />
              <span className="text-sm font-bold tabular-nums">{stats.currentStreak}</span>
              <span className="text-[11px] text-paper-4 tabular-nums">/{stats.bestStreak}</span>
            </div>
          </div>
        </div>

        {/* Progresso: palavras aprendidas e acertos */}
        <div className="mt-3 flex items-center gap-3 short:hidden">
          <div
            className="flex-1 h-[3px] rounded-full bg-ink-3 overflow-hidden"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={VOCABULARY_DATA.length}
            aria-valuenow={stats.learnedIds.length}
            aria-label="Palavras aprendidas"
          >
            <div className="h-full bg-seal rounded-full" style={{ width: `${Math.max(learnedPct, 2)}%` }} />
          </div>
          <span className="text-[11px] text-paper-3 tabular-nums whitespace-nowrap">
            <b className="text-paper font-semibold">{stats.learnedIds.length}</b>/{VOCABULARY_DATA.length} ·{' '}
            <b className="text-paper font-semibold">{accuracy}%</b> acertos
          </span>
        </div>

        {mode !== 'quiz' && (
          <div className="mt-3 short:mt-1.5 -mx-4 px-4 flex gap-1.5 overflow-x-auto no-scrollbar" role="tablist" aria-label="Categorias">
            {CATEGORIES.map(cat => {
              const active = category === cat.key;
              return (
                <button
                  key={cat.key}
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectCategory(cat.key as CategoryKey)}
                  className={`h-8 short:h-7 px-3 rounded-full border text-xs whitespace-nowrap tap ${
                    active
                      ? 'bg-paper text-ink border-paper font-semibold'
                      : 'bg-transparent text-paper-3 border-line'
                  }`}
                >
                  <span className="mr-1" aria-hidden="true">{cat.icone}</span>
                  {cat.nome}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* ===== Conteúdo ===== */}
      <main className="flex-1 min-h-0 flex flex-col px-3 pt-1 overflow-y-auto no-scrollbar">
        <Suspense fallback={<Loading />}>
          {mode === 'study' && (
            <StudyMode
              vocabList={filteredVocab}
              currentIndex={studyIndex}
              onIndexChange={setStudyIndex}
              isFavorite={!!currentStudyItem && stats.favoriteIds.includes(currentStudyItem.id)}
              onToggleFavorite={handleToggleFavorite}
              isLearned={!!currentStudyItem && stats.learnedIds.includes(currentStudyItem.id)}
              onToggleLearned={handleToggleLearned}
              autoPlay={autoPlay}
              onToggleAutoPlay={() => setAutoPlay(a => !a)}
            />
          )}
          {mode === 'match' && (
            <AssociationMode
              pool={filteredVocab}
              onCorrectAnswer={handleCorrect}
              onMistakeAnswer={handleMistake}
              currentStreak={stats.currentStreak}
            />
          )}
          {mode === 'quiz' && (
            <QuizMode
              allVocab={VOCABULARY_DATA}
              mistakeIds={stats.mistakeIds}
              currentStreak={stats.currentStreak}
              onCorrectAnswer={handleCorrect}
              onMistakeAnswer={handleMistake}
              onClearMistakes={handleClearMistakes}
            />
          )}
        </Suspense>
      </main>

      {/* ===== Barra inferior (alcance do polegar) ===== */}
      <nav className="shrink-0 border-t border-line bg-ink safe-bottom" aria-label="Modos">
        <div className="grid grid-cols-4 max-w-xl mx-auto">
          {MODES.map(({ key, label, glyph }) => {
            const active = mode === key;
            return (
              <button
                key={key}
                onClick={() => handleSelectMode(key)}
                className="flex flex-col items-center justify-center gap-0.5 pt-2 pb-1 short:pt-1 short:pb-0 tap"
                aria-current={active ? 'page' : undefined}
              >
                <span
                  className={`w-11 h-8 rounded-full flex items-center justify-center font-hanzi text-[19px] font-bold leading-none ${
                    active ? 'bg-seal-soft text-seal' : 'text-paper-4'
                  }`}
                  lang="zh-CN"
                  aria-hidden="true"
                >
                  {glyph}
                </span>
                <span className={`text-[11px] short:sr-only ${active ? 'text-paper font-semibold' : 'text-paper-3'}`}>{label}</span>
              </button>
            );
          })}
          <button
            onClick={() => setIsListOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 pt-2 pb-1 short:pt-1 short:pb-0 tap"
            aria-label="Abrir lista de palavras"
          >
            <span className="w-11 h-8 rounded-full flex items-center justify-center text-paper-4" aria-hidden="true">
              <List size={19} />
            </span>
            <span className="text-[11px] text-paper-3 short:sr-only">Palavras</span>
          </button>
        </div>
      </nav>

      {isListOpen && (
        <Suspense fallback={null}>
          <VocabularyListModal
            isOpen={isListOpen}
            onClose={() => setIsListOpen(false)}
            vocabList={VOCABULARY_DATA}
            favoriteIds={stats.favoriteIds}
            learnedIds={stats.learnedIds}
            onSelectWord={handleSelectWord}
            onToggleFavorite={handleToggleFavorite}
            onToggleLearned={handleToggleLearned}
          />
        </Suspense>
      )}
    </div>
  );
}
