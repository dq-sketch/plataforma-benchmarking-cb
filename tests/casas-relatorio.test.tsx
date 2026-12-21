import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { figurasDoCapitulo } from '../src/components/figuras/registro';
import { METRICAS_POR_ESTADO } from '../src/components/figuras/por-estado';
import { INDICADORES } from '../src/data/indicadores';
import { CAMPOS } from '../src/data/campos';
import type { Grupo, IndicadorId } from '../src/data/tipos';
import { compararComAmostra, descreverDiferenca, relacionar } from '../src/lib/comparacao';
import { ctxCom } from './ajuda-figuras';
import { casasImpressas, COLUNAS_POR_ESTADO, idDaLinha, tabelaDoRelatorio } from './ajuda-relatorio';

/**
 * Casas decimais como no relatório oficial (revisão 2, item 3): 1 casa nos indicadores técnicos, 2 nos custos.
 * A verdade aqui é o que o relatório imprime (`docs/fonte/topico-3.6-...md`), lido na hora: cada número impresso tem
 * de aparecer na tela exatamente como está escrito.
 */
const indicador = (id: IndicadorId) => INDICADORES.find((i) => i.id === id)!;
const CASAS_ESPERADAS: Record<string, number> = {
  peso_entrada: 1, peso_saida: 1, dias_cocho: 1, cms: 1, gmd: 1, gmc: 1, ca: 1, eb: 1, rc: 1,
  custo_nutricional: 2, custo_operacional: 2, diaria: 2, custo_arroba: 2,
};

// [legenda no relatório, grupo]
const TABELAS_DE_FAIXA: [string, Grupo][] = [
  ['Tabela 18', 'machos'],
  ['Tabela 19', 'femeas'],
  ['Tabela 20', 'machos'],
  ['Tabela 21', 'femeas'],
  ['Tabela 29', 'custos'],
];

describe('casas decimais: o que o relatório imprime', () => {
  it('cada indicador tem as casas esperadas em INDICADORES (1 nos técnicos, 2 nos custos) e nos campos do produtor', () => {
    for (const i of INDICADORES) expect(i.casas, i.id).toBe(CASAS_ESPERADAS[i.id]);
    for (const c of CAMPOS.filter((x) => x.grupo !== 'extras')) expect(c.casas, c.chave).toBe(CASAS_ESPERADAS[c.id]);
  });

  describe.each(TABELAS_DE_FAIXA)('%s', (legenda) => {
    it('todos os números impressos (mín., média, mediana e máx.) têm as casas do indicador', () => {
      const linhas = tabelaDoRelatorio(legenda).filter((l) => idDaLinha(l[0]));
      expect(linhas.length).toBeGreaterThan(0);
      for (const l of linhas) {
        const id = idDaLinha(l[0])!;
        for (const c of l.slice(1)) expect(casasImpressas(c), `${legenda} ${l[0]}: ${c}`).toBe(CASAS_ESPERADAS[id]);
      }
    });
  });

  it.each(['Tabela 22', 'Tabela 23'])('%s (por estado): todo número impresso tem 1 casa, como os indicadores técnicos', (legenda) => {
    for (const l of tabelaDoRelatorio(legenda)) {
      l.slice(1).forEach((c, i) => {
        if (c === '-') return;
        expect(casasImpressas(c), `${legenda} ${l[0]} ${COLUNAS_POR_ESTADO[i]}: ${c}`).toBe(CASAS_ESPERADAS[COLUNAS_POR_ESTADO[i]]);
      });
    }
  });

  it('Figura 60 e Figura 65 (custos): 2 casas em todos os números', () => {
    for (const l of tabelaDoRelatorio('Figura 60')) for (const c of l.slice(1)) expect(casasImpressas(c), c).toBe(2);
    for (const l of tabelaDoRelatorio('Figura 65')) expect(casasImpressas(l[1]), l[1]).toBe(2);
  });

  it('a tolerância da comparação é meia unidade da última casa da referência, seguindo as casas do relatório', () => {
    for (const i of INDICADORES) {
      const u = 10 ** -CASAS_ESPERADAS[i.id];
      const ref = 5;
      expect(relacionar(ref + 0.49 * u, ref, i.casas), `${i.id} dentro`).toBe('igual');
      expect(relacionar(ref - 0.49 * u, ref, i.casas), `${i.id} dentro (baixo)`).toBe('igual');
      expect(relacionar(ref + 0.5 * u, ref, i.casas), `${i.id} limite de cima`).toBe('acima');
      expect(relacionar(ref - 0.5 * u, ref, i.casas), `${i.id} limite de baixo`).toBe('igual'); // [ref − 0,5u, ref + 0,5u)
      expect(relacionar(ref - 0.51 * u, ref, i.casas), `${i.id} fora (baixo)`).toBe('abaixo');
    }
  });

  it('GMD e GMC (que a página mostrava com 2 casas): 1,64 está na média de 1,6; 1,65 já está acima; 1,55 ainda está na média', () => {
    const gmd = indicador('gmd');
    const est = { min: 1.3, media: 1.6, mediana: 1.6, max: 2.2, q1: null, q3: null, n: null };
    expect(compararComAmostra(1.64, gmd, est).relacaoMediana).toBe('igual');
    expect(compararComAmostra(1.55, gmd, est).relacaoMediana).toBe('igual');
    expect(compararComAmostra(1.65, gmd, est).relacaoMediana).toBe('acima');
    expect(compararComAmostra(1.549, gmd, est).relacaoMediana).toBe('abaixo');
    expect(descreverDiferenca(1.64, 1.6, gmd.casas)?.texto).toBe('Igual à média');
    expect(descreverDiferenca(1.65, 1.6, gmd.casas)?.texto).toBe('3% acima da média');
  });
});

