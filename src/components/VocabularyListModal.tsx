import React, { useEffect, useState } from 'react';
import { Search, X, Volume2, Star, Check } from 'lucide-react';
import { VocabItem, CategoryKey } from '../types';
import { CATEGORIES } from '../data/vocabulary';
import { mandarinAudio } from '../utils/audio';

const normalizeText = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

interface VocabularyListModalProps {
  isOpen: boolean;
  onClose: () => void;
  vocabList: VocabItem[];
  favoriteIds: string[];
  learnedIds: string[];
  onSelectWord: (word: VocabItem) => void;
  onToggleFavorite: (id: string) => void;
  onToggleLearned: (id: string) => void;
}

export const VocabularyListModal: React.FC<VocabularyListModalProps> = ({
  isOpen,
  onClose,
  vocabList,
  favoriteIds,
  learnedIds,
  onSelectWord,
  onToggleFavorite,
  onToggleLearned,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<CategoryKey>('todas');
  const [filterType, setFilterType] = useState<'all' | 'favorites' | 'learned'>('all');

  // Fecha com Esc e trava a rolagem do fundo enquanto está aberta
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filtered = vocabList.filter(item => {
    // Category filter
    if (filterCategory !== 'todas' && item.categoria !== filterCategory) {
      return false;
    }
    // Type filter
    if (filterType === 'favorites' && !favoriteIds.includes(item.id)) {
      return false;
    }
    if (filterType === 'learned' && !learnedIds.includes(item.id)) {
      return false;
    }
    // Search query
    if (searchTerm.trim() !== '') {
      const raw = searchTerm.trim();
      const term = normalizeText(raw);
      return (
        item.hanzi.includes(raw) ||
        normalizeText(item.pinyin).replace(/\s+/g, '').includes(term.replace(/\s+/g, '')) ||
        normalizeText(item.traducao).includes(term)
      );
    }
    return true;
  });

  const typeFilters: { key: typeof filterType; label: string; count: number }[] = [
    { key: 'all', label: 'Todas', count: vocabList.length },
    { key: 'favorites', label: 'Favoritas', count: favoriteIds.length },
    { key: 'learned', label: 'Aprendidas', count: learnedIds.length },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex flex-col justify-end sm:justify-center sm:items-center sm:p-4"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Lista de palavras"
    >
      <div className="rise w-full sm:max-w-2xl h-[92dvh] sm:h-[85vh] bg-ink border-t sm:border border-line rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden">
        <div className="pt-2.5 flex justify-center sm:hidden" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-line-2" />
        </div>

        {/* Cabeçalho */}
        <div className="px-5 pt-3 pb-3 flex items-start justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold leading-tight">
              Palavras <span className="font-hanzi text-seal" lang="zh-CN">词</span>
            </h2>
            <p className="text-xs text-paper-3 mt-1 tabular-nums">
              {vocabList.length} no total · {learnedIds.length} aprendidas · {favoriteIds.length} favoritas
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-full border border-line text-paper-2 tap"
            aria-label="Fechar lista"
          >
            <X size={18} />
          </button>
        </div>

        {/* Busca e filtros */}
        <div className="px-5 pb-3 space-y-2.5 border-b border-line">
          <div className="relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-paper-4" />
            <input
              type="search"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Hanzi, pinyin ou português"
              className="w-full h-11 pl-11 pr-16 rounded-full bg-ink-2 border border-line text-paper placeholder:text-paper-4 text-sm focus:outline-none focus:border-gold"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-paper-3 tap"
              >
                Limpar
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-5 px-5">
            {typeFilters.map(f => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilterType(f.key)}
                className={`h-8 px-3 rounded-full border text-xs font-semibold whitespace-nowrap tap ${
                  filterType === f.key ? 'bg-paper text-ink border-paper' : 'text-paper-3 border-line'
                }`}
              >
                {f.label} <span className="opacity-60 tabular-nums">{f.count}</span>
              </button>
            ))}
            <span className="w-px h-5 bg-line mx-1 shrink-0" aria-hidden="true" />
            {CATEGORIES.map(cat => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setFilterCategory(cat.key as CategoryKey)}
                className={`h-8 px-3 rounded-full border text-xs whitespace-nowrap tap ${
                  filterCategory === cat.key ? 'border-seal text-seal bg-seal-soft font-semibold' : 'text-paper-3 border-line'
                }`}
              >
                {cat.icone} {cat.nome}
              </button>
            ))}
          </div>
        </div>

        {/* Lista */}
        <div className="flex-1 overflow-y-auto px-3 py-2">
          {filtered.length === 0 ? (
            <div className="text-center py-16 text-paper-4 text-sm">Nenhuma palavra com esses filtros.</div>
          ) : (
            <ul className="divide-y divide-line">
              {filtered.map(item => {
                const isFav = favoriteIds.includes(item.id);
                const isLrn = learnedIds.includes(item.id);

                return (
                  <li key={item.id} className="flex items-center gap-2 py-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectWord(item);
                        onClose();
                      }}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left px-2 py-1.5 rounded-xl tap"
                      aria-label={`Estudar ${item.hanzi}, ${item.traducao}`}
                    >
                      <span className="font-hanzi text-[24px] font-bold text-paper min-w-[2.2em] whitespace-nowrap shrink-0 leading-none" lang="zh-CN">
                        {item.hanzi}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-pinyin text-[13px] font-semibold text-paper-2 truncate">{item.pinyin}</span>
                        <span className="block text-[13px] text-paper-3 leading-tight truncate">
                          {item.icone} {item.traducao}
                        </span>
                      </span>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => mandarinAudio.speak(item.hanzi, 1.0)}
                        className="w-9 h-9 flex items-center justify-center rounded-full text-paper-2 tap"
                        aria-label={`Ouvir ${item.hanzi}`}
                      >
                        <Volume2 size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(item.id)}
                        className={`w-9 h-9 flex items-center justify-center rounded-full tap ${isFav ? 'text-gold' : 'text-paper-4'}`}
                        aria-pressed={isFav}
                        aria-label="Favoritar"
                      >
                        <Star size={16} fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleLearned(item.id)}
                        className={`w-9 h-9 flex items-center justify-center rounded-full tap ${
                          isLrn ? 'text-ink bg-jade' : 'text-paper-4 border border-line'
                        }`}
                        aria-pressed={isLrn}
                        aria-label="Marcar como aprendida"
                      >
                        <Check size={15} strokeWidth={2.75} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
