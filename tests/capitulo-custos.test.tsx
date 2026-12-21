import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AVISO_FIGURA_QUEBRADA, Renderizador } from '../src/components/figuras/Renderizador';
import { figurasDoCapitulo } from '../src/components/figuras/registro';
import { base2026, estatisticaDaAmostra, mediaGeralEstados } from '../src/data/base';
import type { IndicadorId } from '../src/data/tipos';
import { formatarNumero } from '../src/lib/formato';
import { criarContexto } from '../src/lib/selecao';
import { ESTADO_INICIAL } from '../src/state/pagina';
import { COMPLETOS, ctxCom, dados, dadosCorrigidos, doHtml, estadoDoCenario, normalizar, textoCorrido, textosDoElemento } from './ajuda-figuras';

const custos = figurasDoCapitulo('custos');
const figura = (nome: string) => {
  const f = custos.find((x) => x.fig === nome);
  if (!f) throw new Error(`figura ausente: ${nome}`);
  return f;
};
const bruta = (nome: string) => dadosCorrigidos.figuras.find((x) => x.capitulo === 'custos' && x.fig === nome)!;

const PROIBIDO = /confira|erro de digita|~\s?\d|\b25%|melhor que \d+%|pior que \d+%|estimad|regra de bolso/i;
const ORDEM = ['Tabela 29', 'Figura 60', 'Figura 65'];
const IDS: Record<string, IndicadorId> = {
  nutr: 'custo_nutricional',
  oper: 'custo_operacional',
  diaria: 'diaria',
  arroba: 'custo_arroba',
};

describe('capítulo Custos: registro', () => {
  it('registra as 3 figuras na ordem do HTML, com título e nota do figuras.json', () => {
    expect(custos.map((f) => f.fig)).toEqual(ORDEM);
    for (const f of custos) {
      expect(f.capitulo).toBe('custos');
      expect(f.titulo).toBe(bruta(f.fig).titulo);
      expect(f.nota).toBe(bruta(f.fig).nota ?? undefined);
      expect(f.nota ?? '').not.toMatch(PROIBIDO);
    }
  });
});

describe('paridade com o HTML (4 seleções x números do produtor vazios e preenchidos)', () => {
  for (const c of COMPLETOS) {
    describe(c.id, () => {
      const ctx = criarContexto(estadoDoCenario(c), dados.D);

      for (const nome of ORDEM) {
        it(`${nome}: conclusão igual ao texto do HTML`, () => {
          expect(textoCorrido(figura(nome).conclusao(ctx))).toBe(doHtml(c.cartoes[`custos:${nome}`].tk));
        });
      }

      for (const nome of ['Figura 60', 'Figura 65']) {
        it(`${nome}: rótulos e valores do gráfico iguais aos do HTML`, () => {
          const { container } = render(<>{figura(nome).grafico(ctx)}</>);
          // A legenda "Média geral desta tabela" é acréscimo desta página (o HTML não a tem): fica fora da comparação.
          const copia = container.cloneNode(true) as HTMLElement;
          copia.querySelectorAll('[data-media-tabela]').forEach((e) => e.remove());
          expect(textosDoElemento(copia)).toBe(doHtml(c.cartoes[`custos:${nome}`].grafico.join(' ')));
        });
      }
    });
  }
});

