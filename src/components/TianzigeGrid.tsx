import React, { useRef, useState, useEffect } from 'react';
import { PenLine, Eye, EyeOff, RotateCcw } from 'lucide-react';

interface TianzigeGridProps {
  hanzi: string;
  pinyin?: string;
  gridType?: 'tian' | 'mi';
  showHanziGuide?: boolean;
  onToggleGuide?: () => void;
  interactiveWriting?: boolean;
  className?: string;
}

export const TianzigeGrid: React.FC<TianzigeGridProps> = ({
  hanzi,
  gridType = 'mi',
  showHanziGuide = true,
  onToggleGuide,
  interactiveWriting = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [activeWritingMode, setActiveWritingMode] = useState(interactiveWriting);
  const [internalGuideVisible, setInternalGuideVisible] = useState(showHanziGuide);

  useEffect(() => {
    setInternalGuideVisible(showHanziGuide);
  }, [showHanziGuide]);

  // Adjust canvas size to match container
  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#E3B04B'; // traço dourado: contrasta com o Hanzi cor de papel e a grade vermelha
      ctx.lineWidth = 4;
    }
  };

  useEffect(() => {
    if (activeWritingMode) {
      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);
      return () => window.removeEventListener('resize', resizeCanvas);
    }
  }, [activeWritingMode, hanzi]);

  // Clear canvas whenever hanzi changes
  useEffect(() => {
    clearCanvas();
  }, [hanzi]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasDrawn(false);
    }
  };

  // Drawing event handlers for touch and stylus (S-Pen)
  const getCoordinates = (e: React.PointerEvent | React.TouchEvent | React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if ('touches' in e && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    } else if ('clientX' in e) {
      return {
        x: (e as React.MouseEvent).clientX - rect.left,
        y: (e as React.MouseEvent).clientY - rect.top,
      };
    }
    return { x: 0, y: 0 };
  };

  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeWritingMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    setHasDrawn(true);
    const { x, y } = getCoordinates(e);
    
    // S-Pen / stylus pressure support
    const pressure = e.pressure && e.pressure > 0 ? e.pressure : 0.5;
    ctx.lineWidth = Math.max(2, Math.min(8, pressure * 8));

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !activeWritingMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (e.cancelable) {
      e.preventDefault();
    }

    const { x, y } = getCoordinates(e);

    // Adjust stroke width based on S-Pen pressure dynamically
    if (e.pressure && e.pressure > 0) {
      ctx.lineWidth = Math.max(2, Math.min(8, e.pressure * 8));
    }

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const GRID = '#E5483B';

  return (
    <div className={`flex flex-col items-center justify-center relative select-none ${className}`}>
      {/* Grade de caligrafia: linhas vermelhas como no papel de treino tradicional */}
      <div
        ref={containerRef}
        className="relative w-[min(70vw,250px)] h-[min(70vw,250px)] sm:w-[280px] sm:h-[280px] landscape:w-[min(42vh,220px)] landscape:h-[min(42vh,220px)] short:w-[min(40vh,200px)] short:h-[min(40vh,200px)] bg-ink rounded-[4px] overflow-hidden flex items-center justify-center"
        style={{ aspectRatio: '1 / 1', boxShadow: `inset 0 0 0 2px ${GRID}99` }}
      >
        <svg className="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
          {gridType === 'mi' && (
            <>
              <line x1="0" y1="0" x2="100%" y2="100%" stroke={GRID} strokeOpacity="0.28" strokeWidth="1" strokeDasharray="5 5" />
              <line x1="100%" y1="0" x2="0" y2="100%" stroke={GRID} strokeOpacity="0.28" strokeWidth="1" strokeDasharray="5 5" />
            </>
          )}
          <line x1="50%" y1="0" x2="50%" y2="100%" stroke={GRID} strokeOpacity="0.42" strokeWidth="1" strokeDasharray="6 5" />
          <line x1="0" y1="50%" x2="100%" y2="50%" stroke={GRID} strokeOpacity="0.42" strokeWidth="1" strokeDasharray="6 5" />
        </svg>

        {/* Hanzi gigante */}
        <div
          lang="zh-CN"
          className={`font-hanzi font-bold select-none leading-none text-center whitespace-nowrap flex items-center justify-center transition-opacity duration-150 z-10 px-1 ${
            internalGuideVisible ? 'opacity-100 text-paper' : 'opacity-[0.07] text-paper'
          }`}
          style={{
            fontSize:
              hanzi.length === 1
                ? 'clamp(4.5rem, min(44vw, 26vh), 9rem)'
                : hanzi.length === 2
                ? 'clamp(2.6rem, min(26vw, 15vh), 5.2rem)'
                : 'clamp(1.8rem, min(18vw, 11vh), 3.4rem)',
            letterSpacing: hanzi.length > 1 ? '-0.02em' : 'normal',
          }}
          aria-label={`Caractere Hanzi ${hanzi}`}
        >
          {hanzi}
        </div>

        {/* Canvas de traçado (dedo ou S-Pen) */}
        {activeWritingMode && (
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full z-20 touch-none cursor-crosshair"
            onPointerDown={startDrawing}
            onPointerMove={draw}
            onPointerUp={stopDrawing}
            onPointerCancel={stopDrawing}
          />
        )}

        <span
          className="absolute top-1.5 left-2 font-hanzi text-[11px] text-seal/70 pointer-events-none"
          lang="zh-CN"
          aria-hidden="true"
        >
          {gridType === 'mi' ? '米字格' : '田字格'}
        </span>
      </div>

      {/* Ferramentas de escrita */}
      <div className="mt-3 short:mt-2 flex items-center justify-center gap-1.5 max-w-full">
        <button
          type="button"
          onClick={() => {
            setActiveWritingMode(!activeWritingMode);
            if (!activeWritingMode) {
              setTimeout(resizeCanvas, 50);
            }
          }}
          className={`h-9 flex items-center gap-1.5 px-3.5 rounded-full text-xs font-semibold border tap ${
            activeWritingMode ? 'bg-gold text-ink border-gold' : 'bg-transparent text-paper-2 border-line-2'
          }`}
          aria-pressed={activeWritingMode}
          aria-label={activeWritingMode ? 'Desativar escrita na tela' : 'Ativar escrita com dedo ou S-Pen'}
        >
          <PenLine size={14} />
          <span>{activeWritingMode ? 'Escrevendo' : 'Traçar'}</span>
        </button>

        {activeWritingMode && (
          <button
            type="button"
            onClick={clearCanvas}
            disabled={!hasDrawn}
            className={`h-9 flex items-center gap-1.5 px-3 rounded-full text-xs border tap ${
              hasDrawn ? 'text-paper-2 border-line-2' : 'text-paper-4 border-line opacity-60'
            }`}
            aria-label="Limpar traço"
          >
            <RotateCcw size={14} />
            <span>Limpar</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            const next = !internalGuideVisible;
            setInternalGuideVisible(next);
            if (onToggleGuide) onToggleGuide();
          }}
          className={`h-9 flex items-center gap-1.5 px-3 rounded-full text-xs border tap ${
            internalGuideVisible ? 'text-paper-2 border-line-2' : 'text-gold border-gold/50'
          }`}
          aria-pressed={!internalGuideVisible}
          aria-label={internalGuideVisible ? 'Ocultar guia para escrever de memória' : 'Mostrar guia'}
          title="Oculte para praticar de memória"
        >
          {internalGuideVisible ? <Eye size={14} /> : <EyeOff size={14} />}
          <span>{internalGuideVisible ? 'Guia' : 'De memória'}</span>
        </button>
      </div>
    </div>
  );
};
