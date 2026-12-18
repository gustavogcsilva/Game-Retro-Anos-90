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
  resetToken?: number;
  powerCharges?: number;
}

interface TouchButtonProps {
  control: VirtualControlKey;
  label: string;
  sublabel?: string;
  ariaLabel: string;
  disabled?: boolean;
  resetToken?: number;
  className: string;
  activeClassName: string;
}

function TouchActionButton({
  control,
  label,
  sublabel,
  ariaLabel,
  disabled = false,
  resetToken = 0,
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
    release();
  }, [resetToken, release]);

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
      // Alguns navegadores móveis ignoram pointerCapture em eventos sintéticos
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
        <span className="mt-0.5 font-pixel text-[6px] opacity-85 sm:text-[7px]">
          {sublabel}
        </span>
      )}
    </button>
  );
}

export function MobileControls({
  variant = 'docked',
  disabled = false,
  resetToken = 0,
  powerCharges = 0,
}: MobileControlsProps) {
  useEffect(() => {
    resetVirtualInput();
  }, [resetToken]);

  useEffect(() => {
    const handleBlur = () => resetVirtualInput();
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
      resetVirtualInput();
    };
  }, []);

  const hasPower = powerCharges > 0;

  if (variant === 'overlay') {
    return (
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-3 pb-2.5 pt-1"
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* D-Pad compacto 4 direções (Cima/Olhar, Baixo/Entrar, Esquerda, Direita) */}
        <div className="pointer-events-auto grid grid-cols-3 grid-rows-2 gap-1.5">
          <div />
          <TouchActionButton
            control="up"
            label="▲"
            ariaLabel="Olhar para cima"
            disabled={disabled}
            resetToken={resetToken}
            className="h-11 w-12 rounded-lg border-2 border-cyan-400/70 bg-zinc-900/70 text-xs text-cyan-200 backdrop-blur-[2px]"
            activeClassName="border-cyan-200 bg-cyan-400/85 text-zinc-950 scale-95"
          />
          <div />

          <TouchActionButton
            control="left"
            label="◀"
            ariaLabel="Mover para esquerda"
            disabled={disabled}
            resetToken={resetToken}
            className="h-12 w-12 rounded-lg border-2 border-zinc-400/70 bg-zinc-900/70 text-sm text-zinc-100 backdrop-blur-[2px]"
            activeClassName="border-amber-300 bg-amber-400/85 text-zinc-950 scale-95"
          />
          <TouchActionButton
            control="down"
            label="▼"
            ariaLabel="Abaixar ou entrar na Kombi"
            disabled={disabled}
            resetToken={resetToken}
            className="h-12 w-12 rounded-lg border-2 border-zinc-400/70 bg-zinc-900/70 text-xs text-zinc-200 backdrop-blur-[2px]"
            activeClassName="border-amber-300 bg-amber-400/85 text-zinc-950 scale-95"
          />
          <TouchActionButton
            control="right"
            label="▶"
            ariaLabel="Mover para direita"
            disabled={disabled}
            resetToken={resetToken}
            className="h-12 w-12 rounded-lg border-2 border-zinc-400/70 bg-zinc-900/70 text-sm text-zinc-100 backdrop-blur-[2px]"
            activeClassName="border-amber-300 bg-amber-400/85 text-zinc-950 scale-95"
          />
        </div>

        {/* Botões de Ação: Poder + Pular */}
        <div className="pointer-events-auto flex items-end gap-2.5">
          <TouchActionButton
            control="power"
            label="⚡"
            sublabel={hasPower ? `${powerCharges}` : 'PODER'}
            ariaLabel="Disparar poder especial"
            disabled={disabled}
            resetToken={resetToken}
            className={
              hasPower
                ? 'h-14 w-16 rounded-full border-2 border-pink-300 bg-pink-500/85 text-sm text-white shadow-lg backdrop-blur-[2px]'
                : 'h-14 w-16 rounded-full border-2 border-zinc-600 bg-zinc-900/70 text-sm text-zinc-400 backdrop-blur-[2px]'
            }
            activeClassName="border-white bg-pink-400 text-zinc-950 scale-95"
          />
          <TouchActionButton
            control="jump"
            label="A"
            sublabel="PULAR"
            ariaLabel="Pular"
            disabled={disabled}
            resetToken={resetToken}
            className="h-16 w-18 rounded-full border-2 border-amber-300/90 bg-amber-400/85 text-base text-zinc-950 shadow-lg backdrop-blur-[2px]"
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
      className="flex w-full shrink-0 items-center justify-between gap-2 border-t-2 border-zinc-800 bg-zinc-950 px-3 py-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5"
    >
      {/* D-Pad 4 direções compacto (cabe perfeitamente em h-dvh sem estourar) */}
      <div className="grid grid-cols-3 grid-rows-2 gap-1.5">
        <div />
        <TouchActionButton
          control="up"
          label="▲"
          sublabel="OLHAR"
          ariaLabel="Olhar para cima"
          disabled={disabled}
          resetToken={resetToken}
          className="h-12 w-14 rounded-lg border-2 border-cyan-500/70 bg-zinc-900 text-xs text-cyan-200 shadow-[0_3px_0_0_#09090b]"
          activeClassName="border-cyan-200 bg-cyan-400 text-zinc-950 translate-y-0.5 shadow-none"
        />
        <div />

        <TouchActionButton
          control="left"
          label="◀"
          sublabel="ESQ"
          ariaLabel="Mover para esquerda"
          disabled={disabled}
          resetToken={resetToken}
          className="h-14 w-14 rounded-lg border-2 border-zinc-600 bg-zinc-900 text-base text-zinc-100 shadow-[0_3px_0_0_#09090b]"
          activeClassName="border-amber-300 bg-amber-400 text-zinc-950 translate-y-0.5 shadow-none"
        />
        <TouchActionButton
          control="down"
          label="▼"
          sublabel="ENTRAR"
          ariaLabel="Abaixar ou entrar na Kombi"
          disabled={disabled}
          resetToken={resetToken}
          className="h-14 w-14 rounded-lg border-2 border-zinc-600 bg-zinc-900 text-sm text-zinc-200 shadow-[0_3px_0_0_#09090b]"
          activeClassName="border-amber-300 bg-amber-400 text-zinc-950 translate-y-0.5 shadow-none"
        />
        <TouchActionButton
          control="right"
          label="▶"
          sublabel="DIR"
          ariaLabel="Mover para direita"
          disabled={disabled}
          resetToken={resetToken}
          className="h-14 w-14 rounded-lg border-2 border-zinc-600 bg-zinc-900 text-base text-zinc-100 shadow-[0_3px_0_0_#09090b]"
          activeClassName="border-amber-300 bg-amber-400 text-zinc-950 translate-y-0.5 shadow-none"
        />
      </div>

      {/* Ações: PODER + PULAR */}
      <div className="flex items-center gap-2.5">
        <TouchActionButton
          control="power"
          label="PODER"
          sublabel={hasPower ? `⚡ ${powerCharges}` : '0'}
          ariaLabel="Disparar poder especial"
          disabled={disabled}
          resetToken={resetToken}
          className={
            hasPower
              ? 'h-16 w-18 rounded-full border-4 border-pink-200 bg-pink-500 text-[9px] text-white shadow-[0_4px_0_0_#831843]'
              : 'h-16 w-18 rounded-full border-2 border-zinc-700 bg-zinc-900 text-[9px] text-zinc-400 shadow-[0_3px_0_0_#09090b]'
          }
          activeClassName="border-white bg-pink-400 text-zinc-950 translate-y-0.5 shadow-none"
        />

        <TouchActionButton
          control="jump"
          label="PULAR"
          sublabel="SEGURE"
          ariaLabel="Pular"
          disabled={disabled}
          resetToken={resetToken}
          className="h-18 w-20 rounded-full border-4 border-amber-200 bg-amber-400 text-[10px] text-zinc-950 shadow-[0_4px_0_0_#78350f]"
          activeClassName="border-yellow-100 bg-yellow-300 translate-y-0.5 shadow-none"
        />
      </div>
    </section>
  );
}
