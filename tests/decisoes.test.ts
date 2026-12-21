import { describe, expect, it } from 'vitest';
import { DADOS } from '../src/components/figuras/definir';
import {
  criarDecisao,
  decisaoVigente,
  divergenciasPendentes,
  resolverConferencia,
  valorEfetivo,
  type Decisao,
} from '../src/lib/decisoes';
import { criarContexto } from '../src/lib/selecao';
import {
  CHAVE_ARMAZENAMENTO,
  ESTADO_INICIAL,
  carregarEstado,
  reduzir,
  salvarEstado,
  type Acao,
  type EstadoPagina,
} from '../src/state/pagina';

const digitar = (chave: string, texto: string): Acao => ({ tipo: 'definirValor', chave, texto });
const montar = (...acoes: Acao[]): EstadoPagina => acoes.reduce(reduzir, ESTADO_INICIAL);
const ligar: Acao = { tipo: 'definirCalculoAuto', ligado: true };
const gmdRelevante = [
  ligar,
  digitar('machos.peso_entrada', '380'),
  digitar('machos.peso_saida', '540'),
  digitar('machos.dias_cocho', '108'),
  digitar('machos.gmd', '1,60'),
];
/** CA digitado 7,2 contra CMS 10,4 ÷ GMD 1,60 = 6,5 (relevante); com o GMD aceito (1,48), o calculado passa a 7,03. */
const comCA = [digitar('machos.cms', '10,4'), digitar('machos.ca', '7,2')];

function divergencia(e: EstadoPagina, chave: string) {
  const d = resolverConferencia(e).divergencias.find((x) => x.chave === chave);
  if (!d) throw new Error(`sem divergência em ${chave}`);
  return d;
}
const decidir = (e: EstadoPagina, chave: string, tipo: Decisao['decisao']): Acao => ({
  tipo: 'decidir',
  chave,
  decisao: criarDecisao(divergencia(e, chave), tipo, e.valores),
});

describe('decisão vigente e assinatura', () => {
  it('vale com a mesma assinatura e deixa de valer ao mudar qualquer entrada ou o texto do alvo', () => {
    const base = montar(...gmdRelevante);
    const e = reduzir(base, decidir(base, 'machos.gmd', 'manter'));
    const d = divergencia(e, 'machos.gmd');
    expect(decisaoVigente(e, 'machos.gmd', d.assinatura)?.decisao).toBe('manter');
    for (const [k, novo] of [
      ['machos.peso_entrada', '381'],
      ['machos.peso_saida', '541'],
      ['machos.dias_cocho', '109'],
      ['machos.gmd', '1,61'],
    ] as const) {
      const e2 = reduzir(e, digitar(k, novo));
      const d2 = divergencia(e2, 'machos.gmd');
      expect(decisaoVigente(e2, 'machos.gmd', d2.assinatura)).toBeNull();
    }
  });
  it('sem decisão, ou chave inexistente, devolve null', () => {
    expect(decisaoVigente(montar(...gmdRelevante), 'machos.gmd', 'x')).toBeNull();
    expect(decisaoVigente(montar(), 'prototype', 'x')).toBeNull();
    expect(decisaoVigente(montar(), 'constructor', 'x')).toBeNull();
  });
  it('texto que muda sem mudar o número ("1,6" para "1,60") também invalida', () => {
    const base = montar(...gmdRelevante.slice(0, 4), digitar('machos.gmd', '1,6'));
    const e = reduzir(base, decidir(base, 'machos.gmd', 'manter'));
    const e2 = reduzir(e, digitar('machos.gmd', '1,60'));
    expect(decisaoVigente(e2, 'machos.gmd', divergencia(e2, 'machos.gmd').assinatura)).toBeNull();
  });
});

