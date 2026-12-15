import { describe, expect, it } from 'vitest';
import {
  BAND_MEMBERS,
  BAND_MEMBER_LIST,
  type BandMemberId,
} from '../characters';
import {
  DEFAULT_SPAWN_POINT,
  INITIAL_LIVES,
  INVULNERABILITY_DURATION_MS,
  MAX_LIVES,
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
    const before = rules.checkCheckpoint(1200, 1455, 316);
    expect(before.activatedNow).toBe(false);
    expect(before.checkpointActivated).toBe(false);

    // Ao cruzar checkpointX ativa exatamente uma vez
    const onCross = rules.checkCheckpoint(1455, 1455, 316);
    expect(onCross.activatedNow).toBe(true);
    expect(onCross.checkpointActivated).toBe(true);
    expect(onCross.respawnPoint).toEqual({ x: 1455, y: 316 });
    expect(rules.getRespawnPoint()).toEqual({ x: 1455, y: 316 });

    // Cruzar novamente não dispara ativação duplicada
    const again = rules.checkCheckpoint(1600, 1455, 316);
    expect(again.activatedNow).toBe(false);
    expect(again.checkpointActivated).toBe(true);
  });

  it('reseta completamente o checkpoint e vidas ao chamar resetFull()', () => {
    const rules = new StageRulesManager();
    rules.checkCheckpoint(1500, 1455, 316);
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

    // Verifica vantagens distintas prometidas no design
    expect(BAND_MEMBERS.bento.stats.maxSpeedX).toBeGreaterThan(BAND_MEMBERS.dinho.stats.maxSpeedX);
    expect(BAND_MEMBERS.julio.stats.jumpVelocity).toBeLessThan(
      BAND_MEMBERS.dinho.stats.jumpVelocity
    );
    expect(BAND_MEMBERS.samuel.stats.dragX).toBeGreaterThan(BAND_MEMBERS.dinho.stats.dragX);
    expect(BAND_MEMBERS.sergio.stats.scoreMultiplier).toBe(1.5);
  });
});
