import { describe, expect, it } from 'vitest';
import { base2026 } from '../src/data/base';
import { GRUPOS_IEP } from '../src/data/iep';
import { indicadorPorId } from '../src/data/indicadores';
import { descreverDiferenca, relacionar } from '../src/lib/comparacao';
import { posicionarNosGruposIep } from '../src/lib/posicaoIep';
import { tabelaDoRelatorio } from './ajuda-relatorio';

const virgula = (n: number, casas: number) => n.toFixed(casas).replace('.', ',');

describe('src/data/iep.ts: médias dos grupos da Tabela 24 conferidas contra o relatório', () => {
  const linhas = tabelaDoRelatorio('Tabela 24');

  it('tem as três linhas do relatório, na mesma ordem (baixa, média, alta)', () => {
    expect(linhas.map((l) => l[0])).toEqual(['Eficiência baixa', 'Eficiência média', 'Eficiência alta']);
    expect(GRUPOS_IEP.map((g) => g.id)).toEqual(['baixa', 'media', 'alta']);
    expect(GRUPOS_IEP.map((g) => g.nome)).toEqual(['eficiência baixa', 'eficiência média', 'eficiência alta']);
  });

  it('GMC (1 casa), EB (1 casa) e custo por @ (2 casas) iguais, linha a linha, aos números impressos no relatório', () => {
    GRUPOS_IEP.forEach((g, i) => {
      expect([virgula(g.gmc, 1), virgula(g.eb, 1), virgula(g.custo, 2)], g.nome).toEqual(linhas[i].slice(1));
    });
  });
});

