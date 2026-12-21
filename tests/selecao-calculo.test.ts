import { describe, expect, it } from 'vitest';
import { DADOS } from '../src/components/figuras/definir';
import { criarContexto } from '../src/lib/selecao';
import { ESTADO_INICIAL, reduzir, type Acao, type EstadoPagina } from '../src/state/pagina';

const digitar = (chave: string, texto: string): Acao => ({ tipo: 'definirValor', chave, texto });
const montar = (...acoes: Acao[]): EstadoPagina => acoes.reduce(reduzir, ESTADO_INICIAL);
const ligar: Acao = { tipo: 'definirCalculoAuto', ligado: true };
const pesos = [
  digitar('machos.peso_entrada', '380'),
  digitar('machos.peso_saida', '551,2'),
  digitar('machos.dias_cocho', '107,9'),
];

describe('funil das figuras com cálculo automático (ctx.valor e ctx.origem)', () => {
  it('desligado: o GMD não aparece, nem pela chave do campo nem pela do HTML', () => {
    const ctx = criarContexto(montar(...pesos), DADOS.D);
    expect(ctx.valor('machos.gmd')).toBeNull();
    expect(ctx.valor('gmd')).toBeNull();
    expect(ctx.origem('machos.gmd')).toBeNull();
    expect(ctx.origem('gmd')).toBeNull();
  });

  it('ligado: devolve o calculado, marcado como "calculado"; o digitado, como "digitado"', () => {
    const ctx = criarContexto(montar(ligar, ...pesos), DADOS.D);
    expect(ctx.valor('machos.gmd')).toBe(1.59); // 1,5866 com uma casa a mais (a tela mostra e compara este)
    expect(ctx.valor('gmd')).toBe(1.59); // chave do HTML (machos)
    expect(ctx.origem('machos.gmd')).toBe('calculado');
    expect(ctx.origem('gmd')).toBe('calculado');
    expect(ctx.valor('machos.peso_entrada')).toBe(380);
    expect(ctx.origem('machos.peso_entrada')).toBe('digitado');
    expect(ctx.origem('machos.eb')).toBeNull();
  });

  it('o digitado prevalece sobre o calculado', () => {
    const ctx = criarContexto(montar(ligar, ...pesos, digitar('machos.gmd', '1,7')), DADOS.D);
    expect(ctx.valor('machos.gmd')).toBe(1.7);
    expect(ctx.origem('machos.gmd')).toBe('digitado');
  });

  it('apagar um campo que alimentava o calculado faz o calculado sumir', () => {
    const ctx = criarContexto(montar(ligar, ...pesos, digitar('machos.peso_entrada', '')), DADOS.D);
    expect(ctx.valor('machos.gmd')).toBeNull();
    expect(ctx.origem('machos.gmd')).toBeNull();
  });

  it('fêmeas calculam só com os campos de fêmeas; os de machos não vazam', () => {
    const ctx = criarContexto(
      montar(ligar, digitar('machos.cms', '10,4'), digitar('femeas.gmd', '1,6')),
      DADOS.D,
    );
    expect(ctx.valor('femeas.ca')).toBeNull();
    expect(ctx.valor('machos.ca')).toBeNull();
    const ctx2 = criarContexto(montar(ligar, digitar('femeas.cms', '9'), digitar('femeas.gmd', '1,5')), DADOS.D);
    expect(ctx2.valor('femeas.ca')).toBeCloseTo(6, 10);
    expect(ctx2.origem('femeas.ca')).toBe('calculado');
    expect(ctx2.valor('machos.ca')).toBeNull();
  });

  it('rendimento de carcaça e custos nunca são calculados', () => {
    const ctx = criarContexto(
      montar(ligar, ...pesos, digitar('machos.cms', '10,4'), digitar('machos.gmc', '1,06')),
      DADOS.D,
    );
    for (const chave of ['machos.rc', 'rc', 'custos.custo_arroba', 'arroba', 'custos.diaria', 'extras.giros']) {
      expect(ctx.valor(chave)).toBeNull();
      expect(ctx.origem(chave)).toBeNull();
    }
    expect(ctx.valor('machos.eb')).toBe(147); // EB = 10,4 × 15 / 1,06 = 147,1698; a incerteza (≈ 1,4) só sustenta 0 casas
  });

  it('texto inválido no campo continua inválido: valor nulo e nada calculado no lugar', () => {
    const ctx = criarContexto(montar(ligar, ...pesos, digitar('machos.gmd', '0')), DADOS.D);
    expect(ctx.valor('machos.gmd')).toBeNull();
    expect(ctx.origem('machos.gmd')).toBeNull();
  });

  it('chave desconhecida: null', () => {
    const ctx = criarContexto(montar(ligar, ...pesos), DADOS.D);
    expect(ctx.valor('nao.existe')).toBeNull();
    expect(ctx.origem('nao.existe')).toBeNull();
  });
});

describe('ctx.detalhe: origem, aproximado, incerteza e casas de exibição', () => {
  it('calculado aproximado: EB de CMS 10,4 e GMC 1,06', () => {
    const ctx = criarContexto(montar(ligar, digitar('machos.cms', '10,4'), digitar('machos.gmc', '1,06')), DADOS.D);
    const d = ctx.detalhe('machos.eb');
    expect(d).toMatchObject({ origem: 'calculado', aproximado: true, casasExibicao: 0 });
    expect(d!.incerteza).toBeCloseTo(((10.4 * 15) / 1.06) * (0.05 / 10.4 + 0.005 / 1.06), 8); // ≈ 1,4
    expect(ctx.detalhe('eb')).toEqual(d); // chave do HTML (machos)
    expect(ctx.valor('eb')).toBe(147);
  });

  it('calculado não aproximado: GMD de PE 380, PS 551,2 e 108 dias, 2 casas', () => {
    const ctx = criarContexto(
      montar(ligar, digitar('machos.peso_entrada', '380'), digitar('machos.peso_saida', '551,2'), digitar('machos.dias_cocho', '108')),
      DADOS.D,
    );
    expect(ctx.detalhe('machos.gmd')).toMatchObject({ origem: 'calculado', aproximado: false, casasExibicao: 2 });
    expect(ctx.valor('machos.gmd')).toBe(1.59);
  });

  it('digitado: nunca aproximado e sem casas de exibição próprias', () => {
    const ctx = criarContexto(montar(ligar, ...pesos, digitar('machos.gmd', '1,7')), DADOS.D);
    expect(ctx.detalhe('machos.gmd')).toEqual({ origem: 'digitado', aproximado: false, incerteza: 0, casasExibicao: null });
  });

  it('sem valor ou chave desconhecida: null (e origem concorda)', () => {
    const ctx = criarContexto(montar(ligar, ...pesos), DADOS.D);
    expect(ctx.detalhe('machos.eb')).toBeNull();
    expect(ctx.detalhe('nao.existe')).toBeNull();
    expect(ctx.origem('machos.eb')).toBeNull();
  });

  it('origem e valor continuam consistentes com o detalhe', () => {
    const ctx = criarContexto(montar(ligar, ...pesos), DADOS.D);
    expect(ctx.origem('machos.gmd')).toBe(ctx.detalhe('machos.gmd')!.origem);
  });
});
