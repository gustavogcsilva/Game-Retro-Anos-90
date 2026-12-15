import { BAND_MEMBERS, type BandMemberId } from '../game/characters';
import { MemberAvatar } from './CharacterSelect';

interface GameHUDProps {
  score: number;
  tapesCollected: number;
  totalTapes: number;
  stageName: string;
  selectedMember: BandMemberId;
  isMusicMuted: boolean;
  isSfxMuted: boolean;
  onOpenCharacterSwitch: () => void;
  onToggleMusicMute: () => void;
  onToggleSfxMute: () => void;
  onRestart: () => void;
}

export function GameHUD({
  score,
  tapesCollected,
  totalTapes,
  stageName,
  selectedMember,
  isMusicMuted,
  isSfxMuted,
  onOpenCharacterSwitch,
  onToggleMusicMute,
  onToggleSfxMute,
  onRestart,
}: GameHUDProps) {
  const member = BAND_MEMBERS[selectedMember];

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-between gap-1.5 p-2 sm:p-3">
      {/* Placar + Integrante Atual */}
      <div className="pointer-events-auto flex items-center gap-2 border-2 border-zinc-700 bg-zinc-950/85 px-2.5 py-1 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.75)] sm:gap-3 sm:px-3 sm:py-1.5">
        <div>
          <div className="font-pixel text-[7px] text-zinc-400 sm:text-[8px]">PONTOS</div>
          <div className="font-pixel text-[11px] text-amber-300 sm:text-sm">
            {String(score).padStart(5, '0')}
          </div>
        </div>

        <div className="h-6 w-0.5 bg-zinc-800" />

        <div>
          <div className="font-pixel text-[7px] text-zinc-400 sm:text-[8px]">K7</div>
          <div className="font-pixel text-[11px] text-yellow-200 sm:text-sm">
            {tapesCollected}/{totalTapes}
          </div>
        </div>

        <div className="h-6 w-0.5 bg-zinc-800" />

        <button
          type="button"
          onClick={onOpenCharacterSwitch}
          title="Trocar integrante da banda"
          className="flex cursor-pointer items-center gap-1.5 rounded border border-zinc-700 bg-zinc-900/90 px-1.5 py-0.5 transition-colors hover:border-amber-400"
        >
          <MemberAvatar memberId={member.id} size="sm" />
          <div className="text-left">
            <div
              className="font-pixel text-[8px] leading-tight sm:text-[9px]"
              style={{ color: member.palette.cssAccent }}
            >
              {member.name}
            </div>
            <div className="font-pixel text-[6px] text-zinc-400 sm:text-[7px]">
              TROCAR ▾
            </div>
          </div>
        </button>
      </div>

      <div className="hidden border-2 border-indigo-500/60 bg-indigo-950/80 px-3 py-1.5 font-pixel text-[9px] text-indigo-200 lg:block">
        {stageName}
      </div>

      {/* Controles de áudio e reinício */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleMusicMute}
          className="cursor-pointer border-2 border-indigo-400/80 bg-zinc-900/90 px-2 py-1.5 font-pixel text-[8px] text-indigo-200 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.75)] transition-colors hover:border-amber-400 hover:text-amber-300 sm:px-2.5 sm:text-[9px]"
          title={isMusicMuted ? 'Desmutar música' : 'Mutar música'}
          aria-pressed={isMusicMuted}
        >
          {isMusicMuted ? '♫ OFF' : '♫ ON'}
        </button>

        <button
          type="button"
          onClick={onToggleSfxMute}
          className="cursor-pointer border-2 border-zinc-600 bg-zinc-900/90 px-2 py-1.5 font-pixel text-[8px] text-zinc-200 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.75)] transition-colors hover:border-amber-400 hover:text-amber-300 sm:px-2.5 sm:text-[9px]"
          title={isSfxMuted ? 'Ativar efeitos sonoros' : 'Silenciar efeitos sonoros'}
          aria-pressed={isSfxMuted}
        >
          {isSfxMuted ? 'SFX OFF' : 'SFX ON'}
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="cursor-pointer border-2 border-amber-400 bg-zinc-900/90 px-2 py-1.5 font-pixel text-[8px] text-amber-300 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.75)] transition-colors hover:bg-amber-400 hover:text-zinc-950 sm:px-2.5 sm:text-[9px]"
        >
          ↻
        </button>
      </div>
    </header>
  );
}