describe('divergenciasPendentes', () => {
  it('lista só as relevantes, e só com a caixa ligada (Ruling 7)', () => {
    const e = montar(...gmdRelevante);
    expect(divergenciasPendentes(e).map((d) => d.chave)).toEqual(['machos.gmd']);
    expect(divergenciasPendentes(reduzir(e, { tipo: 'definirCalculoAuto', ligado: false }))).toEqual([]);
  });
  it('divergência discreta (≤ 2%) não é pendente, mas continua na conferência', () => {
    const e = montar(...gmdRelevante.slice(0, 4), digitar('machos.gmd', '1,50'));
    expect(divergenciasPendentes(e)).toEqual([]);
    expect(resolverConferencia(e).divergencias).toHaveLength(1);
  });
  it('"manter" silencia o aviso, mas a divergência continua acessível', () => {
    const base = montar(...gmdRelevante);
    const e = reduzir(base, decidir(base, 'machos.gmd', 'manter'));
    expect(divergenciasPendentes(e)).toEqual([]);
    expect(resolverConferencia(e).divergencias.map((d) => d.chave)).toEqual(['machos.gmd']);
    // mudou um dado: volta a ser pendente
    expect(divergenciasPendentes(reduzir(e, digitar('machos.dias_cocho', '109'))).map((d) => d.chave)).toEqual(['machos.gmd']);
  });
  it('desfazer a decisão devolve o aviso', () => {
    const base = montar(...gmdRelevante);
    const e = reduzir(reduzir(base, decidir(base, 'machos.gmd', 'manter')), { tipo: 'desfazerDecisao', chave: 'machos.gmd' });
    expect(divergenciasPendentes(e).map((d) => d.chave)).toEqual(['machos.gmd']);
  });
});

describe('usar o calculado', () => {
  const base = montar(...gmdRelevante);
  const e = reduzir(base, decidir(base, 'machos.gmd', 'usar_calculado'));

  it('guarda original, calculado, regra, fórmula e assinatura; o texto digitado não muda', () => {
    const d = e.decisoes['machos.gmd'];
    expect(d.decisao).toBe('usar_calculado');
    expect(d.original).toBe('1,60');
    expect(d.calculado).toBe(1.48);
    expect(d.regra).toBe('R1');
    expect(d.formula).toBe('(peso de saída − peso de entrada) ÷ dias de cocho');
    expect(d.assinatura).toBe(divergencia(e, 'machos.gmd').assinatura);
    expect(e.valores['machos.gmd']).toBe('1,60');
  });
  it('ctx.valor devolve o aceito, com origem "aceito"; o digitado fica em valores', () => {
    const ctx = criarContexto(e, DADOS.D);
    expect(ctx.valor('machos.gmd')).toBe(1.48);
    expect(ctx.valor('gmd')).toBe(1.48);
    expect(ctx.origem('machos.gmd')).toBe('aceito');
    expect(ctx.detalhe('machos.gmd')).toMatchObject({ origem: 'aceito', aproximado: false, casasExibicao: 2 });
    expect(criarContexto(base, DADOS.D).valor('machos.gmd')).toBe(1.6);
    expect(criarContexto(base, DADOS.D).origem('machos.gmd')).toBe('digitado');
  });
  it('valorEfetivo informa valor e origem', () => {
    expect(valorEfetivo(e, 'machos.gmd')).toEqual({ valor: 1.48, origem: 'aceito' });
    expect(valorEfetivo(base, 'machos.gmd')).toEqual({ valor: 1.6, origem: 'digitado' });
    expect(valorEfetivo(base, 'machos.cms')).toBeNull();
  });
  it('desfazer volta ao informado', () => {
    const volta = reduzir(e, { tipo: 'desfazerDecisao', chave: 'machos.gmd' });
    expect(criarContexto(volta, DADOS.D).valor('machos.gmd')).toBe(1.6);
    expect(volta.valores['machos.gmd']).toBe('1,60');
  });
  it('mudar um dado da fórmula faz a decisão deixar de valer: volta o digitado e a divergência pendente', () => {
    const e2 = reduzir(e, digitar('machos.dias_cocho', '109'));
    expect(criarContexto(e2, DADOS.D).valor('machos.gmd')).toBe(1.6);
    expect(criarContexto(e2, DADOS.D).origem('machos.gmd')).toBe('digitado');
    expect(divergenciasPendentes(e2).map((d) => d.chave)).toEqual(['machos.gmd']);
  });
  it('apagar o campo digitado apaga o efeito (sem texto no alvo não há divergência): sobra só o calculado automático', () => {
    const e2 = reduzir(e, digitar('machos.gmd', ''));
    expect(criarContexto(e2, DADOS.D).origem('machos.gmd')).toBe('calculado');
    expect(divergenciasPendentes(e2)).toEqual([]);
    expect(valorEfetivo(e2, 'machos.gmd')).toBeNull();
  });
  it('caixa desligada: a decisão fica guardada mas nada é calculado nem aceito', () => {
    const off = reduzir(e, { tipo: 'definirCalculoAuto', ligado: false });
    expect(criarContexto(off, DADOS.D).valor('machos.gmd')).toBe(1.6);
    expect(off.decisoes['machos.gmd']).toBeDefined();
    expect(criarContexto(reduzir(off, ligar), DADOS.D).valor('machos.gmd')).toBe(1.48);
  });
  it('ordem do ctx.valor: aceito, digitado, calculado automático, nulo', () => {
    const auto = montar(ligar, digitar('machos.peso_entrada', '380'), digitar('machos.peso_saida', '540'), digitar('machos.dias_cocho', '108'));
    expect(criarContexto(auto, DADOS.D).origem('machos.gmd')).toBe('calculado');
    expect(criarContexto(montar(), DADOS.D).valor('machos.gmd')).toBeNull();
  });
  it('fêmeas não se misturam com machos', () => {
    const f = montar(...gmdRelevante, digitar('femeas.gmd', '2'));
    expect(resolverConferencia(f).divergencias.map((d) => d.chave)).toEqual(['machos.gmd']);
  });
});

