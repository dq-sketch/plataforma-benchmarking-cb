import { readFileSync } from 'node:fs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Renderizador, AVISO_FIGURA_QUEBRADA } from '../src/components/figuras/Renderizador';
import { figurasDoCapitulo } from '../src/components/figuras/registro';
import { NOTA_MORTALIDADE_NAO_CONFERIDA } from '../src/components/figuras/indices';
import { METRICAS_POR_ESTADO } from '../src/components/figuras/por-estado';
import { base2026, estatisticaDaAmostra, mediaGeralEstados } from '../src/data/base';
import { indicadorPorId, INDICADORES_ZOOTECNICOS } from '../src/data/indicadores';
import type { Grupo, IndicadorId } from '../src/data/tipos';
import { formatarNumero } from '../src/lib/formato';
import { textoDoRotulo } from '../src/lib/graficos';
import { montarBarras } from '../src/lib/estados';
import { criarContexto } from '../src/lib/selecao';
import { ESTADO_INICIAL } from '../src/state/pagina';
import {
  COMPLETOS,
  PARCIAIS,
  ctxCom,
  dados,
  dadosCorrigidos,
  doHtml,
  doHtmlComCasasDoRelatorio,
  estadoDoCenario,
  normalizar,
  textoCorrido,
  textosDoElemento,
  renderizarAppAberto,
  abrirMeusIndices,
} from './ajuda-figuras';

const indices = figurasDoCapitulo('indices');
const figura = (nome: string) => {
  const f = indices.find((x) => x.fig === nome);
  if (!f) throw new Error(`figura ausente: ${nome}`);
  return f;
};
const bruta = (nome: string) => {
  const b = dadosCorrigidos.figuras.find((x) => x.capitulo === 'indices' && x.fig === nome);
  if (!b) throw new Error(`figura ausente no figuras.json: ${nome}`);
  return b;
};

const ORD = ['Tabela 18', 'Tabela 20', 'Para entender', 'Tabela por estado', 'Tabela 38', 'Figura 58', 'Figura 59', 'Figura 56'];
/** Texto de conclusão de cada figura do capítulo que o HTML escreve sem depender do seletor de indicador. */
const COM_CONCLUSAO_FIXA = ORD.filter((f) => f !== 'Tabela por estado');

// Proibido em qualquer texto da página (regras do plano): estimativas de posição, "25%", acusação de erro.
const PROIBIDO = /confira|erro de digita|~\s?\d|\b25%|melhor que \d+%|pior que \d+%|estimad|regra de bolso/i;
/** Palavras de julgamento que a frase do produtor nunca usa (acima/abaixo da média não é desempenho). */
const JULGAMENTO = /Favorável|Desfavorável|Intermediário|Sem julgamento|Melhor|Pior/;

const regiao = (nome: string) => within(screen.getByRole('region', { name: nome }));

/** Números do HTML usados como linhas de régua: `[chave, nome, min, media, mediana, max, casas]`. */
function linhasDeRegua(nome: string) {
  return bruta(nome).chamadas[0].args[0] as { l: string; min: number; mean: number; med: number; max: number; u: string; d: number; k: string }[];
}

const rotuloDaRegua = (grupo: HTMLElement, chave: string) => grupo.querySelector(`[data-rotulo-regua][data-chave="${chave}"]`)?.textContent;
const mediaDoCabecalho = (grupo: HTMLElement) => grupo.querySelector('b')?.textContent;


describe('capítulo Índices técnicos: registro', () => {
  it('registra as 8 figuras na ordem do ORD do HTML, com título do figuras.json', () => {
    expect(indices.map((f) => f.fig)).toEqual(ORD);
    for (const f of indices) {
      expect(f.capitulo).toBe('indices');
      expect(f.titulo).toBe(bruta(f.fig).titulo);
    }
  });

  it('a nota é a do HTML com a lista de correções (Tabelas 18 e 20: machos e fêmeas, sem a estimativa de percentual)', () => {
    for (const f of indices) {
      expect(f.nota, f.fig).toBe(bruta(f.fig).nota ?? undefined);
      expect(f.nota ?? '', f.fig).not.toMatch(PROIBIDO);
    }
    expect(figura('Tabela 18').nota).toBe('Machos e fêmeas confinados, cada grupo comparado só com o seu.');
    expect(figura('Tabela 20').nota).toBe('Machos e fêmeas confinados, cada grupo comparado só com o seu.');
  });

  it('a Tabela 18 só tem pesos: o título não fala em idade', () => {
    expect(figura('Tabela 18').titulo).toBe('Peso na entrada e na saída');
  });

  it('as chaves capitulo:fig não se repetem e cada uma existe no gabarito', () => {
    const chaves = indices.map((f) => `${f.capitulo}:${f.fig}`);
    expect(new Set(chaves).size).toBe(chaves.length);
    for (const k of chaves) expect(COMPLETOS[0].cartoes[k], k).toBeDefined();
  });
});

describe('paridade da conclusão com o HTML (4 seleções x números do produtor vazios e preenchidos)', () => {
  for (const c of COMPLETOS) {
    describe(c.id, () => {
      const ctx = criarContexto(estadoDoCenario(c), dados.D);
      for (const nome of COM_CONCLUSAO_FIXA) {
        it(`${nome}: conclusão igual ao texto do HTML`, () => {
          expect(textoCorrido(figura(nome).conclusao(ctx))).toBe(doHtml(c.cartoes[`indices:${nome}`].tk));
        });
      }
    });
  }
});