describe('casas decimais: a tela mostra exatamente o que o relatório imprime', () => {
  const indices = figurasDoCapitulo('indices');
  const custos = figurasDoCapitulo('custos');
  const figura = (lista: typeof indices, nome: string) => lista.find((f) => f.fig === nome)!;
  const rot = (g: HTMLElement, chave: string) => g.querySelector(`[data-rotulo-regua][data-chave="${chave}"]`)?.textContent;

  const NOME_DA_REGUA: Record<string, string> = {
    peso_entrada: 'Peso de entrada', peso_saida: 'Peso de saída', dias_cocho: 'Dias de cocho', cms: 'Consumo de MS',
    gmd: 'GMD', gmc: 'GMC (ganho médio de carcaça)', ca: 'Conversão alimentar', eb: 'Eficiência biológica', rc: 'Rendimento de carcaça',
    custo_nutricional: 'Custo nutricional', custo_operacional: 'Custo operacional', diaria: 'Diária', custo_arroba: 'Custo por @ produzida',
  };

  it.each(TABELAS_DE_FAIXA)('%s: os rótulos das réguas (mín., mediana, máx.) e a média são os números impressos', (legenda, grupo) => {
    const figuraDaTela = legenda === 'Tabela 29' ? figura(custos, 'Tabela 29') : figura(indices, legenda === 'Tabela 18' || legenda === 'Tabela 19' ? 'Tabela 18' : 'Tabela 20');
    render(<>{figuraDaTela.grafico(ctxCom([]))}</>);
    const bloco = within(screen.getByRole('region', { name: grupo === 'custos' ? /Custos/ : grupo === 'machos' ? 'Machos' : 'Fêmeas' }));
    for (const l of tabelaDoRelatorio(legenda).filter((x) => idDaLinha(x[0]))) {
      const id = idDaLinha(l[0])!;
      const g = bloco.getByRole('group', { name: NOME_DA_REGUA[id] });
      const [min, media, mediana, max] = l.slice(1); // colunas do relatório: Mínimo | Média | Mediana | Máximo
      expect(rot(g, 'min'), `${legenda} ${id}`).toBe(`mín. ${min}`);
      expect(rot(g, 'mediana'), `${legenda} ${id}`).toBe(`mediana ${mediana}`);
      expect(rot(g, 'max'), `${legenda} ${id}`).toBe(`máx. ${max}`);
      expect(rot(g, 'media'), `${legenda} ${id}`).toBe(`média ${media}`);
      expect(g.querySelector('b')?.textContent, `${legenda} ${id}`).toBe(media);
    }
  });

  describe.each([
    ['Tabela 22', 'machos'],
    ['Tabela 23', 'femeas'],
  ] as const)('%s: gráfico por estado (%s)', (legenda, grupo) => {
    it('cada barra mostra o número impresso, com asterisco nos estados reduzidos; estado com "-" não aparece; a média geral é a linha Geral', async () => {
      const user = userEvent.setup();
      const { container } = render(<>{figura(indices, 'Tabela por estado').grafico(ctxCom([]))}</>);
      await user.click(screen.getByRole('button', { name: grupo === 'machos' ? 'Machos' : 'Fêmeas' }));
      const linhas = tabelaDoRelatorio(legenda);
      for (const [i, id] of COLUNAS_POR_ESTADO.entries()) {
        const metrica = METRICAS_POR_ESTADO.find((m) => m.id === id)!;
        await user.click(screen.getByRole('button', { name: metrica.rotulo }));
        const sufixo = metrica.unidade === '%' ? '%' : '';
        const mostradas = new Map<string, string>();
        for (const rotulo of container.querySelectorAll('[data-rotulo]')) {
          mostradas.set(rotulo.getAttribute('data-rotulo')!, rotulo.parentElement!.querySelector('b')!.textContent!);
        }
        const esperadas = new Map<string, string>();
        for (const l of linhas.filter((x) => x[0] !== 'Geral')) if (l[1 + i] !== '-') esperadas.set(l[0], `${l[1 + i]}${sufixo}`);
        expect(mostradas, `${legenda} ${id}`).toEqual(esperadas);
        const geral = linhas.find((x) => x[0] === 'Geral')![1 + i];
        expect(container.querySelector('.traco-media')?.parentElement?.textContent, `${legenda} ${id}`).toBe(`Média geral (${metrica.unidade}): ${geral}${sufixo}`);
      }
    });
  });

  it('Figura 60: segmentos e total de cada estado são os números impressos (2 casas)', () => {
    const { container } = render(<>{figura(custos, 'Figura 60').grafico(ctxCom([]))}</>);
    for (const l of tabelaDoRelatorio('Figura 60')) {
      const [estado, nutricional, operacional, diaria] = l;
      const barra = [...container.querySelectorAll('[data-barra]')].find((b) => b.getAttribute('aria-label')!.startsWith(`${estado}:`))!;
      expect(barra.getAttribute('aria-label'), estado).toBe(`${estado}: Nutricional ${nutricional}, Operacional ${operacional}`);
      expect(barra.parentElement!.querySelector('[data-total]')!.textContent, estado).toBe(diaria);
    }
  });

  it('Figura 65: cada faixa mostra o custo operacional impresso', () => {
    const { container } = render(<>{figura(custos, 'Figura 65').grafico(ctxCom([]))}</>);
    const impressos = tabelaDoRelatorio('Figura 65').map((l) => `R$ ${l[1]}`);
    expect([...container.querySelectorAll('[data-rotulo]')].map((r) => r.parentElement!.querySelector('b')!.textContent)).toEqual(impressos);
  });

  it('Tabela 24 (IEP): o custo por @ aparece com as 2 casas do relatório; GMC e EB com 1', () => {
    const { container } = render(<>{figurasDoCapitulo('iep').find((f) => f.fig === 'Tabela 24')!.grafico(ctxCom([]))}</>);
    const cards = [...container.querySelectorAll('[data-grupos-iep] > div')];
    const impressos = tabelaDoRelatorio('Tabela 24').map((l) => l.slice(1));
    expect(cards.map((c) => [...c.querySelectorAll('span')].map((s) => s.textContent))).toEqual(impressos);
    for (const l of impressos) expect(l.map(casasImpressas)).toEqual([1, 1, 2]);
  });

  it('o número que o produtor digitou aparece como ele digitou (nunca arredondado): régua, frase e barra "Você"', async () => {
    const user = userEvent.setup();
    const ctx = ctxCom([], { 'machos.gmd': '1,75', 'machos.eb': '172', 'custos.diaria': '14,8' });
    const r = render(<>{figura(indices, 'Tabela 20').grafico(ctx)}</>);
    const gmd = within(screen.getByRole('region', { name: 'Machos' })).getByRole('group', { name: 'GMD' });
    expect(gmd.querySelector('[data-marcador="voce"]')?.getAttribute('aria-label')).toBe('Você: 1,75 kg/cab./dia');
    expect(within(gmd.parentElement!).getByText(/Você:/).closest('p')?.textContent).toContain('1,75 kg/cab./dia');
    r.unmount();
    const { container } = render(<>{figura(indices, 'Tabela por estado').grafico(ctx)}</>);
    const voce = () => container.querySelector('[data-voce]')?.parentElement?.querySelector('b')?.textContent;
    expect(voce()).toBe('172,0'); // 172 → 1 casa do relatório (a digitação não tinha decimais)
    await user.click(screen.getByRole('button', { name: 'GMD' }));
    expect(voce()).toBe('1,75'); // 2 casas digitadas: não vira "1,8"
  });
});