describe('cadeia sem ciclo: aceitar o GMD recalcula a conferência do CA', () => {
  const base = montar(...gmdRelevante, ...comCA);

  it('antes de aceitar, o CA é conferido contra o GMD digitado', () => {
    const ca = divergencia(base, 'machos.ca');
    expect(ca.calculado).toBeCloseTo(10.4 / 1.6, 10);
    expect(ca.gravidade).toBe('relevante');
  });
  it('depois de aceitar o GMD calculado, o CA é conferido contra o GMD aceito', () => {
    const e = reduzir(base, decidir(base, 'machos.gmd', 'usar_calculado'));
    const ca = divergencia(e, 'machos.ca');
    expect(ca.calculado).toBeCloseTo(10.4 / 1.48, 10);
    expect(ca.entradas.find((x) => x.chave === 'machos.gmd')?.valor).toBe(1.48);
    // o GMD continua com o mesmo texto e a mesma divergência (sem ciclo: o CA não volta para o GMD)
    expect(e.valores['machos.gmd']).toBe('1,60');
    expect(divergencia(e, 'machos.gmd').calculado).toBeCloseTo(160 / 108, 10);
  });
  it('uma decisão antiga sobre o CA deixa de valer quando o GMD é aceito (Ruling 13)', () => {
    const comManter = reduzir(base, decidir(base, 'machos.ca', 'manter'));
    expect(divergenciasPendentes(comManter).map((d) => d.chave)).toEqual(['machos.gmd']);
    const e = reduzir(comManter, decidir(comManter, 'machos.gmd', 'usar_calculado'));
    // o texto do CA e das entradas dele não mudou, mas o GMD efetivo mudou: a decisão sobre o CA caiu
    expect(e.valores['machos.ca']).toBe('7,2');
    const ca = divergencia(e, 'machos.ca');
    expect(decisaoVigente(e, 'machos.ca', ca.assinatura)).toBeNull();
    expect(divergenciasPendentes(e).map((d) => d.chave)).toEqual(['machos.ca']);
  });
  it('desfazer o GMD aceito faz a decisão sobre o CA valer de novo (mesma assinatura)', () => {
    const comManter = reduzir(base, decidir(base, 'machos.ca', 'manter'));
    const e = reduzir(comManter, decidir(comManter, 'machos.gmd', 'usar_calculado'));
    const volta = reduzir(e, { tipo: 'desfazerDecisao', chave: 'machos.gmd' });
    expect(decisaoVigente(volta, 'machos.ca', divergencia(volta, 'machos.ca').assinatura)?.decisao).toBe('manter');
  });
  it('aceitar o CA calculado também funciona e não interfere no GMD', () => {
    const e = reduzir(base, decidir(base, 'machos.ca', 'usar_calculado'));
    const ctx = criarContexto(e, DADOS.D);
    expect(ctx.valor('machos.ca')).toBeCloseTo(6.5, 10);
    expect(ctx.origem('machos.ca')).toBe('aceito');
    expect(ctx.valor('machos.gmd')).toBe(1.6);
  });
  it('o resultado não depende da ordem em que as decisões foram tomadas', () => {
    const a = reduzir(reduzir(base, decidir(base, 'machos.gmd', 'usar_calculado')), { tipo: 'desfazerDecisao', chave: 'machos.gmd' });
    expect(resolverConferencia(a).divergencias).toEqual(resolverConferencia(base).divergencias);
  });
});