describe('posicionarNosGruposIep: a ordem factual, sem dizer em que grupo o produtor está', () => {
  it('GMC 1,15 é igual à média do grupo alto (1,2): a tolerância é a semiaberta de comparacao.ts, [ref − 0,05, ref + 0,05)', () => {
    expect(posicionarNosGruposIep(1.15, 'gmc').ordem).toBe('Mesmo valor da média publicada do grupo de eficiência alta (1,2)');
  });

  it('GMC 0,9 é "Abaixo de todas as médias de grupo" e GMC 1,3, "Acima de todas as médias de grupo"', () => {
    expect(posicionarNosGruposIep(0.9, 'gmc').ordem).toBe('Abaixo de todas as médias de grupo');
    expect(posicionarNosGruposIep(1.3, 'gmc').ordem).toBe('Acima de todas as médias de grupo');
  });

  it('EB 143,0 é igual à média do grupo médio; EB 140 fica entre alta (136,2) e média (143,0), na ordem dos números', () => {
    expect(posicionarNosGruposIep(143.0, 'eb').ordem).toBe('Mesmo valor da média publicada do grupo de eficiência média (143,0)');
    expect(posicionarNosGruposIep(140, 'eb').ordem).toBe(
      'Entre a média do grupo de eficiência alta (136,2) e a do grupo de eficiência média (143,0)',
    );
  });

  it('custo por @ 190 fica entre alta (183,39) e média (203,68); a ordem dos grupos é a dos números do indicador', () => {
    expect(posicionarNosGruposIep(190, 'custo_arroba').ordem).toBe(
      'Entre a média do grupo de eficiência alta (183,39) e a do grupo de eficiência média (203,68)',
    );
    expect(posicionarNosGruposIep(250, 'custo_arroba').ordem).toBe('Acima de todas as médias de grupo');
    expect(posicionarNosGruposIep(150, 'custo_arroba').ordem).toBe('Abaixo de todas as médias de grupo');
    expect(posicionarNosGruposIep(160, 'eb').ordem).toBe('Acima de todas as médias de grupo');
    expect(posicionarNosGruposIep(120, 'eb').ordem).toBe('Abaixo de todas as médias de grupo');
  });

  it('"igual" usa a tolerância de meia unidade da última casa do indicador (1 casa em GMC e EB, 2 no custo)', () => {
    expect(posicionarNosGruposIep(143.04, 'eb').ordem).toBe('Mesmo valor da média publicada do grupo de eficiência média (143,0)');
    expect(posicionarNosGruposIep(142.96, 'eb').ordem).toBe('Mesmo valor da média publicada do grupo de eficiência média (143,0)');
    expect(posicionarNosGruposIep(143.06, 'eb').ordem).toMatch(/^Entre /);
    expect(posicionarNosGruposIep(1.12, 'gmc').ordem).toBe('Mesmo valor da média publicada do grupo de eficiência média (1,1)');
    expect(posicionarNosGruposIep(203.68, 'custo_arroba').ordem).toBe('Mesmo valor da média publicada do grupo de eficiência média (203,68)');
    expect(posicionarNosGruposIep(203.684, 'custo_arroba').ordem).toBe('Mesmo valor da média publicada do grupo de eficiência média (203,68)');
    expect(posicionarNosGruposIep(203.69, 'custo_arroba').ordem).toMatch(/^Entre /);
  });

  it('GMC: os intervalos [ref − 0,05, ref + 0,05) são contíguos, então nunca sai "Entre"; as bordas caem no grupo de cima', () => {
    const igual = (v: number) => posicionarNosGruposIep(v, 'gmc').ordem;
    expect(igual(0.95)).toBe('Mesmo valor da média publicada do grupo de eficiência baixa (1,0)');
    expect(igual(1.0)).toBe('Mesmo valor da média publicada do grupo de eficiência baixa (1,0)');
    expect(igual(1.05)).toBe('Mesmo valor da média publicada do grupo de eficiência média (1,1)');
    expect(igual(1.1)).toBe('Mesmo valor da média publicada do grupo de eficiência média (1,1)');
    expect(igual(1.15)).toBe('Mesmo valor da média publicada do grupo de eficiência alta (1,2)');
    expect(igual(1.2)).toBe('Mesmo valor da média publicada do grupo de eficiência alta (1,2)');
    expect(igual(1.249)).toBe('Mesmo valor da média publicada do grupo de eficiência alta (1,2)');
    expect(igual(1.25)).toBe('Acima de todas as médias de grupo');
    expect(igual(0.949)).toBe('Abaixo de todas as médias de grupo');
    for (let v = 0.5; v < 2; v += 0.01) expect(igual(Math.round(v * 1000) / 1000), String(v)).not.toMatch(/^Entre /);
  });

  it('EB e custo continuam podendo sair "Entre" (as médias dos grupos ficam longe uma da outra)', () => {
    expect(posicionarNosGruposIep(139, 'eb').ordem).toMatch(/^Entre /);
    expect(posicionarNosGruposIep(193, 'custo_arroba').ordem).toMatch(/^Entre /);
  });

  it('coerência com a frase da página: valor igual à média da amostra (descreverDiferenca) nunca contradiz a ordem do IEP', () => {
    // Quando a frase da página diz "Igual à média" a ordem do IEP é uma relação com as médias dos grupos, nunca "igual à média"
    // da amostra; e as duas usam a mesma regra (`relacionar`): um valor "igual" ao grupo está a menos de meia unidade dele.
    for (const ind of ['gmc', 'eb', 'custo_arroba'] as const) {
      const indicador = indicadorPorId(ind);
      const est = base2026.amostra[ind === 'custo_arroba' ? 'unica' : 'machos'][ind]!;
      for (const v of [est.media!, est.mediana!, est.min!, est.max!, est.media! + 0.04, est.media! - 0.04]) {
        const dif = descreverDiferenca(v, est.media, indicador.casas);
        const ordem = posicionarNosGruposIep(v, ind).ordem;
        for (const g of GRUPOS_IEP) {
          const campo = ind === 'custo_arroba' ? g.custo : ind === 'gmc' ? g.gmc : g.eb;
          const igualAoGrupo = ordem.startsWith(`Mesmo valor da média publicada do grupo de ${g.nome} `);
          expect(igualAoGrupo, `${ind} ${v} ${g.nome}`).toBe(relacionar(v, campo, indicador.casas) === 'igual');
        }
        // Se o valor é igual à média da amostra pela regra da página, o texto diz "Igual à média" e a ordem fala só de grupos
        if (dif?.relacao === 'igual') expect(ordem).not.toMatch(/amostra/);
      }
    }
  });

  it('as marcas trazem as três médias do indicador, com rótulo "grupo baixa/média/alta"', () => {
    expect(posicionarNosGruposIep(1.1, 'gmc').marcas.map((m) => [m.rotulo, m.valor])).toEqual([
      ['grupo baixa', 1.0],
      ['grupo média', 1.1],
      ['grupo alta', 1.2],
    ]);
    expect(posicionarNosGruposIep(1.1, 'gmc').marcas.map((m) => m.curto)).toEqual(['baixa', 'média', 'alta']);
    expect(posicionarNosGruposIep(1.1, 'eb').marcas.map((m) => m.valor)).toEqual([156.5, 143.0, 136.2]);
    expect(posicionarNosGruposIep(1.1, 'custo_arroba').marcas.map((m) => m.valor)).toEqual([234.86, 203.68, 183.39]);
  });

  it('nunca diz em que grupo o produtor está nem fala de percentil, em nenhum valor', () => {
    const proibido = /\b(seu|sua|você|voce)\b|percentil|estimad|\bIEP\b|você está|no grupo/i;
    for (const ind of ['gmc', 'eb', 'custo_arroba'] as const) {
      for (let v = 0.5; v < 300; v += ind === 'gmc' ? 0.05 : 1.37) {
        const { ordem } = posicionarNosGruposIep(v, ind);
        expect(ordem, `${ind} ${v}`).not.toMatch(proibido);
        expect(ordem).toMatch(/^(Abaixo de todas as médias de grupo|Acima de todas as médias de grupo|Entre a média do grupo de .+ e a do grupo de .+|Mesmo valor da média publicada do grupo de .+)$/);
      }
    }
  });
});
