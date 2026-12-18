import { describe, expect, it } from 'vitest';
import {
  BAND_MEMBERS,
  BAND_MEMBER_LIST,
  STANDARD_DRAG_X,
  STANDARD_JUMP_VELOCITY,
  STANDARD_MAX_SPEED_X,
  STANDARD_SCORE_MULTIPLIER,
  type BandMemberId,
} from '../characters';
import {
  CHARGES_PER_POWER_TAPE,
  DEFAULT_SPAWN_POINT,
  INITIAL_LIVES,
  INVULNERABILITY_DURATION_MS,
  MAX_LIVES,
  MAX_POWER_CHARGES,
  StageRulesManager,
} from '../gameRules';

describe('Sistema de Vidas (Fitas K7) e Invulnerabilidade', () => {
  it('inicia com 3 vidas e sem invulnerabilidade ativa', () => {
    const rules = new StageRulesManager();
    expect(rules.getLives()).toBe(INITIAL_LIVES);
    expect(rules.getLives()).toBe(3);
    expect(rules.isInvulnerable(1000)).toBe(false);
  });

  it('perde 1 vida ao tomar dano e impede dano duplicado durante a invulnerabilidade de 1.5s', () => {
    const rules = new StageRulesManager();

    const firstHit = rules.takeDamage(1000);
    expect(firstHit.damaged).toBe(true);
    expect(firstHit.isGameOver).toBe(false);
    expect(firstHit.lives).toBe(2);
    expect(rules.isInvulnerable(1500)).toBe(true);

    // Dano dentro da janela de 1500ms deve ser ignorado
    const ignoredHit = rules.takeDamage(2000);
    expect(ignoredHit.damaged).toBe(false);
    expect(ignoredHit.lives).toBe(2);

    // Após 1500ms volta a sofrer dano normalmente
    const secondHit = rules.takeDamage(1000 + INVULNERABILITY_DURATION_MS + 10);
    expect(secondHit.damaged).toBe(true);
    expect(secondHit.lives).toBe(1);
    expect(secondHit.isGameOver).toBe(false);

    // Última vida leva a Game Over
    const lethalHit = rules.takeDamage(5000);
    expect(lethalHit.damaged).toBe(true);
    expect(lethalHit.lives).toBe(0);
    expect(lethalHit.isGameOver).toBe(true);
  });

  it('concede +1 vida extra ao coletar 10 Fitas K7 douradas e respeita o limite máximo de 5 vidas', () => {
    const rules = new StageRulesManager();

    for (let i = 1; i <= 9; i += 1) {
      const res = rules.collectTape(1.0);
      expect(res.gainedExtraLife).toBe(false);
      expect(res.lives).toBe(3);
    }

    // 10ª fita concede +1 vida (3 -> 4)
    const tenth = rules.collectTape(1.0);
    expect(tenth.tapesCollected).toBe(10);
    expect(tenth.gainedExtraLife).toBe(true);
    expect(tenth.lives).toBe(4);
    expect(tenth.score).toBe(1000);

    // Extra vida direta sobe para o teto (5) e não ultrapassa
    expect(rules.collectExtraLifeTape()).toEqual({ gainedExtraLife: true, lives: MAX_LIVES });
    expect(rules.collectExtraLifeTape()).toEqual({ gainedExtraLife: false, lives: MAX_LIVES });
  });
});

describe('Sistema de Checkpoint na Estrada para Santos', () => {
  it('ativa o checkpoint uma única vez ao cruzar checkpointX e retorna o respawn atualizado', () => {
    const rules = new StageRulesManager();

    expect(rules.isCheckpointActivated()).toBe(false);
    expect(rules.getRespawnPoint()).toEqual(DEFAULT_SPAWN_POINT);

    // Antes do checkpoint não ativa
    const before = rules.checkCheckpoint(1800, 2320, 508);
    expect(before.activatedNow).toBe(false);
    expect(before.checkpointActivated).toBe(false);

    // Ao cruzar checkpointX ativa exatamente uma vez
    const onCross = rules.checkCheckpoint(2320, 2320, 508);
    expect(onCross.activatedNow).toBe(true);
    expect(onCross.checkpointActivated).toBe(true);
    expect(onCross.respawnPoint).toEqual({ x: 2320, y: 508 });
    expect(rules.getRespawnPoint()).toEqual({ x: 2320, y: 508 });

    // Cruzar novamente não dispara ativação duplicada
    const again = rules.checkCheckpoint(2600, 2320, 508);
    expect(again.activatedNow).toBe(false);
    expect(again.checkpointActivated).toBe(true);
  });

  it('reseta completamente o checkpoint e vidas ao chamar resetFull()', () => {
    const rules = new StageRulesManager();
    rules.checkCheckpoint(2400, 2320, 508);
    rules.takeDamage(1000);
    rules.collectTape(1.5);

    rules.resetFull();

    expect(rules.getLives()).toBe(INITIAL_LIVES);
    expect(rules.getScore()).toBe(0);
    expect(rules.getTapesCollected()).toBe(0);
    expect(rules.isCheckpointActivated()).toBe(false);
    expect(rules.getRespawnPoint()).toEqual(DEFAULT_SPAWN_POINT);
  });
});

