import { useCallback, useEffect, useRef, useState } from 'react';
import {
  resetVirtualInput,
  setVirtualControl,
  type VirtualControlKey,
} from '../game/input/virtualInput';

interface MobileControlsProps {
  /** 'docked' para celular retrato (abaixo do canvas) | 'overlay' para celular paisagem */
  variant?: 'docked' | 'overlay';
  disabled?: boolean;
}

interface TouchButtonProps {
  control: VirtualControlKey;
  label: string;
  sublabel?: string;
  ariaLabel: string;
  disabled?: boolean;
  className: string;
  activeClassName: string;
}

function TouchActionButton({
  control,
  label,
  sublabel,
  ariaLabel,
  disabled = false,
  className,
  activeClassName,
}: TouchButtonProps) {
  const [pressed, setPressed] = useState(false);
  const activePointerId = useRef<number | null>(null);

  const release = useCallback(() => {
    if (activePointerId.current !== null) {
      activePointerId.current = null;
    }
    setPressed(false);
    setVirtualControl(control, false);
  }, [control]);

  useEffect(() => {
    if (disabled) {
      release();
    }
  }, [disabled, release]);

  useEffect(() => {
    return () => {
      setVirtualControl(control, false);
    };
  }, [control]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();

    activePointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Alguns navegadores móveis podem ignorar pointerCapture em eventos sintéticos
    }
    setPressed(true);
    setVirtualControl(control, true);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (activePointerId.current !== null && e.pointerId !== activePointerId.current) {
      return;
    }
    e.preventDefault();
    release();
  };

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={pressed}
      disabled={disabled}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onPointerLeave={handlePointerEnd}
      className={[
        'touch-none select-none flex flex-col items-center justify-center transition-transform active:scale-95',
        className,
        pressed ? activeClassName : '',
        disabled ? 'opacity-40 pointer-events-none' : '',
      ].join(' ')}
    >
      <span className="font-pixel leading-none">{label}</span>
      {sublabel && (
        <span className="mt-1 font-pixel text-[8px] opacity-80">{sublabel}</span>
      )}
    </button>
  );
}

export function MobileControls({
  variant = 'docked',
  disabled = false,
}: MobileControlsProps) {
  useEffect(() => {
    const handleBlur = () => resetVirtualInput();
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
      resetVirtualInput();
    };
  }, []);

  if (variant === 'overlay') {
    return (
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-3 pt-1"
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="pointer-events-auto flex items-center gap-3">
          <TouchActionButton
            control="left"
            label="◀"
            ariaLabel="Mover para esquerda"
            disabled={disabled}
            className="h-14 w-16 rounded-xl border-2 border-zinc-400/70 bg-zinc-900/70 text-lg text-zinc-100 shadow-lg backdrop-blur-[2px]"
            activeClassName="border-amber-300 bg-amber-400/85 text-zinc-950 scale-95"
          />
          <TouchActionButton
            control="right"
            label="▶"
            ariaLabel="Mover para direita"
            disabled={disabled}
            className="h-14 w-16 rounded-xl border-2 border-zinc-400/70 bg-zinc-900/70 text-lg text-zinc-100 shadow-lg backdrop-blur-[2px]"
            activeClassName="border-amber-300 bg-amber-400/85 text-zinc-950 scale-95"
          />
        </div>

        <div className="pointer-events-auto">
          <TouchActionButton
            control="jump"
            label="A"
            sublabel="PULAR"
            ariaLabel="Pular"
            disabled={disabled}
            className="h-16 w-20 rounded-full border-2 border-amber-300/90 bg-amber-400/80 text-base text-zinc-950 shadow-lg backdrop-blur-[2px]"
            activeClassName="border-yellow-100 bg-yellow-300 scale-95"
          />
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Controles virtuais touch"
      onContextMenu={(e) => e.preventDefault()}
      className="flex w-full shrink-0 items-center justify-between gap-4 border-t-2 border-zinc-800 bg-zinc-950 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      {/* D-Pad Horizontal (Esquerda / Direita) */}
      <div className="flex items-center gap-3">
        <TouchActionButton
          control="left"
          label="◀"
          sublabel="ESQ"
          ariaLabel="Mover para esquerda"
          disabled={disabled}
          className="h-16 w-16 rounded-xl border-2 border-zinc-600 bg-zinc-900 text-lg text-zinc-100 shadow-[0_4px_0_0_#09090b] sm:h-18 sm:w-20"
          activeClassName="border-amber-300 bg-amber-400 text-zinc-950 translate-y-0.5 shadow-none"
        />
        <TouchActionButton
          control="right"
          label="▶"
          sublabel="DIR"
          ariaLabel="Mover para direita"
          disabled={disabled}
          className="h-16 w-16 rounded-xl border-2 border-zinc-600 bg-zinc-900 text-lg text-zinc-100 shadow-[0_4px_0_0_#09090b] sm:h-18 sm:w-20"
          activeClassName="border-amber-300 bg-amber-400 text-zinc-950 translate-y-0.5 shadow-none"
        />
      </div>

      {/* Botão de Pulo (pulo variável ao soltar cedo ou segurar) */}
      <TouchActionButton
        control="jump"
        label="PULAR"
        sublabel="SEGURE"
        ariaLabel="Pular"
        disabled={disabled}
        className="h-20 w-24 rounded-full border-4 border-amber-200 bg-amber-400 text-xs text-zinc-950 shadow-[0_4px_0_0_#78350f]"
        activeClassName="border-yellow-100 bg-yellow-300 translate-y-0.5 shadow-none"
      />
    </section>
  );
}
