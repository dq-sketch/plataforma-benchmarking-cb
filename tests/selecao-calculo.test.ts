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
    expect(ctx.valor('machos.gmd')).toBe(1.6); // 1,5866 com as casas do indicador (a tela mostra e compara este)
    expect(ctx.valor('gmd')).toBe(1.6); // chave do HTML (machos)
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
    expect(ctx.valor('machos.eb')).toBe(147.2); // EB = 10,4 × 15 / 1,06 = 147,17, com 1 casa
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