describe('paridade dos gráficos sem régua com o HTML (rótulos e valores)', () => {
  for (const c of COMPLETOS) {
    describe(c.id, () => {
      const ctx = criarContexto(estadoDoCenario(c), dados.D);
      for (const nome of ['Para entender', 'Figura 58', 'Figura 59', 'Figura 56']) {
        it(`${nome}: texto do gráfico igual ao do HTML`, () => {
          const { container } = render(<>{figura(nome).grafico(ctx)}</>);
          expect(textosDoElemento(container)).toBe(doHtml(c.cartoes[`indices:${nome}`].grafico.join(' ')));
        });
      }
    });
  }

  it('"Para entender" é JSX: sem HTML cru na tela', () => {
    const { container } = render(<>{figura('Para entender').grafico(ctxCom([]))}</>);
    expect(container.textContent).not.toMatch(/<|&lt;|class=|style=/);
    expect(container.querySelectorAll('strong, b')).toHaveLength(2);
  });
});

describe('Tabela 18 e Tabela 20: réguas de machos e fêmeas em blocos separados', () => {
  it('cada figura tem um bloco Machos e um bloco Fêmeas, cada um com as suas réguas', () => {
    render(<>{figura('Tabela 18').grafico(ctxCom([]))}</>);
    expect(regiao('Machos').getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual(['Peso de entrada', 'Peso de saída']);
    expect(regiao('Fêmeas').getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual(['Peso de entrada', 'Peso de saída']);
  });

  it('Tabela 20: os 7 indicadores, na ordem do HTML, em cada bloco', () => {
    render(<>{figura('Tabela 20').grafico(ctxCom([]))}</>);
    const esperado = linhasDeRegua('Tabela 20').map((r) => textoDoRotulo(r.l, ' '));
    expect(regiao('Machos').getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual(esperado);
    expect(regiao('Fêmeas').getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual(esperado);
  });

  it('as duas tabelas juntas cobrem os 9 indicadores zootécnicos de machos e de fêmeas', () => {
    const { container } = render(
      <>
        {figura('Tabela 18').grafico(ctxCom([]))}
        {figura('Tabela 20').grafico(ctxCom([]))}
      </>,
    );
    const nomes = INDICADORES_ZOOTECNICOS.map((i) => i.nome);
    expect(nomes).toHaveLength(9);
    // 2 + 7 réguas de machos e 2 + 7 de fêmeas: os 9 indicadores de cada grupo
    const grupos = (nome: string) => screen.getAllByRole('region', { name: nome }).flatMap((r) => within(r).getAllByRole('group'));
    expect(grupos('Machos').map((g) => g.getAttribute('aria-label'))).toHaveLength(9);
    expect(grupos('Fêmeas')).toHaveLength(9);
    expect(container.querySelectorAll('[data-indicador]')).toHaveLength(18);
  });

  for (const nome of ['Tabela 18', 'Tabela 20']) {
    it(`${nome}: números de machos iguais aos do HTML e à base oficial; os de fêmeas, à base oficial (casas do relatório)`, () => {
      const c = COMPLETOS[0]; // sem estados e sem números do produtor
      const tokens = c.cartoes[`indices:${nome}`].grafico;
      render(<>{figura(nome).grafico(ctxCom([]))}</>);
      const ids: Record<string, IndicadorId> = { pe: 'peso_entrada', ps: 'peso_saida', dias: 'dias_cocho', cms: 'cms', gmd: 'gmd', gmc: 'gmc', ca: 'ca', eb: 'eb', rc: 'rc' };
      // idade (`ie`, `is`) saiu da ferramenta: as linhas do HTML sem indicador na base não são desenhadas
      const linhas = linhasDeRegua(nome).filter((r) => ids[r.k]);
      expect(linhas.length).toBe(nome === 'Tabela 18' ? 2 : 7);
      for (const r of linhas) {
        const id = ids[r.k];
        const d = indicadorPorId(id).casas; // as do relatório: 1 casa nos técnicos
        const nomeRegua = textoDoRotulo(r.l, ' ');
        const m = regiao('Machos').getByRole('group', { name: nomeRegua });
        expect(rotuloDaRegua(m, 'min'), `${r.l} machos`).toBe(`mín. ${formatarNumero(r.min, d)}`);
        expect(rotuloDaRegua(m, 'mediana')).toBe(`mediana ${formatarNumero(r.med, d)}`);
        expect(rotuloDaRegua(m, 'max')).toBe(`máx. ${formatarNumero(r.max, d)}`);
        expect(rotuloDaRegua(m, 'media')).toBe(`média ${formatarNumero(r.mean, d)}`);
        expect(mediaDoCabecalho(m)).toBe(formatarNumero(r.mean, d));
        // o HTML mostra os mesmos números; onde ele imprimia uma casa a mais (GMD e GMC), só o zero final difere
        for (const chave of ['min', 'mediana', 'max'] as const) {
          const meu = rotuloDaRegua(m, chave) ?? '';
          expect(tokens.some((t) => t === meu || t.replace(/(\d,\d)0$/, '$1') === meu), `${r.l} ${chave}: ${meu}`).toBe(true);
        }
        const sm = estatisticaDaAmostra(base2026, 'machos', id)!;
        expect([sm.min, sm.mediana, sm.media, sm.max]).toEqual([r.min, r.med, r.mean, r.max]);
        const f = regiao('Fêmeas').getByRole('group', { name: nomeRegua });
        const sf = estatisticaDaAmostra(base2026, 'femeas', id)!;
        expect(rotuloDaRegua(f, 'min')).toBe(`mín. ${formatarNumero(sf.min!, d)}`);
        expect(rotuloDaRegua(f, 'mediana')).toBe(`mediana ${formatarNumero(sf.mediana!, d)}`);
        expect(rotuloDaRegua(f, 'max')).toBe(`máx. ${formatarNumero(sf.max!, d)}`);
        expect(mediaDoCabecalho(f)).toBe(formatarNumero(sf.media!, d));
      }
    });
  }

  it('a unidade da régua é a mesma da frase de posição (kg MS/cab./dia no consumo de MS)', () => {
    render(<>{figura('Tabela 20').grafico(ctxCom([], { 'machos.cms': '10,2' }))}</>);
    const cms = regiao('Machos').getByRole('group', { name: 'Consumo de MS' });
    expect(cms.querySelector('[data-marcador="media"]')?.getAttribute('aria-label')).toBe('Média: 10,4 kg MS/cab./dia');
    expect(within(cms.parentElement as HTMLElement).getByText(/Você:/).closest('p')?.textContent).toContain('10,2 kg MS/cab./dia');
  });

  it('sem números do produtor: nenhuma frase de posição, nenhum "Você", nenhum alerta', () => {
    const { container } = render(
      <>
        {figura('Tabela 18').grafico(ctxCom([]))}
        {figura('Tabela 20').grafico(ctxCom([]))}
      </>,
    );
    expect(container.querySelectorAll('.frase-voce')).toHaveLength(0);
    expect(container.querySelectorAll('[data-marcador="voce"]')).toHaveLength(0);
    expect(container.textContent).not.toMatch(/Você/);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('GMD de machos 1,7: frase com "6% acima da média" ao lado do valor, no bloco de machos; nada no de fêmeas', () => {
    render(<>{figura('Tabela 20').grafico(ctxCom([], { 'machos.gmd': '1,7' }))}</>);
    const gmd = regiao('Machos').getByRole('group', { name: 'GMD' }).parentElement as HTMLElement;
    const frase = within(gmd).getByText(/Você:/).closest('p') as HTMLElement;
    expect(normalizar(frase.textContent ?? '')).toBe(
      'Você: 1,7 kg/cab./dia · 6% acima da média · Acima da mediana — Maior que o valor de pelo menos metade das propriedades da amostra',
    );
    expect(regiao('Fêmeas').queryByText(/Você:/)).toBeNull();
    expect(document.querySelectorAll('.frase-voce')).toHaveLength(1);
  });

  it('EB de fêmeas 180: "4% acima da média" no bloco de fêmeas, e os rótulos da mediana (174,0) e da média (173,8) não ficam na mesma linha', () => {
    render(<>{figura('Tabela 20').grafico(ctxCom([], { 'femeas.eb': '180' }))}</>);
    const eb = regiao('Fêmeas').getByRole('group', { name: 'Eficiência biológica' });
    const frase = within(eb.parentElement as HTMLElement).getByText(/Você:/).closest('p') as HTMLElement;
    expect(frase.textContent).toContain('4% acima da média');
    expect(frase.textContent).toContain('Acima da mediana');
    expect(frase.textContent).not.toMatch(JULGAMENTO);
    expect(rotuloDaRegua(eb, 'mediana')).toBe('mediana 174,0');
    expect(rotuloDaRegua(eb, 'media')).toBe('média 173,8');
    const linha = (chave: string) => eb.querySelector(`[data-rotulo-regua][data-chave="${chave}"]`)?.getAttribute('data-linha');
    expect(linha('mediana')).not.toBe(linha('media'));
    expect(regiao('Machos').queryByText(/Você:/)).toBeNull();
  });

  it('fêmeas preenchidas sem nenhum macho: só o bloco de fêmeas responde; e machos sem fêmeas, o contrário', () => {
    const { unmount } = render(<>{figura('Tabela 20').grafico(ctxCom([], { 'femeas.gmd': '1,2', 'femeas.rc': '53' }))}</>);
    expect(regiao('Fêmeas').getAllByText(/Você:/)).toHaveLength(2);
    expect(regiao('Machos').queryAllByText(/Você:/)).toHaveLength(0);
    unmount();
    render(<>{figura('Tabela 20').grafico(ctxCom([], { 'machos.gmd': '1,7' }))}</>);
    expect(regiao('Machos').getAllByText(/Você:/)).toHaveLength(1);
    expect(regiao('Fêmeas').queryAllByText(/Você:/)).toHaveLength(0);
  });

  it.each([
    ['acima do máximo', '9', '463% acima da média'],
    ['abaixo do mínimo', '0,2', '88% abaixo da média'],
  ])('GMD de machos %s da amostra: a régua estica, a frase é a normal e não há alerta', (_nome, digitado, percentual) => {
    const { container } = render(<>{figura('Tabela 20').grafico(ctxCom([], { 'machos.gmd': digitado }))}</>);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    const gmd = regiao('Machos').getByRole('group', { name: 'GMD' });
    expect(gmd.querySelector('[data-marcador="voce"]')).not.toBeNull();
    const frase = within(gmd.parentElement as HTMLElement).getByText(/Você:/).closest('p') as HTMLElement;
    expect(frase.textContent).toContain(percentual);
    expect(container.textContent).not.toMatch(PROIBIDO);
  });

  it('indicador neutro (peso de entrada): a mesma frase percentual, sem julgamento nem melhor/pior', () => {
    render(<>{figura('Tabela 18').grafico(ctxCom([], { 'machos.peso_entrada': '400' }))}</>);
    const frase = regiao('Machos').getByText(/Você:/).closest('p') as HTMLElement;
    expect(frase.textContent).toContain('5% acima da média');
    expect(frase.textContent).toContain('Acima da mediana');
    expect(frase.textContent).not.toMatch(JULGAMENTO);
  });

  it('idade não existe na ferramenta: nem régua, nem frase, nem texto, mesmo que haja idade digitada em estado antigo', () => {
    const idades = { 'extras.idade_entrada': '24', 'extras.idade_saida': '30' };
    const { container } = render(
      <>
        {figura('Tabela 18').grafico(ctxCom(['GO'], idades))}
        {figura('Tabela 20').grafico(ctxCom(['GO'], idades))}
        <p>{textoCorrido(figura('Tabela 18').conclusao(ctxCom([])))}</p>
        <p>{figura('Tabela 18').titulo}</p>
      </>,
    );
    expect(container.textContent).not.toMatch(/\bidades?\b|\bmeses\b/i);
    expect(container.querySelectorAll('.frase-voce')).toHaveLength(0);
  });

  it('a nota de fonte da Tabela 18 cita só pesos (Tabelas 18 e 19 do relatório)', () => {
    render(<>{figura('Tabela 18').grafico(ctxCom([]))}</>);
    expect(regiao('Machos').getByText('Pesos: Tabela 18 do relatório.')).toBeInTheDocument();
    expect(regiao('Fêmeas').getByText('Pesos: Tabela 19 do relatório.')).toBeInTheDocument();
  });

  it('nenhum texto de nenhuma régua traz estimativa de posição, "25%" nem "Confira"', () => {
    const cheio = {
      'machos.gmd': '1,7', 'machos.eb': '160', 'machos.rc': '56', 'machos.peso_entrada': '380', 'femeas.eb': '180', 'femeas.gmd': '1,2',
    };
    const { container } = render(
      <>
        {figura('Tabela 18').grafico(ctxCom(['GO'], cheio))}
        {figura('Tabela 20').grafico(ctxCom(['GO'], cheio))}
      </>,
    );
    expect(container.textContent).not.toMatch(PROIBIDO);
  });

  it('a conclusão da Tabela 20 cita os números do produtor também quando só as fêmeas foram preenchidas', () => {
    const t = textoCorrido(figura('Tabela 20').conclusao(ctxCom([], { 'femeas.gmd': '1,2' })));
    expect(t).toContain('Os seus números estão marcados com o losango dourado.');
    expect(textoCorrido(figura('Tabela 20').conclusao(ctxCom([])))).toContain('Preencha "Seus índices" logo acima');
  });

  it('os números citados no texto da Tabela 18 e da Tabela 20 batem com a base oficial', () => {
    const m = (id: IndicadorId) => estatisticaDaAmostra(base2026, 'machos', id)!;
    const t18 = textoCorrido(figura('Tabela 18').conclusao(ctxCom([])));
    expect(t18).toContain(`${Math.round(m('peso_entrada').media!)} kg`);
    expect(t18).toContain(`${Math.round(m('peso_saida').media!)} kg`);
    expect(t18).toContain(formatarNumero(m('peso_entrada').max!, 1));
    const t20 = textoCorrido(figura('Tabela 20').conclusao(ctxCom([])));
    expect(t20).toContain(`${Math.round(m('dias_cocho').media!)} dias`);
    expect(t20).toContain(`${formatarNumero(m('cms').media!, 1)} kg de MS`);
    expect(t20).toContain(`${formatarNumero(m('gmd').media!, 1)} kg de peso vivo`);
    expect(t20).toContain(`${formatarNumero(m('gmc').media!, 1)} kg de carcaça`);
    expect(t20).toContain(`${Math.round(m('eb').media!)} kg de MS por arroba`);
    expect(t20).toContain(`${formatarNumero(m('rc').media!, 1)}%`);
    expect(t20).toContain(`de ${Math.round(m('eb').min!)} a ${Math.round(m('eb').max!)} kg MS/@`);
  });
});

describe('Tabela por estado: seletor de indicador e de grupo', () => {
  const abrir = (ufs: string[] = [], valores: Record<string, string> = {}) => {
    const resultado = render(<>{figura('Tabela por estado').grafico(ctxCom(ufs, valores))}</>);
    const conclusao = () => resultado.container.querySelector('[data-conclusao-estado]') as HTMLElement;
    const grafico = () => resultado.container.querySelector('[data-grafico-estado]') as HTMLElement;
    return { ...resultado, conclusao, grafico };
  };
  const rotulos = (el: HTMLElement) => [...el.querySelectorAll('[data-rotulo]')].map((e) => e.getAttribute('data-rotulo'));
  const botao = (nome: string) => screen.getByRole('button', { name: nome });
  const semDado = () => document.querySelector('[data-sem-dado]');

  it('a figura não repete a conclusão fora do gráfico (ela muda com o indicador e mora junto do seletor)', () => {
    expect(figura('Tabela por estado').conclusao(ctxCom([]))).toBeNull();
  });

  for (const c of COMPLETOS) {
    it(`${c.id}: texto e gráfico do indicador padrão (EB, machos) iguais aos do HTML`, () => {
      const { conclusao, grafico } = abrir(c.ufs, estadoDoCenario(c).valores);
      const alvo = c.cartoes['indices:Tabela por estado'];
      expect(normalizar(conclusao().textContent ?? '')).toBe(doHtml(alvo.tk));
      expect(textosDoElemento(grafico())).toBe(doHtml(alvo.grafico.join(' ')));
    });
  }

  describe.each(PARCIAIS.filter((c) => c.id.startsWith('m24=')))('$id', (c) => {
    it('texto e gráfico do indicador escolhido (machos) iguais aos do HTML', async () => {
      const { conclusao, grafico } = abrir(c.ufs, estadoDoCenario(c).valores);
      const rotulo = METRICAS_POR_ESTADO.find((m) => m.chave === c.m24)!.rotulo;
      await userEvent.setup().click(botao(rotulo));
      const alvo = c.cartoes['indices:Tabela por estado'];
      // GMD e GMC: o HTML imprimia 2 casas, o relatório (e a ferramenta) 1.
      const esperado = ['gmd', 'gmc'].includes(c.m24) ? doHtmlComCasasDoRelatorio : doHtml;
      expect(normalizar(conclusao().textContent ?? '')).toBe(esperado(alvo.tk));
      expect(textosDoElemento(grafico())).toBe(esperado(alvo.grafico.join(' ')));
    });
  });

  it('os 8 botões de indicador (aria-pressed) e os 2 de grupo; padrão = Eficiência biológica e Machos', () => {
    abrir();
    const indicadores = within(screen.getByRole('group', { name: 'Indicador' })).getAllByRole('button');
    expect(indicadores.map((b) => b.textContent)).toEqual([
      'Peso de entrada', 'Peso de saída', 'Dias de cocho', 'GMD', 'GMC', 'Consumo de MS', 'Eficiência biológica', 'Rendimento de carcaça',
    ]);
    expect(indicadores.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent)).toEqual(['Eficiência biológica']);
    const grupos = within(screen.getByRole('group', { name: 'Grupo' })).getAllByRole('button');
    expect(grupos.map((b) => [b.textContent, b.getAttribute('aria-pressed')])).toEqual([['Machos', 'true'], ['Fêmeas', 'false']]);
    for (const b of [...indicadores, ...grupos]) expect(b.className).toContain('min-h-12');
  });

  it('as definições dos indicadores por estado vêm de INDICADORES (id e sentido) e batem com o HTML', () => {
    expect(METRICAS_POR_ESTADO.map((m) => [m.chave, m.id])).toEqual([
      ['pe', 'peso_entrada'], ['ps', 'peso_saida'], ['dias', 'dias_cocho'], ['gmd', 'gmd'], ['gmc', 'gmc'], ['cms', 'cms'], ['eb', 'eb'], ['rc', 'rc'],
    ]);
    const sentido = (id: IndicadorId) => ({ maior: 1, menor: -1, neutro: 0 })[indicadorPorId(id).direcao];
    // MET do HTML: pe 0, ps 0, dias 0, gmd 1, gmc 1, cms 0, eb -1, rc 1
    expect(METRICAS_POR_ESTADO.map((m) => sentido(m.id))).toEqual([0, 0, 0, 1, 1, 0, -1, 1]);
  });

  it('machos, EB: as três primeiras barras são PA, RO e MT; PR (sem dado) selecionado "não aparece neste recorte"', () => {
    const { grafico } = abrir(['PR', 'GO']);
    expect(rotulos(grafico()).slice(0, 3)).toEqual(['PA', 'RO', 'MT']);
    expect(rotulos(grafico())).not.toContain('PR');
    expect(semDado()?.textContent).toBe('PR não aparece neste recorte.');
    expect(grafico().querySelector('[data-destaque]')).not.toBeNull(); // GO em destaque
  });

  it('dois estados sem dado: "PR e TO não aparecem neste recorte" (fêmeas, EB: AC, GO, PR, SC e TO não têm dado)', async () => {
    abrir(['PR', 'TO', 'MT']);
    expect(semDado()?.textContent).toBe('PR não aparece neste recorte.'); // machos, EB: só PR falta
    const user = userEvent.setup();
    await user.click(botao('Fêmeas'));
    expect(semDado()?.textContent).toBe('PR e TO não aparecem neste recorte.');
  });

  it('fêmeas, rendimento de carcaça: ES* com asterisco e valores da base oficial (nunca os de machos)', async () => {
    const { grafico } = abrir();
    const user = userEvent.setup();
    await user.click(botao('Fêmeas'));
    await user.click(botao('Rendimento de carcaça'));
    const esperado = montarBarras(base2026, 'femeas', indicadorPorId('rc'), null, null).barras.map((b) => `${b.rotulo}${b.amostraReduzida ? '*' : ''}`);
    expect(rotulos(grafico())).toEqual(esperado);
    expect(rotulos(grafico())).toContain('ES*');
    expect(grafico().textContent).toContain(`Média geral (%): ${formatarNumero(mediaGeralEstados(base2026, 'femeas', 'rc')!, 1)}%`);
    expect(grafico().textContent).toContain('51,1%'); // ES fêmeas
  });

  it.each(INDICADORES_ZOOTECNICOS.filter((i) => i.id !== 'ca').map((i) => i.id))(
    'fêmeas e machos, %s: barras na ordem e com os valores de base2026, cada grupo no seu gráfico',
    async (id) => {
      const { grafico } = abrir();
      const user = userEvent.setup();
      const metrica = METRICAS_POR_ESTADO.find((m) => m.id === id)!;
      await user.click(botao(metrica.rotulo));
      for (const [grupo, botaoGrupo] of [['machos', 'Machos'], ['femeas', 'Fêmeas']] as [Grupo, string][]) {
        await user.click(botao(botaoGrupo));
        const { barras } = montarBarras(base2026, grupo, indicadorPorId(id), null, null);
        expect(rotulos(grafico())).toEqual(barras.map((b) => `${b.rotulo}${b.amostraReduzida ? '*' : ''}`));
        const casas = metrica.casas;
        const valores = [...grafico().querySelectorAll('[data-rotulo] ~ div b, [data-rotulo] + div b')].map((e) => e.textContent);
        expect(valores).toEqual(barras.map((b) => formatarNumero(b.valor, casas) + (metrica.unidade === '%' ? '%' : '')));
        // um só gráfico de barras por vez: nunca machos e fêmeas juntos
        expect(grafico().querySelectorAll('.grafico-barras')).toHaveLength(1);
        expect(screen.getByRole('button', { name: botaoGrupo })).toHaveAttribute('aria-pressed', 'true');
      }
    },
  );

  it('"Você": cada gráfico só usa o número do seu grupo, na posição certa, e a barra do grupo é a única com o losango', async () => {
    const { grafico } = abrir([], { 'machos.eb': '150', 'femeas.eb': '170' });
    const user = userEvent.setup();
    const voce = () => grafico().querySelectorAll('[data-voce]');
    expect(voce()).toHaveLength(1);
    expect(rotulos(grafico())).toContain('Você');
    expect(grafico().textContent).toContain('150,0'); // 150 entre MA (148,8) e BA (150,5)
    expect(rotulos(grafico()).indexOf('Você')).toBe(rotulos(grafico()).indexOf('MA') + 1);
    await user.click(botao('Fêmeas'));
    expect(voce()).toHaveLength(1);
    expect(grafico().textContent).toContain('170,0');
    expect(grafico().textContent).not.toContain('150,0');
  });

  it('só fêmeas preenchidas: o gráfico de machos não mostra "Você"; só machos: o de fêmeas não mostra', async () => {
    const a = abrir([], { 'femeas.eb': '170' });
    expect(a.grafico().querySelectorAll('[data-voce]')).toHaveLength(0);
    await userEvent.setup().click(botao('Fêmeas'));
    expect(a.grafico().querySelectorAll('[data-voce]')).toHaveLength(1);
    a.unmount();
    const b = abrir([], { 'machos.eb': '150' });
    expect(b.grafico().querySelectorAll('[data-voce]')).toHaveLength(1);
    await userEvent.setup().click(botao('Fêmeas'));
    expect(b.grafico().querySelectorAll('[data-voce]')).toHaveLength(0);
  });

  it('sem nenhum número: nenhuma barra "Você"; valor fora da amostra só estica a escala (sem aviso)', () => {
    const vazio = abrir();
    expect(vazio.grafico().querySelectorAll('[data-voce]')).toHaveLength(0);
    vazio.unmount();
    const fora = abrir([], { 'machos.eb': '400' });
    expect(fora.grafico().querySelectorAll('[data-voce]')).toHaveLength(1);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(fora.container.textContent).not.toMatch(PROIBIDO);
  });

  it('estado selecionado em destaque, com asterisco mantido, e a conclusão do grupo de fêmeas cita a base de fêmeas', async () => {
    const { conclusao, grafico } = abrir(['ES']);
    const user = userEvent.setup();
    await user.click(botao('Fêmeas'));
    await user.click(botao('Rendimento de carcaça'));
    expect(grafico().querySelectorAll('[data-destaque]')).toHaveLength(1);
    expect(normalizar(conclusao().textContent ?? '')).toBe(
      'Escolha o indicador. A média geral de rendimento de carcaça é 52,8% e, aqui, maior é melhor. ES: 51,1% (pior que a média; amostra reduzida).',
    );
  });

  it('escolher outro indicador mantém o grupo e vice-versa', async () => {
    abrir();
    const user = userEvent.setup();
    await user.click(botao('Fêmeas'));
    await user.click(botao('GMD'));
    expect(botao('Fêmeas')).toHaveAttribute('aria-pressed', 'true');
    expect(botao('GMD')).toHaveAttribute('aria-pressed', 'true');
    expect(botao('Eficiência biológica')).toHaveAttribute('aria-pressed', 'false');
    await user.click(botao('Machos'));
    expect(botao('GMD')).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('conclusões conferidas com os números e com o relatório (revisão final)', () => {
  it('Figura 59: a faixa das seis edições anteriores é o mínimo e o máximo dos dados, e o relatório fala em 55,0% e 55,8% nas sete', () => {
    const v = (bruta('Figura 59').chamadas[0].args[1] as { v: number[] }[])[0].v;
    const anteriores = v.slice(0, -1);
    const f = (n: number) => `${formatarNumero(n, 1)}%`;
    expect(anteriores).toHaveLength(6);
    expect(f(Math.min(...anteriores))).toBe('55,0%');
    expect(f(Math.max(...anteriores))).toBe('55,7%');
    expect(f(v[6])).toBe('55,8%'); // 2026, o maior valor da série
    expect(Math.max(...anteriores)).toBeLessThan(v[6]);
    const t = textoCorrido(figura('Figura 59').conclusao(ctxCom([])));
    expect(t).toBe('O rendimento de carcaça chegou a 55,8% em 2026, o maior valor da série, depois de seis edições praticamente paradas, entre 55,0% e 55,7%.');
    expect(t).not.toMatch(/em torno de 55,6|seis anos/);
    expect(readFileSync('docs/fonte/topico-3.6-benchmarking-confina-brasil-2026.md', 'utf8')).toContain('se manteve entre 55,0% e 55,8% (Figura 59)');
  });

  it('Tabela 20: a conclusão fala do macho médio (os números são só dos machos) e dos ganhos "por dia"', () => {
    const t = textoCorrido(figura('Tabela 20').conclusao(ctxCom([])));
    expect(t).toContain('O macho médio fica 108 dias no cocho, consome 10,4 kg de MS por dia, ganha 1,6 kg de peso vivo e 1,1 kg de carcaça por dia, gasta 147 kg de MS por arroba e rende 55,8%.');
    expect(t).not.toContain('confinamento médio');
  });
});

describe('Tabela 38: mortalidade por estado', () => {
  it('as linhas (estado e média) são as do HTML, com a linha Geral', () => {
    const c = COMPLETOS[0];
    const { container } = render(<>{figura('Tabela 38').grafico(ctxCom([]))}</>);
    const linhas = [...container.querySelectorAll('[data-faixa-linha-externa]')].map((l) => normalizar(l.textContent ?? ''));
    const tokens = c.cartoes['indices:Tabela 38'].grafico;
    const inicio = tokens.indexOf('você') + 1;
    const esperado: string[] = [];
    for (let i = inicio; i < tokens.length; i += 2) {
      esperado.push(`${tokens[i]}${tokens[i + 1]}`);
      if (tokens[i] === 'Geral') break;
    }
    expect(linhas).toEqual(esperado);
    expect(linhas).toHaveLength(15);
  });

  for (const c of COMPLETOS) {
    it(`${c.id}: estados selecionados em destaque como no HTML`, () => {
      const { container } = render(<>{figura('Tabela 38').grafico(criarContexto(estadoDoCenario(c), dados.D))}</>);
      const destacados = [...container.querySelectorAll('[data-faixa-linha-externa][data-destaque]')].map((l) => l.textContent?.slice(0, 2));
      expect(destacados.sort()).toEqual(c.ufs.filter((u) => u !== 'RJ').sort()); // RJ não está na tabela de mortalidade
    });
  }

  it('mortalidade 0,43%: traço "Você" nas linhas e frase de posição (sem "melhor que ~44%")', () => {
    const { container } = render(<>{figura('Tabela 38').grafico(ctxCom([], { 'extras.mortalidade': '0,43' }))}</>);
    expect(container.querySelectorAll('[data-voce-faixa]')).toHaveLength(15);
    const frase = container.querySelector('.frase-voce') as HTMLElement;
    expect(frase.textContent).toContain('Você: 0,43%');
    expect(frase.textContent).toContain('Igual à média');
    expect(frase.textContent).not.toMatch(JULGAMENTO);
    expect(frase.textContent).not.toMatch(PROIBIDO);
  });

  it('mortalidade acima do máximo (1,5%): eixo esticado, "249% acima da média", sem julgamento nem alerta', () => {
    const { container } = render(<>{figura('Tabela 38').grafico(ctxCom([], { 'extras.mortalidade': '1,5' }))}</>);
    const frase = container.querySelector('.frase-voce') as HTMLElement;
    expect(frase.textContent).toContain('249% acima da média');
    expect(frase.textContent).toContain('Acima da mediana');
    expect(frase.textContent).not.toMatch(JULGAMENTO);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('o cartão avisa, dentro dele, que o dado ainda não foi conferido com o relatório (fora do tópico 3.6), com e sem número do produtor', () => {
    const AVISO = 'Dado do estudo do Confina Brasil ainda não conferido com o relatório oficial (fora do tópico 3.6).';
    expect(NOTA_MORTALIDADE_NAO_CONFERIDA).toBe(AVISO);
    for (const ctx of [ctxCom([]), ctxCom(['GO'], { 'extras.mortalidade': '0,6' })]) {
      const { container, unmount } = render(<Renderizador figura={figura('Tabela 38')} ctx={ctx} />);
      const notas = container.querySelectorAll('[data-nota-nao-conferida]');
      expect(notas).toHaveLength(1);
      expect(notas[0].textContent).toBe(AVISO);
      expect(container.querySelector('article')!.contains(notas[0])).toBe(true);
      unmount();
    }
  });

  it('só a mortalidade leva esse aviso: nenhuma outra figura de Índices técnicos o tem', () => {
    for (const f of indices.filter((x) => x.fig !== 'Tabela 38')) {
      const { container, unmount } = render(<Renderizador figura={f} ctx={ctxCom(['GO'])} />);
      expect(container.querySelector('[data-nota-nao-conferida]'), f.fig).toBeNull();
      unmount();
    }
  });

  it('sem mortalidade digitada: nenhuma frase e nenhum traço', () => {
    const { container } = render(<>{figura('Tabela 38').grafico(ctxCom(['GO']))}</>);
    expect(container.querySelector('.frase-voce')).toBeNull();
    expect(container.querySelectorAll('[data-voce-faixa]')).toHaveLength(0);
  });
});

describe('capítulo inteiro no Renderizador', () => {
  it('as 8 figuras desenham, com estados e números do produtor, sem o aviso de figura quebrada', () => {
    const cheio = { 'machos.gmd': '1,7', 'femeas.eb': '180', 'extras.mortalidade': '0,6', 'machos.eb': '150' };
    const ctx = ctxCom(['GO', 'TO'], cheio);
    const { container } = render(
      <>
        {indices.map((f) => (
          <Renderizador key={f.fig} figura={f} ctx={ctx} />
        ))}
      </>,
    );
    expect(container.querySelectorAll('article')).toHaveLength(8);
    expect(container.textContent).not.toContain(AVISO_FIGURA_QUEBRADA);
    expect(container.textContent).not.toMatch(PROIBIDO);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('sem nada digitado: nenhuma figura mostra "Você"', () => {
    const { container } = render(
      <>
        {indices.map((f) => (
          <Renderizador key={f.fig} figura={f} ctx={criarContexto(ESTADO_INICIAL, dados.D)} />
        ))}
      </>,
    );
    expect(container.textContent).not.toMatch(/Você/);
    expect(container.querySelectorAll('[data-voce], [data-marcador="voce"], [data-voce-faixa]')).toHaveLength(0);
  });
});

describe('na página inteira (App)', () => {
  it('digitar o GMD de machos 1,7 e escolher GO mostra "6% acima da média" nos índices e o destaque na tabela por estado', async () => {
    window.sessionStorage.clear();
    renderizarAppAberto();
    abrirMeusIndices();
    const user = userEvent.setup();
    const secao = within(document.getElementById('indices') as HTMLElement);
    expect(secao.queryByText(/Você:/)).toBeNull();
    await user.type(screen.getByRole('textbox', { name: /Ganho médio diário \(GMD\).*machos/ }), '1,7');
    expect((await secao.findByText(/Você:/)).closest('p')?.textContent).toContain('6% acima da média');
    await user.click(screen.getByRole('button', { name: 'Goiás (GO)' }));
    const cartao = secao.getByRole('article', { name: /Tabela por estado/ });
    await user.click(within(cartao).getByRole('button', { name: 'GMD' }));
    expect(cartao.querySelector('[data-conclusao-estado]')?.textContent).toContain('GO: 1,6 kg/dia (igual à média).');
    expect(cartao.querySelectorAll('[data-destaque]').length).toBeGreaterThan(0);
    expect(cartao.querySelector('[data-voce]')).not.toBeNull();
    window.sessionStorage.clear();
  });
});

describe('notas de interpretação dos indicadores (Indicador.nota) sob a régua', () => {
  const NOTAS: Record<string, string> = {
    dias_cocho: 'Não é classificado como melhor ou pior.',
    eb: 'Depende do peso, dos dias de cocho, da categoria e da genética; compare com a sua realidade.',
    diaria: 'Interprete junto com o desempenho: menor diária nem sempre é melhor.',
  };
  const notasDe = (container: HTMLElement) =>
    Object.fromEntries([...container.querySelectorAll('[data-nota-indicador]')].map((n) => [n.getAttribute('data-nota-indicador'), n.textContent]));

  it('Tabela 20: dias de cocho e eficiência biológica têm a nota, uma vez em cada bloco (machos e fêmeas), e nenhum outro indicador', () => {
    const { container } = render(<>{figura('Tabela 20').grafico(ctxCom([]))}</>);
    for (const grupo of ['Machos', 'Fêmeas']) {
      const bloco = screen.getByRole('region', { name: grupo });
      const notas = [...bloco.querySelectorAll('[data-nota-indicador]')];
      expect(notas.map((n) => [n.getAttribute('data-nota-indicador'), n.textContent])).toEqual([
        ['dias_cocho', NOTAS.dias_cocho],
        ['eb', NOTAS.eb],
      ]);
      // a nota fica dentro do bloco do indicador a que se refere
      for (const n of notas) expect(n.closest('[data-indicador]')?.getAttribute('data-indicador')).toBe(n.getAttribute('data-nota-indicador'));
    }
    expect(container.querySelectorAll('[data-nota-indicador]')).toHaveLength(4);
  });

  it('Tabela 18 (pesos): nenhuma nota; Tabela 29 (custos): só a da diária, além da depreciação do custo operacional', () => {
    const r = render(<>{figura('Tabela 18').grafico(ctxCom([]))}</>);
    expect(notasDe(r.container)).toEqual({});
    r.unmount();
    const custos = figurasDoCapitulo('custos').find((f) => f.fig === 'Tabela 29')!;
    const { container } = render(<>{custos.grafico(ctxCom([]))}</>);
    expect(notasDe(container)).toEqual({ diaria: NOTAS.diaria });
  });

  it('a nota aparece com ou sem número do produtor e não muda a comparação', () => {
    const vazio = render(<>{figura('Tabela 20').grafico(ctxCom([]))}</>);
    const semNumero = notasDe(vazio.container);
    vazio.unmount();
    const { container } = render(<>{figura('Tabela 20').grafico(ctxCom([], { 'machos.eb': '120', 'femeas.eb': '200' }))}</>);
    expect(notasDe(container)).toEqual(semNumero);
    const frases = [...container.querySelectorAll('.frase-voce')].map((f) => f.textContent);
    expect(frases.some((t) => t?.includes('abaixo da média') && t.includes('Abaixo da mediana'))).toBe(true);
    expect(frases.some((t) => t?.includes('acima da média') && t.includes('Acima da mediana'))).toBe(true);
    expect(frases.some((t) => JULGAMENTO.test(t ?? ''))).toBe(false);
  });
});
