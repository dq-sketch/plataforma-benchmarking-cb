import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { conferirDados } from '../scripts/conferir-dados';
import { base2026 } from '../src/data/base';
import type { BaseReferencia } from '../src/data/tipos';

const md = readFileSync('docs/fonte/topico-3.6-benchmarking-confina-brasil-2026.md', 'utf-8');

function copia(): BaseReferencia {
  return structuredClone(base2026);
}

describe('conferirDados', () => {
  it('base real contra relatório real: nenhuma divergência', () => {
    expect(conferirDados(md, base2026)).toEqual([]);
  });

  it('detecta número alterado na amostra', () => {
    const b = copia();
    b.amostra.machos.gmd!.mediana = 1.7;
    const d = conferirDados(md, b);
    expect(d.length).toBeGreaterThanOrEqual(1);
    expect(d.some((m) => m.includes('Tabela 20') && m.includes('GMD'))).toBe(true);
    expect(d.some((m) => m.includes('relatório 1.6 ≠ JSON 1.7'))).toBe(true);
  });

  it('detecta marca de amostra reduzida alterada', () => {
    const b = copia();
    b.estados.femeas.ES!.rc!.amostraReduzida = false;
    const d = conferirDados(md, b);
    expect(d.length).toBeGreaterThanOrEqual(1);
    expect(d.some((m) => m.includes('Tabela 23') && m.includes('ES'))).toBe(true);
  });

  it('detecta amostra reduzida marcada onde o relatório não marca', () => {
    const b = copia();
    b.estados.machos.MT!.eb!.amostraReduzida = true;
    expect(conferirDados(md, b).some((m) => m.includes('Tabela 22') && m.includes('MT'))).toBe(true);
  });

  it('detecta null virando valor (célula "-" do relatório)', () => {
    const b = copia();
    b.estados.machos.PR!.cms = { valor: 10.5, amostraReduzida: false };
    const d = conferirDados(md, b);
    expect(d.some((m) => m.includes('Tabela 22') && m.includes('PR') && m.includes('CMS'))).toBe(true);
  });

  it('detecta valor virando null', () => {
    const b = copia();
    b.estados.custos.MT!.diaria = { valor: null, amostraReduzida: false };
    expect(conferirDados(md, b).some((m) => m.includes('Figura 60') && m.includes('MT'))).toBe(true);
  });

  it('detecta estado ausente no JSON', () => {
    const b = copia();
    delete b.estados.machos.TO;
    expect(conferirDados(md, b).some((m) => m.includes('Tabela 22') && m.includes('TO'))).toBe(true);
  });

  it('detecta estado a mais no JSON (divergência no outro sentido)', () => {
    const b = copia();
    b.estados.femeas.XX = structuredClone(b.estados.femeas.BA!);
    expect(conferirDados(md, b).some((m) => m.includes('Tabela 23') && m.includes('XX'))).toBe(true);
  });

  it('detecta indicador a mais no JSON que o relatório não tem', () => {
    const b = copia();
    b.estados.machos.BA!.ca = { valor: 6.6, amostraReduzida: false };
    expect(conferirDados(md, b).some((m) => m.includes('Tabela 22') && m.includes('BA'))).toBe(true);
  });

  it('detecta estatística a mais na amostra', () => {
    const b = copia();
    b.amostra.machos.diaria = { ...base2026.amostra.unica.diaria! };
    expect(conferirDados(md, b).length).toBeGreaterThanOrEqual(1);
  });

  it('detecta estatística ausente na amostra', () => {
    const b = copia();
    delete b.amostra.unica.custo_arroba;
    expect(conferirDados(md, b).some((m) => m.includes('Tabela 29'))).toBe(true);
  });

  it('detecta q1/q3/n preenchidos (nunca inventar estatística)', () => {
    const b = copia();
    b.amostra.femeas.gmd!.q1 = 1.1;
    expect(conferirDados(md, b).length).toBeGreaterThanOrEqual(1);
    const c = copia();
    c.amostra.unica.diaria!.n = 100;
    expect(conferirDados(md, c).length).toBeGreaterThanOrEqual(1);
  });

  it('detecta média geral alterada, incluindo a diária 14,67', () => {
    const b = copia();
    b.mediaGeralEstados.custos.diaria = 14.44;
    const d = conferirDados(md, b);
    expect(d.some((m) => m.includes('Figura 60') && m.includes('Geral') && m.includes('14.67'))).toBe(true);
    const c = copia();
    c.mediaGeralEstados.machos.peso_entrada = 380;
    expect(conferirDados(md, c).some((m) => m.includes('Tabela 22') && m.includes('Geral'))).toBe(true);
  });

  it('detecta depreciação alterada', () => {
    const b = copia();
    b.depreciacao.inclui = 2.53;
    expect(conferirDados(md, b).some((m) => m.includes('depreciação'))).toBe(true);
  });

  it('detecta diária da amostra única alterada para 14,67', () => {
    const b = copia();
    b.amostra.unica.diaria!.media = 14.67;
    expect(conferirDados(md, b).some((m) => m.includes('Tabela 29') && m.includes('14.44'))).toBe(true);
  });
});

describe('linha "Geral" dos estados', () => {
  it('coincide com a média da amostra do mesmo grupo e indicador (exceto diária)', () => {
    for (const grupo of ['machos', 'femeas'] as const) {
      for (const [id, geral] of Object.entries(base2026.mediaGeralEstados[grupo])) {
        expect(geral, `${grupo}/${id}`).toBe(base2026.amostra[grupo][id as keyof typeof base2026.amostra.machos]?.media);
      }
    }
    expect(base2026.mediaGeralEstados.custos.custo_nutricional).toBe(base2026.amostra.unica.custo_nutricional?.media);
    expect(base2026.mediaGeralEstados.custos.custo_operacional).toBe(base2026.amostra.unica.custo_operacional?.media);
  });

  it('diária: Figura 60 (14,67) difere de propósito da Tabela 29 (14,44)', () => {
    expect(base2026.mediaGeralEstados.custos.diaria).toBe(14.67);
    expect(base2026.amostra.unica.diaria?.media).toBe(14.44);
    expect(md).toContain('| **Geral** | **12,50** | **2,17** | **14,67** |');
    expect(md).toContain('| Diária (R$/cab./dia) | 10,54 | 14,44 | 14,30 | 21,00 |');
  });
});