describe('Tabela 29: custos com referência única', () => {
  const abrir = (valores: Record<string, string> = {}, depreciacao: 'sim' | 'nao' | 'nao_sei' | null = null) =>
    render(<>{figura('Tabela 29').grafico(ctxCom([], valores, depreciacao))}</>);
  const regua = (nome: string) => screen.getByRole('group', { name: nome });

  it('um só bloco (sem machos nem fêmeas), com as 4 réguas na ordem do HTML', () => {
    abrir();
    expect(screen.queryByRole('region', { name: /Machos|Fêmeas/ })).toBeNull();
    expect(screen.getAllByRole('region')).toHaveLength(1);
    expect(screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual([
      'Custo nutricional',
      'Custo operacional',
      'Diária',
      'Custo por @ produzida',
    ]);
  });

  it('números das 4 réguas = base oficial (amostra única) = HTML', () => {
    const c = COMPLETOS[0];
    const tokens = c.cartoes['custos:Tabela 29'].grafico;
    abrir();
    const linhas = bruta('Tabela 29').chamadas[0].args[0] as { l: string; min: number; mean: number; med: number; max: number; k: string }[];
    for (const r of linhas) {
      const est = estatisticaDaAmostra(base2026, 'custos', IDS[r.k])!;
      expect([est.min, est.mediana, est.media, est.max]).toEqual([r.min, r.med, r.mean, r.max]);
      const g = regua(r.l);
      const rot = (chave: string) => g.querySelector(`[data-rotulo-regua][data-chave="${chave}"]`)?.textContent;
      expect(rot('min')).toBe(`mín. ${formatarNumero(r.min, 2)}`);
      expect(rot('mediana')).toBe(`mediana ${formatarNumero(r.med, 2)}`);
      expect(rot('max')).toBe(`máx. ${formatarNumero(r.max, 2)}`);
      expect(g.querySelector('b')?.textContent).toBe(formatarNumero(r.mean, 2));
      for (const chave of ['min', 'mediana', 'max']) expect(tokens).toContain(rot(chave));
    }
  });

  it('a régua da diária usa a diária declarada, 14,44 (e não os 14,67 da tabela por estado)', () => {
    abrir();
    expect(estatisticaDaAmostra(base2026, 'custos', 'diaria')!.media).toBe(14.44);
    expect(regua('Diária').querySelector('b')?.textContent).toBe('14,44');
    expect(regua('Diária').textContent).not.toContain('14,67');
  });

  it('sem números do produtor: nenhuma frase, nenhum "Você", e a nota da depreciação aparece sem negrito', () => {
    const { container } = abrir();
    expect(container.querySelectorAll('.frase-voce')).toHaveLength(0);
    expect(container.textContent).not.toMatch(/Você/);
    const operacional = regua('Custo operacional').parentElement as HTMLElement;
    const nota = within(operacional).getByText(/Média de quem inclui depreciação/);
    expect(nota.textContent).toBe('Média de quem inclui depreciação: R$ 2,35 · de quem não inclui: R$ 1,82');
    expect(nota.querySelector('strong')).toBeNull();
  });

  it.each([
    ['sim', 'R$ 2,35'],
    ['nao', 'R$ 1,82'],
  ] as const)('depreciação "%s": só a média correspondente fica em negrito, e só no card do custo operacional', (resposta, negrito) => {
    const { container } = abrir({}, resposta);
    const notas = within(container).getAllByText(/Média de quem inclui depreciação/);
    expect(notas).toHaveLength(1);
    expect(notas[0].closest('[data-indicador="custo_operacional"]')).not.toBeNull();
    const fortes = [...notas[0].querySelectorAll('strong')].map((e) => e.textContent);
    expect(fortes).toEqual([negrito]);
  });

  it('"Não sei": a nota aparece, sem nenhum valor em negrito', () => {
    abrir({}, 'nao_sei');
    expect(screen.getByText(/Média de quem inclui depreciação/).querySelector('strong')).toBeNull();
  });

  it('a nota usa os valores da base oficial (2,35 e 1,82)', () => {
    expect(base2026.depreciacao).toEqual({ inclui: 2.35, naoInclui: 1.82 });
  });

  it('diária de 15,00: frase com a diferença percentual contra a média 14,44', () => {
    abrir({ 'custos.diaria': '15' });
    const frase = within(regua('Diária').parentElement as HTMLElement).getByText(/Você:/).closest('p') as HTMLElement;
    expect(normalizar(frase.textContent ?? '')).toBe(
      'Você: 15,00 R$/cab./dia · 4% acima da média · Acima da mediana — Maior que o valor de pelo menos metade das propriedades da amostra',
    );
    expect(document.querySelectorAll('.frase-voce')).toHaveLength(1);
  });

  it('custo por @ de R$ 1.250,00 no formato 1250 (muito acima da amostra): régua estica, frase normal, sem alerta', () => {
    const { container } = abrir({ 'custos.custo_arroba': '1250' });
    expect(regua('Custo por @ produzida').querySelector('[data-marcador="voce"]')).not.toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(container.textContent).toContain('Você: 1.250,00 R$/@');
    expect(container.textContent).not.toMatch(PROIBIDO);
  });

  it('custo digitado abaixo do mínimo: "86% abaixo da média", sem julgamento nem alerta', () => {
    abrir({ 'custos.custo_operacional': '0,3' });
    const frase = within(regua('Custo operacional').parentElement as HTMLElement).getByText(/Você:/).closest('p') as HTMLElement;
    expect(frase.textContent).not.toMatch(/Favorável|Desfavorável|Intermediário|Sem julgamento|Melhor|Pior/);
    expect(frase.textContent).toContain('86% abaixo da média');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('o texto da Tabela 29 cita os números da base oficial', () => {
    const t = textoCorrido(figura('Tabela 29').conclusao(ctxCom([])));
    const u = (id: IndicadorId) => estatisticaDaAmostra(base2026, 'custos', id)!;
    expect(t).toContain(`R$ ${formatarNumero(u('diaria').media!, 2)} por cabeça`);
    expect(t).toContain(`R$ ${formatarNumero(u('custo_nutricional').media!, 2)} de dieta`);
    expect(t).toContain(`R$ ${formatarNumero(u('custo_operacional').media!, 2)} de operação`);
    expect(t).toContain(`R$ ${formatarNumero(u('custo_arroba').media!, 2)}`);
    expect(t).toContain(`R$ ${Math.round(u('custo_arroba').min!)} a R$ ${Math.round(u('custo_arroba').max!)}`);
  });
});

describe('Figura 60: diária por estado', () => {
  const abrir = (ufs: string[] = [], valores: Record<string, string> = {}) => render(<>{figura('Figura 60').grafico(ctxCom(ufs, valores))}</>);
  const linhas = (c: HTMLElement) => [...c.querySelectorAll('.grafico-empilhado [role="img"]')].map((e) => e.getAttribute('aria-label') ?? '');

  it('os valores por estado vêm de base2026 (mesmos do HTML), na ordem do HTML: maior diária primeiro, Geral por último', () => {
    const { container } = abrir();
    const html = bruta('Figura 60').chamadas[0].args[0] as { l: string; uf?: string; v: number[] }[];
    const doHtml = html.map((r) => `${r.l.replace('*', '')}: ${r.v.map((x) => formatarNumero(x, 2)).join('|')}`);
    const meus = linhas(container).map((l) => {
      const [nomeBruto, resto] = l.split(': ');
      const nome = nomeBruto.replace('*', '');
      const nums = [...resto.matchAll(/(\d+,\d{2})/g)].map((m) => m[1]);
      return `${nome}: ${nums.slice(0, 2).join('|')}`;
    });
    expect(meus).toEqual(doHtml);
    for (const r of html.filter((x) => x.uf)) {
      const e = base2026.estados.custos[r.uf!.replace('*', '')];
      expect([e.custo_nutricional!.valor, e.custo_operacional!.valor]).toEqual(r.v);
    }
  });

  it('a média geral desta tabela (14,67) e a diária declarada da régua (14,44) aparecem, cada uma com o seu rótulo', () => {
    const { container } = abrir();
    const legenda = container.querySelector('[data-media-tabela]') as HTMLElement;
    expect(mediaGeralEstados(base2026, 'custos', 'diaria')).toBe(14.67);
    expect(normalizar(legenda.textContent ?? '')).toContain('Média geral desta tabela: R$ 14,67');
    expect(normalizar(legenda.textContent ?? '')).toContain('R$ 14,44');
    expect(normalizar(legenda.textContent ?? '')).toMatch(/Tabela 29/);
    // a linha "Geral" do gráfico é a média desta tabela: 12,50 + 2,17 = 14,67
    expect(linhas(container).at(-1)).toMatch(/^Geral: .*12,50.*2,17/);
  });

  it('sem os dois custos: sem "Você"; com os dois: linha "Você" na posição do total, e só um custo não basta', () => {
    const vazio = abrir();
    expect(vazio.container.querySelectorAll('[data-voce]')).toHaveLength(0);
    vazio.unmount();
    const so = abrir([], { 'custos.custo_nutricional': '12,5' });
    expect(so.container.textContent).not.toContain('Você');
    so.unmount();
    const ambos = abrir([], { 'custos.custo_nutricional': '12,5', 'custos.custo_operacional': '2,17' });
    const nomes = linhas(ambos.container).map((l) => l.split(':')[0]);
    expect(nomes).toContain('Você');
    // total 14,67: entre RO (14,70) e BA (14,65)
    expect(nomes.indexOf('Você')).toBe(nomes.indexOf('RO') + 1);
    expect(nomes.at(-1)).toBe('Geral');
    expect(ambos.container.textContent).toContain('14,67');
  });

  it('custos do produtor muito acima de tudo: ele vai para o topo e a escala cresce, sem aviso', () => {
    const { container } = abrir([], { 'custos.custo_nutricional': '30', 'custos.custo_operacional': '8' });
    const nomes = linhas(container).map((l) => l.split(':')[0]);
    expect(nomes[0]).toBe('Você');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(container.textContent).toContain('38,00');
  });

  it('estado selecionado fica em destaque; o da conclusão vem da base (GO: R$ 15,04, 5ª mais cara de 14)', () => {
    const { container } = abrir(['GO']);
    expect(container.querySelectorAll('[data-destaque]').length).toBeGreaterThan(0);
    expect(textoCorrido(figura('Figura 60').conclusao(ctxCom(['GO'])))).toContain('Em GO a diária é R$ 15,04, R$ 0,37 acima da média (5ª mais cara de 14).');
  });

  it('estado fora da tabela de custos (PI) diz que não aparece neste recorte', () => {
    expect(textoCorrido(figura('Figura 60').conclusao(ctxCom(['PI'])))).toContain('PI não aparece neste recorte.');
  });

  it('o texto fixo do HTML (menor diária no MT, R$ 13,01) confere com a base', () => {
    const diarias = Object.entries(base2026.estados.custos).map(([uf, v]) => [uf, v.diaria!.valor!] as const);
    const menor = diarias.reduce((a, b) => (b[1] < a[1] ? b : a));
    expect(menor).toEqual(['MT', 13.01]);
    expect(diarias).toHaveLength(14);
  });
});

describe('Figura 65: custo operacional por porte', () => {
  const abrir = (valores: Record<string, string> = {}) => render(<>{figura('Figura 65').grafico(ctxCom([], valores))}</>);
  const destacadas = (c: HTMLElement) => [...c.querySelectorAll('[data-destaque]')].map((e) => e.getAttribute('aria-label'));

  it('barras do HTML (R$ 1,79 a R$ 2,79); sem capacidade nenhuma faixa em destaque', () => {
    const { container } = abrir();
    expect(textosDoElemento(container)).toContain('Até 2 mil cab. R$ 1,79 2 a 5 mil R$ 2,04 5 a 10 mil R$ 2,02 10 a 20 mil R$ 2,36 Acima de 20 mil R$ 2,79');
    expect(destacadas(container)).toHaveLength(0);
  });

  it.each([
    ['1', 0],
    ['1500', 0],
    ['2000', 0], // o limite pertence à faixa de baixo (c <= 2000)
    ['2001', 1],
    ['5000', 1],
    ['8000', 2],
    ['10000', 2],
    ['10001', 3],
    ['20000', 3],
    ['20001', 4],
    ['250000', 4],
  ])('capacidade %s destaca a faixa %i', (digitado, indice) => {
    const { container } = abrir({ 'extras.capacidade': digitado });
    const esperado = ['Até 2 mil cab.', '2 a 5 mil', '5 a 10 mil', '10 a 20 mil', 'Acima de 20 mil'][indice];
    expect(destacadas(container)).toHaveLength(1);
    expect(destacadas(container)[0]).toContain(esperado);
    expect(destacadas(container)[0]).toContain('selecionado');
  });

  it.each(['0', '-5', 'abc', ''])('capacidade %j (inválida ou vazia) não destaca nada, sem alerta', (digitado) => {
    const { container } = abrir(digitado === '' ? {} : { 'extras.capacidade': digitado });
    expect(destacadas(container)).toHaveLength(0);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('capítulo inteiro no Renderizador', () => {
  it('as 3 figuras desenham com tudo preenchido e estados escolhidos, sem aviso de figura quebrada nem texto proibido', () => {
    const ctx = ctxCom(['GO', 'TO', 'PI'], {
      'custos.custo_nutricional': '12,5', 'custos.custo_operacional': '2,2', 'custos.diaria': '14,7', 'custos.custo_arroba': '210', 'extras.capacidade': '8000',
    }, 'sim');
    const { container } = render(
      <>
        {custos.map((f) => (
          <Renderizador key={f.fig} figura={f} ctx={ctx} />
        ))}
      </>,
    );
    expect(container.querySelectorAll('article')).toHaveLength(3);
    expect(container.textContent).not.toContain(AVISO_FIGURA_QUEBRADA);
    expect(container.textContent).not.toMatch(PROIBIDO);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('sem nada digitado: nenhuma figura mostra "Você"', () => {
    const { container } = render(
      <>
        {custos.map((f) => (
          <Renderizador key={f.fig} figura={f} ctx={criarContexto(ESTADO_INICIAL, dados.D)} />
        ))}
      </>,
    );
    expect(container.textContent).not.toMatch(/Você/);
    expect(container.querySelectorAll('[data-voce], [data-marcador="voce"]')).toHaveLength(0);
  });
});
