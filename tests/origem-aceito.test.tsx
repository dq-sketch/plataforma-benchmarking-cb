import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FraseVoce } from '../src/components/FraseVoce';
import { PosicaoIEP } from '../src/components/figuras/PosicaoIEP';
import { Faixas } from '../src/components/graficos/Faixas';
import { Regua } from '../src/components/graficos/Regua';
import { base2026, estatisticaDaAmostra } from '../src/data/base';
import { indicadorPorId } from '../src/data/indicadores';
import { criarDecisao, resolverConferencia } from '../src/lib/decisoes';
import { marcaDeAproximado, numeroDoVoce, procedenciaDoVoce, sufixoDeOrigem } from '../src/lib/origem';
import { criarContexto } from '../src/lib/selecao';
import { ESTADO_INICIAL, reduzir, type Acao } from '../src/state/pagina';
import { dados } from './ajuda-figuras';

afterEach(cleanup);

const digitar = (chave: string, texto: string): Acao => ({ tipo: 'definirValor', chave, texto });
// GMD digitado 1,60 contra (540 − 380) ÷ 108 = 1,48: relevante; o produtor aceita o calculado.
const base = [
  { tipo: 'definirCalculoAuto', ligado: true } as Acao,
  digitar('machos.peso_entrada', '380'),
  digitar('machos.peso_saida', '540'),
  digitar('machos.dias_cocho', '108'),
  digitar('machos.gmd', '1,60'),
].reduce(reduzir, ESTADO_INICIAL);
const div = resolverConferencia(base).divergencias.find((d) => d.chave === 'machos.gmd')!;
const aceito = reduzir(base, { tipo: 'decidir', chave: 'machos.gmd', decisao: criarDecisao(div, 'usar_calculado', base.valores) });
const ctx = criarContexto(aceito, dados.D);
const gmd = indicadorPorId('gmd');
const est = estatisticaDaAmostra(base2026, 'machos', 'gmd')!;
const texto = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('origem "aceito": rótulo próprio em texto', () => {
  it('procedência: origem aceito com casas do calculado', () => {
    expect(procedenciaDoVoce(ctx, 'machos.gmd')).toEqual({ origem: 'aceito', aproximado: false, casasVoce: 2 });
  });
  it('sufixo, marca de aproximado e número', () => {
    expect(sufixoDeOrigem('aceito', false)).toBe(' (calculado, aceito por você)');
    expect(sufixoDeOrigem('aceito', true)).toBe(' (calculado, aproximado, aceito por você)');
    expect(marcaDeAproximado('aceito', true)).toBe('≈ ');
    expect(marcaDeAproximado('aceito', false)).toBe('');
    expect(numeroDoVoce(1.48, 1, { origem: 'aceito', aproximado: false, casasVoce: 2 })).toBe('1,48');
  });
  it('FraseVoce diz "calculado, aceito por você"', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.48} estatistica={est} origem="aceito" casasVoce={2} />);
    expect(texto(container)).toContain('Você (calculado, aceito por você): 1,48');
  });
  it('Régua e Faixas dizem "calculado, aceito por você" no rótulo e no nome acessível', () => {
    const { container } = render(<Regua nome="GMD" unidade="kg" casas={2} estatistica={est} voce={1.48} origem="aceito" casasVoce={2} />);
    expect(texto(container)).toContain('calculado, aceito por você');
    cleanup();
    render(<Faixas linhas={[{ rotulo: 'Faixa', min: 1, media: 1.5, max: 2 }]} unidade="kg" casas={2} voce={1.48} origem="aceito" casasVoce={2} />);
    expect(document.body.textContent).toContain('calculado, aceito por você');
  });
  it('IEP: o aceito não é descrito como "calculado com os seus outros números"', () => {
    const e = [
      { tipo: 'definirCalculoAuto', ligado: true } as Acao,
      digitar('machos.cms', '10,4'),
      digitar('machos.gmc', '1,06'),
      digitar('machos.eb', '150'),
    ].reduce(reduzir, ESTADO_INICIAL);
    const d = resolverConferencia(e).divergencias.find((x) => x.chave === 'machos.eb')!;
    const c = criarContexto(
      reduzir(e, { tipo: 'decidir', chave: 'machos.eb', decisao: criarDecisao(d, 'usar_calculado', e.valores) }),
      dados.D,
    );
    expect(c.origem('machos.eb')).toBe('aceito');
    render(<PosicaoIEP ctx={c} />);
    const t = document.body.textContent ?? '';
    expect(t).toContain('(calculado, aproximado, aceito por você)');
    expect(t).toContain('aceito por você no lugar do que você digitou');
    expect(t).not.toMatch(/Valor calculado pela plataforma com os seus outros números/);
  });
});
