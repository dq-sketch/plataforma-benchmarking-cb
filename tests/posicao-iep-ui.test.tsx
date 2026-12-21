import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PosicaoIEP } from '../src/components/figuras/PosicaoIEP';
import { NOTA_IEP_DO_PRODUTOR } from '../src/components/figuras/iep';
import { criarContexto } from '../src/lib/selecao';
import { ESTADO_INICIAL } from '../src/state/pagina';
import { ctxCom, dados } from './ajuda-figuras';

afterEach(cleanup);

const NOTA = 'O relatório não publica os valores de corte dos grupos do IEP; por isso não dizemos em qual grupo o seu confinamento está.';
const texto = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();
const casos = (...v: Record<string, string>[]) => v;
const indicador = (c: HTMLElement, id: string) => c.querySelector<HTMLElement>(`[data-indicador-iep="${id}"]`)!;

describe('PosicaoIEP: o bloco da Tabela 24', () => {
  it('a nota sobre os cortes dos grupos tem o texto do cliente e é a constante do módulo', () => {
    expect(NOTA_IEP_DO_PRODUTOR).toBe(NOTA);
  });

  it('título h5 "Onde o seu valor fica em relação ao IEP"; uma régua por indicador, com subtítulo h6 (nome e unidade)', () => {
    const { container } = render(<PosicaoIEP ctx={ctxCom([])} />);
    expect(screen.getByRole('heading', { level: 5, name: 'Onde o seu valor fica em relação ao IEP' })).toBeInTheDocument();
    expect([...container.querySelectorAll('h6')].map((h) => texto(h))).toEqual([
      'Ganho de carcaça médio (GMC), kg/cab./dia',
      'Eficiência biológica, kg MS/@',
      'Custo por @ produzida, R$/@',
    ]);
  });

  it('diz que o IEP usa só os machos (e o custo por @) e que as fêmeas não entram', () => {
    const { container } = render(<PosicaoIEP ctx={ctxCom([])} />);
    expect(texto(container)).toContain('O IEP considera só os machos');
    expect(texto(container)).toContain('fêmeas não entram');
  });

  it('sem valor válido: só as referências (média, mediana, médias dos três grupos), sem "Você"', () => {
    for (const valores of casos({}, { 'machos.gmc': '0', 'machos.eb': '-3', 'custos.custo_arroba': 'abc' }, { 'femeas.gmc': '1,1', 'femeas.eb': '170' })) {
      const { container } = render(<PosicaoIEP ctx={ctxCom([], valores)} />);
      expect(container.querySelector('[data-marcador="voce"]')).toBeNull();
      expect(container.querySelector('[data-chave="voce"]')).toBeNull();
      expect(container.querySelector('.frase-voce')).toBeNull();
      expect(container.querySelector('[data-ordem-iep]')).toBeNull();
      expect(texto(container)).not.toMatch(/Você:|você \d|\(calculado\)/);
      for (const id of ['gmc', 'eb', 'custo_arroba']) {
        const bloco = indicador(container, id);
        for (const m of ['media', 'mediana', 'grupo-baixa', 'grupo-media', 'grupo-alta']) {
          expect(bloco.querySelector(`[data-marcador="${m}"]`), `${id} ${m}`).not.toBeNull();
        }
      }
      expect(texto(container)).toContain(NOTA);
      cleanup();
    }
  });

  it('com valor digitado: valor marcado "digitado", média, diferença percentual, régua com "Você" dourado e a frase de ordem', () => {
    const { container } = render(
      <PosicaoIEP ctx={ctxCom([], { 'machos.gmc': '1,15', 'machos.eb': '140', 'custos.custo_arroba': '190' })} />,
    );
    const gmc = indicador(container, 'gmc');
    expect(texto(gmc.querySelector('.frase-voce')!)).toMatch(/^Você: 1,15 kg\/cab\.\/dia · 5% acima da média · /);
    expect(texto(gmc.querySelector('[data-ordem-iep]')!)).toBe('Mesmo valor da média publicada do grupo de eficiência alta (1,2)');
    expect(texto(gmc)).toContain('digitado por você');
    expect(gmc.querySelector('[data-marcador="voce"]')).not.toBeNull();
    expect(gmc.querySelector('[data-marcador="voce"]')!.getAttribute('aria-label')).toBe('Você: 1,15 kg/cab./dia');
    expect(texto(gmc.querySelector('[data-rotulo-regua][data-chave="voce"]')!)).toBe('você 1,15');

    const eb = indicador(container, 'eb');
    expect(texto(eb.querySelector('.frase-voce')!)).toMatch(/^Você: 140,0 kg MS\/@ · 5% abaixo da média · /);
    expect(texto(eb.querySelector('[data-ordem-iep]')!)).toBe(
      'Entre a média do grupo de eficiência alta (136,2) e a do grupo de eficiência média (143,0)',
    );

    const custo = indicador(container, 'custo_arroba');
    expect(texto(custo.querySelector('.frase-voce')!)).toMatch(/^Você: 190,00 R\$\/@ · 10% abaixo da média · /);
    expect(texto(custo.querySelector('[data-ordem-iep]')!)).toBe(
      'Entre a média do grupo de eficiência alta (183,39) e a do grupo de eficiência média (203,68)',
    );
  });

  it('coerência na mesma tela: valor igual à média da amostra diz "Igual à média" na frase e a ordem do IEP é só sobre os grupos, com a mesma tolerância', () => {
    const { container } = render(<PosicaoIEP ctx={ctxCom([], { 'machos.gmc': '1,1', 'machos.eb': '147,3', 'custos.custo_arroba': '211,65' })} />);
    for (const id of ['gmc', 'eb', 'custo_arroba']) expect(texto(indicador(container, id).querySelector('.frase-voce')!)).toContain('Igual à média');
    expect(texto(indicador(container, 'gmc').querySelector('[data-ordem-iep]')!)).toBe('Mesmo valor da média publicada do grupo de eficiência média (1,1)');
    expect(texto(indicador(container, 'eb').querySelector('[data-ordem-iep]')!)).toBe(
      'Entre a média do grupo de eficiência média (143,0) e a do grupo de eficiência baixa (156,5)',
    );
    expect(texto(indicador(container, 'custo_arroba').querySelector('[data-ordem-iep]')!)).toBe(
      'Entre a média do grupo de eficiência média (203,68) e a do grupo de eficiência baixa (234,86)',
    );
  });

  it('GMC de 0,95 a 1,24: a ordem é sempre "Mesmo valor da média publicada do grupo …", nunca "Entre"; 0,94 e 1,25 saem da faixa dos grupos', () => {
    for (const v of ['0,95', '1,05', '1,15', '1,24']) {
      const { container } = render(<PosicaoIEP ctx={ctxCom([], { 'machos.gmc': v })} />);
      expect(texto(indicador(container, 'gmc').querySelector('[data-ordem-iep]')!), v).toMatch(/^Mesmo valor da média publicada do grupo de eficiência (baixa|média|alta) \(1,[012]\)$/);
      cleanup();
    }
    let r = render(<PosicaoIEP ctx={ctxCom([], { 'machos.gmc': '0,94' })} />);
    expect(texto(indicador(r.container, 'gmc').querySelector('[data-ordem-iep]')!)).toBe('Abaixo de todas as médias de grupo');
    cleanup();
    r = render(<PosicaoIEP ctx={ctxCom([], { 'machos.gmc': '1,25' })} />);
    expect(texto(indicador(r.container, 'gmc').querySelector('[data-ordem-iep]')!)).toBe('Acima de todas as médias de grupo');
  });

  it('as marcas dos grupos têm texto "baixa/média/alta" (os quadrados são as médias dos grupos) e valor, e a média da amostra tem o número do relatório', () => {
    const { container } = render(<PosicaoIEP ctx={ctxCom([], { 'machos.eb': '140' })} />);
    const eb = indicador(container, 'eb');
    const rotulos = [...eb.querySelectorAll('[data-rotulo-regua]')].map((r) => texto(r));
    expect(rotulos).toEqual(expect.arrayContaining(['baixa 156,5', 'média 143,0', 'alta 136,2', 'média 147,3', 'mediana 145,0', 'mín. 114,0', 'máx. 197,1', 'você 140,0']));
    expect(eb.querySelector('[data-marcador="grupo-media"]')!.getAttribute('aria-label')).toBe(
      'Média do grupo de eficiência média: 143,0 kg MS/@',
    );
  });

  it('valor calculado: a frase e a régua dizem "(calculado)" e o bloco diz que o valor foi calculado', () => {
    const ctx = criarContexto(
      { ...ESTADO_INICIAL, calcularAuto: true, valores: { 'machos.cms': '10,4', 'machos.eb': '134,48' } },
      dados.D,
    );
    expect(ctx.origem('machos.gmc')).toBe('calculado');
    const { container } = render(<PosicaoIEP ctx={ctx} />);
    const gmc = indicador(container, 'gmc');
    expect(texto(gmc.querySelector('.frase-voce')!)).toMatch(/^Você \(calculado\): 1,16 kg\/cab\.\/dia/);
    expect(texto(gmc.querySelector('[data-rotulo-regua][data-chave="voce"]')!)).toBe('você (calculado) 1,16');
    expect(texto(gmc)).toContain('calculado pela plataforma');
    expect(texto(gmc)).not.toContain('digitado por você');
    const eb = indicador(container, 'eb');
    expect(texto(eb)).toContain('digitado por você');
  });

  it('nunca diz em que grupo o produtor está, nem percentil, nem IEP estimado (em nenhum dos casos)', () => {
    for (const valores of casos({}, { 'machos.gmc': '1,1', 'machos.eb': '143', 'custos.custo_arroba': '203,68' }, { 'machos.gmc': '0,8', 'machos.eb': '190', 'custos.custo_arroba': '280' })) {
      const { container } = render(<PosicaoIEP ctx={ctxCom([], valores)} />);
      const t = texto(container).replace(NOTA, '');
      expect(t).not.toMatch(/você está|seu IEP|IEP estimado|estimad|percentil|no grupo|pertence|se enquadra|classific/i);
      expect(t).not.toMatch(/melhor|pior|favorável/i);
      cleanup();
    }
  });

  it('fêmeas nunca entram: números de fêmeas não mudam nada no bloco', () => {
    const semIds = (html: string) => html.replace(/_r_\w+_/g, '_id_'); // ids gerados por useId
    const base = semIds(render(<PosicaoIEP ctx={ctxCom([], { 'machos.gmc': '1,15' })} />).container.innerHTML);
    cleanup();
    const comFemeas = semIds(render(<PosicaoIEP ctx={ctxCom([], { 'machos.gmc': '1,15', 'femeas.gmc': '0,9', 'femeas.eb': '170' })} />).container.innerHTML);
    expect(comFemeas).toBe(base);
  });

  it('valor fora de [mín, máx] estica a régua, sem aviso nem palavra de erro, e a ordem continua factual', () => {
    const { container } = render(<PosicaoIEP ctx={ctxCom([], { 'machos.gmc': '2,5', 'machos.eb': '90', 'custos.custo_arroba': '500' })} />);
    expect(texto(indicador(container, 'gmc').querySelector('[data-ordem-iep]')!)).toBe('Acima de todas as médias de grupo');
    expect(texto(indicador(container, 'eb').querySelector('[data-ordem-iep]')!)).toBe('Abaixo de todas as médias de grupo');
    expect(texto(indicador(container, 'custo_arroba').querySelector('[data-ordem-iep]')!)).toBe('Acima de todas as médias de grupo');
    expect(texto(container)).not.toMatch(/confira|erro|fora d|atenção|aviso|inválid/i);
    for (const id of ['gmc', 'eb', 'custo_arroba']) expect(indicador(container, id).querySelector('[data-marcador="voce"]')).not.toBeNull();
    const roleAlert = within(container).queryAllByRole('alert');
    expect(roleAlert).toHaveLength(0);
  });

  it('só um indicador preenchido: os outros dois mostram só as referências', () => {
    const { container } = render(<PosicaoIEP ctx={ctxCom([], { 'machos.eb': '150' })} />);
    expect(indicador(container, 'eb').querySelector('[data-marcador="voce"]')).not.toBeNull();
    expect(indicador(container, 'gmc').querySelector('[data-marcador="voce"]')).toBeNull();
    expect(indicador(container, 'custo_arroba').querySelector('[data-marcador="voce"]')).toBeNull();
  });

  it('a nota dos cortes aparece uma vez só, sempre', () => {
    for (const valores of casos({}, { 'machos.gmc': '1,1' })) {
      const { container } = render(<PosicaoIEP ctx={ctxCom([], valores)} />);
      expect(texto(container).split(NOTA)).toHaveLength(2);
      expect(container.querySelectorAll('[data-nota-iep]')).toHaveLength(1);
      cleanup();
    }
  });
});
