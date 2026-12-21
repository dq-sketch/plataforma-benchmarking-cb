import { describe, expect, it } from 'vitest';
import { AMOSTRA_2026 } from '../src/data/amostra';
import { DESTAQUES } from '../src/data/destaques';
import { base2026 } from '../src/data/base';
import { formatarNumero } from '../src/lib/formato';

const porId = (id: string) => {
  const d = DESTAQUES.find((x) => x.id === id);
  if (!d) throw new Error(`destaque ausente: ${id}`);
  return d;
};
const soma = (campo: 'inLoco' | 'remoto' | 'total') =>
  AMOSTRA_2026.porEstado.reduce((s, l) => s + l[campo], 0);

describe('AMOSTRA_2026 (Tabela 1, p. 16)', () => {
  it('tem 17 estados e totais coerentes com o relatório', () => {
    expect(AMOSTRA_2026.porEstado).toHaveLength(17);
    expect(AMOSTRA_2026.estados).toBe(17);
    expect(soma('total')).toBe(160);
    expect(soma('inLoco')).toBe(128);
    expect(soma('remoto')).toBe(32);
    expect(AMOSTRA_2026.propriedades).toBe(160);
    expect(AMOSTRA_2026.inLoco).toBe(128);
    expect(AMOSTRA_2026.remoto).toBe(32);
  });
  it('total = in loco + remoto em cada linha, sem UF repetida', () => {
    for (const l of AMOSTRA_2026.porEstado) expect(l.total).toBe(l.inLoco + l.remoto);
    expect(new Set(AMOSTRA_2026.porEstado.map((l) => l.uf)).size).toBe(17);
  });
});

describe('DESTAQUES', () => {
  it('tem 6 itens com ids únicos, na ordem fixa', () => {
    expect(DESTAQUES.map((d) => d.id)).toEqual([
      'amostra',
      'gmd',
      'eficiencia_biologica',
      'rendimento',
      'custo_arroba',
      'diaria',
    ]);
    expect(new Set(DESTAQUES.map((d) => d.id)).size).toBe(6);
  });
  it('valores vêm de base2026, formatados com as casas do relatório', () => {
    const m = base2026.amostra.machos;
    const u = base2026.amostra.unica;
    expect(porId('gmd').valor).toBe(formatarNumero(m.gmd!.media!, 1));
    expect(porId('gmd').valor).toBe('1,6');
    expect(porId('eficiencia_biologica').valor).toBe(formatarNumero(m.eb!.media!, 1));
    expect(porId('eficiencia_biologica').valor).toBe('147,3');
    expect(porId('rendimento').valor).toBe(formatarNumero(m.rc!.media!, 1));
    expect(porId('rendimento').valor).toBe('55,8');
    expect(porId('custo_arroba').valor).toBe(formatarNumero(u.custo_arroba!.media!, 2));
    expect(porId('custo_arroba').valor).toBe('211,65');
    expect(porId('diaria').valor).toBe(formatarNumero(u.diaria!.media!, 2));
    expect(porId('diaria').valor).toBe('14,44');
  });
  it('o primeiro destaque é a amostra: 160 propriedades em 17 estados', () => {
    expect(DESTAQUES[0].valor).toBe('160');
    expect(DESTAQUES[0].legenda).toBe('propriedades em 17 estados');
    expect(DESTAQUES[0].origem).toBe('Tabela 1');
  });
  it('machos nunca misturados e origens corretas', () => {
    for (const id of ['gmd', 'eficiencia_biologica', 'rendimento']) {
      expect(porId(id).legenda).toContain('machos');
    }
    expect(porId('gmd').origem).toBe('Tabela 20');
    expect(DESTAQUES.every((d) => ['Tabela 1', 'Tabela 20', 'Tabela 29'].includes(d.origem))).toBe(true);
  });
  it('as legendas de custo dizem o que o relatório diz: arroba com custos nutricional e operacional (tópico 3.6, Tabela 24) e diária por cabeça por dia', () => {
    expect(porId('custo_arroba').legenda).toBe('custo por arroba produzida (nutricional + operacional)');
    expect(porId('diaria').legenda).toBe('diária média por cabeça por dia');
  });

  it('legendas sem "GCM" nem "n ="', () => {
    for (const d of DESTAQUES) {
      expect(d.legenda).not.toMatch(/GCM/);
      expect(d.legenda).not.toMatch(/n =/);
    }
  });
});