describe('Atributos dos 5 Integrantes dos Mamonas Assassinas', () => {
  it('define todos os 5 integrantes com configurações e multiplicadores válidos', () => {
    const expectedIds: BandMemberId[] = ['dinho', 'bento', 'julio', 'samuel', 'sergio'];

    expect(BAND_MEMBER_LIST).toHaveLength(5);
    expectedIds.forEach((id) => {
      const member = BAND_MEMBERS[id];
      expect(member).toBeDefined();
      expect(member.id).toBe(id);
      expect(member.name.length).toBeGreaterThan(0);
      expect(member.role.length).toBeGreaterThan(0);
      expect(member.stats.maxSpeedX).toBeGreaterThan(200);
      expect(member.stats.jumpVelocity).toBeLessThan(-500);
      expect(member.stats.dragX).toBeGreaterThan(1000);
      expect(member.stats.scoreMultiplier).toBeGreaterThanOrEqual(1.0);
    });

    // Todos os 5 integrantes possuem exatamente a mesma física e altura de pulo padronizadas
    BAND_MEMBER_LIST.forEach((member) => {
      expect(member.stats.jumpVelocity).toBe(STANDARD_JUMP_VELOCITY);
      expect(member.stats.maxSpeedX).toBe(STANDARD_MAX_SPEED_X);
      expect(member.stats.dragX).toBe(STANDARD_DRAG_X);
      expect(member.stats.scoreMultiplier).toBe(STANDARD_SCORE_MULTIPLIER);
    });
  });

  it('mapeia um poder/projétil exclusivo e distinto para cada um dos 5 integrantes', () => {
    expect(BAND_MEMBERS.dinho.power.id).toBe('microphone');
    expect(BAND_MEMBERS.bento.power.id).toBe('guitar-note');
    expect(BAND_MEMBERS.julio.power.id).toBe('keytar-wave');
    expect(BAND_MEMBERS.samuel.power.id).toBe('bass-note');
    expect(BAND_MEMBERS.sergio.power.id).toBe('drumstick');
    expect(BAND_MEMBERS.sergio.power.bounces).toBe(true);

    const uniqueProjectiles = new Set(BAND_MEMBER_LIST.map((m) => m.power.id));
    expect(uniqueProjectiles.size).toBe(5);
  });
});

describe('Poder Especial (Fita de Poder) e Estágio Extra da Kombi', () => {
  it('desbloqueia e recarrega cargas pela Fita Especial até o teto e consome ao disparar', () => {
    const rules = new StageRulesManager();

    expect(rules.hasPower()).toBe(false);
    expect(rules.consumePowerCharge()).toBe(false);

    const first = rules.collectPowerTape();
    expect(first.unlocked).toBe(true);
    expect(first.charges).toBe(CHARGES_PER_POWER_TAPE);

    // Recarga adicional respeita MAX_POWER_CHARGES (8)
    rules.collectPowerTape();
    const capped = rules.collectPowerTape();
    expect(capped.charges).toBe(MAX_POWER_CHARGES);

    expect(rules.consumePowerCharge()).toBe(true);
    expect(rules.getPowerCharges()).toBe(MAX_POWER_CHARGES - 1);
  });

  it('preserva vidas, pontos, fitas, poder, checkpoint e Kombis visitadas na transição do estágio extra', () => {
    const stage1Rules = new StageRulesManager();
    stage1Rules.collectTape(1.5);
    stage1Rules.collectTape(1.5);
    stage1Rules.collectPowerTape();
    stage1Rules.checkCheckpoint(2320, 2320, 508);

    const snapshot = stage1Rules.createKombiSnapshot('sergio', 'kombi-1', {
      x: 1650,
      y: 508,
    });

    // Simula ganhos extras dentro da BonusKombiScene
    const bonusRules = new StageRulesManager();
    bonusRules.restoreFromKombiSnapshot(snapshot);
    bonusRules.collectTape(1.5);
    bonusRules.collectTape(1.5);

    const returnSnapshot = {
      ...snapshot,
      lives: bonusRules.getLives(),
      score: bonusRules.getScore(),
      tapesCollected: bonusRules.getTapesCollected(),
      powerCharges: bonusRules.getPowerCharges(),
    };

    // Restaura na Stage1Scene após sair da Kombi
    const resumedStage1 = new StageRulesManager();
    resumedStage1.restoreFromKombiSnapshot(returnSnapshot);

    expect(resumedStage1.getScore()).toBe(600);
    expect(resumedStage1.getTapesCollected()).toBe(4);
    expect(resumedStage1.getPowerCharges()).toBe(CHARGES_PER_POWER_TAPE);
    expect(resumedStage1.isCheckpointActivated()).toBe(true);
    expect(resumedStage1.hasVisitedKombi('kombi-1')).toBe(true);
    expect(resumedStage1.hasVisitedKombi('kombi-2')).toBe(false);
    expect(returnSnapshot.returnPoint).toEqual({ x: 1650, y: 508 });
  });
});