describe('ações em lote e validação', () => {
  const base = montar(...gmdRelevante, ...comCA);
  it('decidirVarias aplica todas; itens inválidos são ignorados', () => {
    const itens = ['machos.gmd', 'machos.ca'].map((chave) => ({ chave, decisao: criarDecisao(divergencia(base, chave), 'manter', base.valores) }));
    const lixo = { chave: 'machos.cms', decisao: itens[0].decisao };
    const e = reduzir(base, { tipo: 'decidirVarias', itens: [...itens, lixo] });
    expect(Object.keys(e.decisoes).sort()).toEqual(['machos.ca', 'machos.gmd']);
    expect(divergenciasPendentes(e)).toEqual([]);
  });
  it('decidir em chave que não é alvo, ou com decisão malformada, não faz nada', () => {
    const d = criarDecisao(divergencia(base, 'machos.gmd'), 'manter', base.valores);
    expect(reduzir(base, { tipo: 'decidir', chave: 'machos.cms', decisao: d })).toBe(base);
    expect(reduzir(base, { tipo: 'decidir', chave: 'machos.gmd', decisao: { ...d, calculado: NaN } })).toBe(base);
    expect(reduzir(base, { tipo: 'decidir', chave: 'machos.gmd', decisao: { ...d, calculado: -1 } })).toBe(base);
  });
  it('desfazer o que não existe não faz nada', () => {
    expect(reduzir(base, { tipo: 'desfazerDecisao', chave: 'machos.gmd' })).toBe(base);
  });
  it('o reducer não muta o estado anterior', () => {
    const antes = JSON.stringify(base);
    reduzir(base, decidir(base, 'machos.gmd', 'manter'));
    expect(JSON.stringify(base)).toBe(antes);
  });
  it('limpar zera as decisões', () => {
    const e = reduzir(base, decidir(base, 'machos.gmd', 'manter'));
    expect(reduzir(e, { tipo: 'limpar' }).decisoes).toEqual({});
  });
});

describe('persistência das decisões', () => {
  function armazenamento(inicial?: string) {
    let v = inicial ?? null;
    return { getItem: () => v, setItem: (_k: string, x: string) => void (v = x) };
  }
  const base = montar(...gmdRelevante);
  const e = reduzir(base, decidir(base, 'machos.gmd', 'usar_calculado'));

  it('ida e volta; o calculado fica só na decisão, nunca no texto do campo', () => {
    const s = armazenamento();
    salvarEstado(s, e);
    const bruto = JSON.parse(s.getItem()!) as { valores: Record<string, string>; decisoes: Record<string, Decisao> };
    expect(bruto.valores['machos.gmd']).toBe('1,60');
    expect(bruto.decisoes['machos.gmd'].calculado).toBe(1.48);
    expect(carregarEstado(s)).toEqual(e);
    expect(CHAVE_ARMAZENAMENTO).toBeTruthy();
  });
  it('estado antigo sem o campo carrega com decisões vazias', () => {
    const lido = carregarEstado(armazenamento('{"ufs":["GO"],"depreciacao":null,"valores":{"machos.gmd":"1,8"},"calcularAuto":true}'));
    expect(lido.decisoes).toEqual({});
    expect(lido.valores).toEqual({ 'machos.gmd': '1,8' });
  });
  it('decisão malformada é descartada sem lançar; as boas ficam', () => {
    const bom = e.decisoes['machos.gmd'];
    const mal = [
      { ...bom, decisao: 'talvez' },
      { ...bom, calculado: 'x' },
      { ...bom, calculado: -2 },
      { ...bom, assinatura: 3 },
      { ...bom, original: null },
      { ...bom, regra: 'R2' },
      { ...bom, formula: 7 },
      null,
      'texto',
      [],
    ];
    for (const m of mal) {
      const lido = carregarEstado(armazenamento(JSON.stringify({ ...e, decisoes: { 'machos.gmd': m, 'machos.ca': bom } })));
      expect(lido.decisoes['machos.gmd']).toBeUndefined();
      // 'machos.ca' com regra R1 é incoerente (a chave é do alvo R5): também descartada
      expect(lido.decisoes['machos.ca']).toBeUndefined();
      expect(lido.valores).toEqual(e.valores);
    }
    const misto = carregarEstado(armazenamento(JSON.stringify({ ...e, decisoes: { 'machos.gmd': bom, 'machos.cms': bom, '__proto__': bom } })));
    expect(Object.keys(misto.decisoes)).toEqual(['machos.gmd']);
  });
  it('decisoes que não é objeto vira vazio', () => {
    for (const lixo of ['null', '[]', '"x"', '3']) {
      expect(carregarEstado(armazenamento(`{"ufs":[],"valores":{},"decisoes":${lixo}}`)).decisoes).toEqual({});
    }
  });
});
