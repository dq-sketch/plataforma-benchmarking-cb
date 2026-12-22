import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import CampoNumero from '../src/components/CampoNumero';
import { FraseVoce } from '../src/components/FraseVoce';
import { PosicaoIEP } from '../src/components/figuras/PosicaoIEP';
import { Barras } from '../src/components/graficos/Barras';
import { Faixas } from '../src/components/graficos/Faixas';
import { Regua } from '../src/components/graficos/Regua';
import { base2026, estatisticaDaAmostra } from '../src/data/base';
import { campoPorChave } from '../src/data/campos';
import { indicadorPorId } from '../src/data/indicadores';
import { procedenciaDoVoce } from '../src/lib/origem';
import { criarContexto } from '../src/lib/selecao';
import { ESTADO_INICIAL } from '../src/state/pagina';
import { CHAVE_ARMAZENAMENTO } from '../src/state/pagina';
import { dados, renderizarAppAberto } from './ajuda-figuras';

afterEach(cleanup);

const texto = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();
const eb = indicadorPorId('eb');
const gmd = indicadorPorId('gmd');
const estEb = estatisticaDaAmostra(base2026, 'machos', 'eb')!;
const estGmd = estatisticaDaAmostra(base2026, 'machos', 'gmd')!;
const campoEb = campoPorChave('machos.eb')!;
const campoGmd = campoPorChave('machos.gmd')!;

// EB de CMS 10,4 e GMC 1,06: incerteza ≈ ±1,4 → "147", aproximado. GMD de PE 380, PS 551,2 e D 108: 1,59, não aproximado.
const CALC_EB = { valor: 147, regra: 'R8', usou: ['machos.cms', 'machos.gmc'], incerteza: 1.4, aproximado: true, casasExibicao: 0 };
const CALC_GMD = { valor: 1.59, regra: 'R1', usou: ['machos.peso_entrada', 'machos.peso_saida', 'machos.dias_cocho'], incerteza: 0.0079, aproximado: false, casasExibicao: 2 };
const DESCR_EB = '(consumo de matéria seca (CMS) × 15 kg por arroba, dividido pelo ganho de carcaça (GMC))';
const DESCR_GMD = '(peso de saída − peso de entrada, dividido pelos dias de cocho)';

const ctxDe = (valores: Record<string, string>) => criarContexto({ ...ESTADO_INICIAL, calcularAuto: true, valores }, dados.D);
const ctxAproximado = () => ctxDe({ 'machos.cms': '10,4', 'machos.gmc': '1,06' });
const ctxExato = () => ctxDe({ 'machos.peso_entrada': '380', 'machos.peso_saida': '551,2', 'machos.dias_cocho': '108' });

describe('procedência do "Você" (ctx → props das figuras)', () => {
  it('calculado aproximado: origem, aproximado e casas da incerteza; calculado exato; digitado; vazio', () => {
    expect(procedenciaDoVoce(ctxAproximado(), 'machos.eb')).toEqual({ origem: 'calculado', aproximado: true, casasVoce: 0 });
    expect(procedenciaDoVoce(ctxExato(), 'machos.gmd')).toEqual({ origem: 'calculado', aproximado: false, casasVoce: 2 });
    expect(procedenciaDoVoce(ctxDe({ 'machos.eb': '140' }), 'machos.eb')).toEqual({ origem: 'digitado', aproximado: false, casasVoce: undefined });
        expect(procedenciaDoVoce(ctxAproximado(), 'machos.pe')).toEqual({ origem: null, aproximado: false, casasVoce: undefined });
    expect(procedenciaDoVoce(ctxAproximado(), undefined)).toEqual({ origem: null, aproximado: false, casasVoce: undefined });
  });
});

describe('CampoNumero: "aproximado" e "≈" em texto', () => {
  it('aproximado: "Calculado pela plataforma (aproximado): ≈ 147 kg MS/@", sem a fórmula', () => {
    const { container } = render(<CampoNumero campo={campoEb} valor="" aoMudar={() => {}} calculado={CALC_EB} />);
    expect(texto(container)).toContain('Calculado pela plataforma (aproximado): ≈ 147 kg MS/@');
    expect(texto(container)).not.toContain(DESCR_EB);
    expect(texto(container)).not.toMatch(/dividido|\(CMS\)|\(GMC\)/);
    expect(texto(container)).not.toContain('147,');
  });

  it('não aproximado: sem "≈" e sem a palavra "aproximado"', () => {
    const { container } = render(<CampoNumero campo={campoGmd} valor="" aoMudar={() => {}} calculado={CALC_GMD} />);
    expect(texto(container)).toContain('Calculado pela plataforma: 1,59 kg/cab./dia');
    expect(texto(container)).not.toContain(DESCR_GMD);
    expect(texto(container)).not.toMatch(/dividido|peso de saída/);
    expect(texto(container)).not.toMatch(/≈|aproximad/i);
  });
});

describe('FraseVoce: "Você (calculado, aproximado)" e "≈" antes do percentual', () => {
  it('aproximado: rótulo, número e percentual levam a marca', () => {
    const { container } = render(<FraseVoce indicador={eb} valor={147} estatistica={estEb} origem="calculado" aproximado casasVoce={0} />);
    expect(texto(container)).toMatch(/^Você \(calculado, aproximado\): ≈ 147 kg MS\/@ · ≈ (menos de 1|\d+)% (acima|abaixo) da média · /);
    expect(container.querySelector('.chip-voce-valor')!.textContent).toBe('≈ 147 kg MS/@');
    expect(container.querySelector('.chip-voce-diferenca')!.textContent).toMatch(/^≈ (menos de 1|\d+)% (acima|abaixo) da média$/);
  });

  it('aproximado e igual à média: a frase continua "Igual à média" (sem "≈" em frente a texto sem número)', () => {
    const { container } = render(<FraseVoce indicador={eb} valor={147} estatistica={{ ...estEb, media: 147 }} origem="calculado" aproximado casasVoce={0} />);
    expect(container.querySelector('.chip-voce-diferenca')!.textContent).toBe('Igual à média');
  });

  it('calculado não aproximado: só "(calculado)", sem "≈"', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.59} estatistica={estGmd} origem="calculado" aproximado={false} casasVoce={2} />);
    expect(texto(container)).toMatch(/^Você \(calculado\): 1,59 kg\/cab\.\/dia · /);
    expect(texto(container)).not.toMatch(/≈|aproximad/i);
  });

  it('digitado: nunca "≈", mesmo se a propriedade vier ligada por engano', () => {
    const { container } = render(<FraseVoce indicador={eb} valor={140} estatistica={estEb} origem="digitado" aproximado />);
    expect(texto(container)).toMatch(/^Você: 140,0 kg MS\/@ · \d+% abaixo da média/);
    expect(texto(container)).not.toMatch(/≈|aproximad/i);
  });
});

describe('Régua, faixas e barras: a marca do aproximado em texto', () => {
  it('Régua aproximada: rótulo "você (calculado, aproximado) ≈ 147" e nome acessível com a palavra', () => {
    const { container } = render(
      <Regua nome="Eficiência biológica" unidade="kg MS/@" casas={2} estatistica={estEb} voce={147} origem="calculado" aproximado casasVoce={0} />,
    );
    expect(texto(container.querySelector('[data-rotulo-regua][data-chave="voce"]')!)).toBe('você (calculado, aproximado) ≈ 147');
    expect(container.querySelector('[data-marcador="voce"]')!.getAttribute('aria-label')).toBe('Você (calculado, aproximado): ≈ 147 kg MS/@');
  });

  it('Régua calculada não aproximada e digitada: sem "≈"', () => {
    const calc = render(<Regua nome="GMD" unidade="kg/cab./dia" casas={1} estatistica={estGmd} voce={1.59} origem="calculado" aproximado={false} casasVoce={2} />);
    expect(texto(calc.container.querySelector('[data-rotulo-regua][data-chave="voce"]')!)).toBe('você (calculado) 1,59');
    expect(calc.container.querySelector('[data-marcador="voce"]')!.getAttribute('aria-label')).toBe('Você (calculado): 1,59 kg/cab./dia');
    cleanup();
    const dig = render(<Regua nome="GMD" unidade="kg/cab./dia" casas={1} estatistica={estGmd} voce={1.59} origem="digitado" />);
    expect(texto(dig.container.querySelector('[data-rotulo-regua][data-chave="voce"]')!)).toBe('você 1,59');
    expect(texto(dig.container)).not.toMatch(/≈|aproximad/i);
  });

  const LINHAS = [
    { rotulo: 'GO', min: 120, media: 140, max: 170, destaque: false },
    { rotulo: 'MT', min: 125, media: 150, max: 190, destaque: false },
  ];

  it('Faixas aproximadas: legenda e nome acessível dizem "calculado, aproximado" e "≈"', () => {
    const { container } = render(<Faixas linhas={LINHAS} unidade="kg MS/@" casas={1} voce={147} origem="calculado" aproximado casasVoce={0} />);
    expect(texto(container)).toContain('Você (calculado, aproximado): ≈ 147 kg MS/@');
    const nome = container.querySelector('[data-faixa-linha]')!.getAttribute('aria-label')!;
    expect(nome).toContain('você (calculado, aproximado) ≈ 147 kg MS/@');
  });

  it('Faixas calculadas não aproximadas e digitadas: sem "≈"', () => {
    const calc = render(<Faixas linhas={LINHAS} unidade="kg MS/@" casas={1} voce={147.5} origem="calculado" aproximado={false} casasVoce={1} />);
    expect(texto(calc.container)).toContain('Você (calculado): 147,5 kg MS/@');
    expect(texto(calc.container)).not.toMatch(/≈|aproximad/i);
    cleanup();
    const dig = render(<Faixas linhas={LINHAS} unidade="kg MS/@" casas={1} voce={147} origem="digitado" />);
    expect(texto(dig.container)).not.toMatch(/≈|aproximad/i);
  });

  it('Barras aproximadas: rótulo do produtor e valor com "≈"; sem a marca quando não aproximado', () => {
    const itens = [{ rotulo: 'GO', valor: 140 }, { rotulo: 'MT', valor: 150 }];
    const ap = render(
      <Barras itens={itens} ufsDestaque={[]} unidade="" casas={1} valorProdutor={147} rotuloProdutor="Você (calculado, aproximado)" produtorAproximado casasProdutor={0} />,
    );
    const voce = ap.container.querySelector('[data-voce]')!;
    expect(voce.getAttribute('aria-label')).toBe('Você (calculado, aproximado): ≈ 147');
    expect(texto(ap.container)).toContain('≈ 147');
    cleanup();
    const ex = render(<Barras itens={itens} ufsDestaque={[]} unidade="" casas={1} valorProdutor={147} rotuloProdutor="Você (calculado)" casasProdutor={1} />);
    expect(ex.container.querySelector('[data-voce]')!.getAttribute('aria-label')).toBe('Você (calculado): 147,0');
    expect(texto(ex.container)).not.toMatch(/≈|aproximad/i);
  });
});

describe('PosicaoIEP (Tabela 24) com valor aproximado', () => {
  const bloco = (c: HTMLElement, id: string) => c.querySelector<HTMLElement>(`[data-indicador-iep="${id}"]`)!;

  it('EB calculada aproximada: frase, régua e legenda dizem "aproximado" e "≈"; a ordem entre as médias dos grupos segue sem "≈"', () => {
    const { container } = render(<PosicaoIEP ctx={ctxAproximado()} />);
    const b = bloco(container, 'eb');
    expect(texto(b.querySelector('.frase-voce')!)).toMatch(/^Você \(calculado, aproximado\): ≈ 147 kg MS\/@ · ≈ (menos de 1|\d+)% (acima|abaixo) da média/);
    expect(texto(b.querySelector('[data-rotulo-regua][data-chave="voce"]')!)).toBe('você (calculado, aproximado) ≈ 147');
    expect(texto(b)).toContain('Valor calculado pela plataforma (aproximado) com os seus outros números.');
    expect(texto(b.querySelector('[data-ordem-iep]')!)).not.toMatch(/≈|aproximad/);
    // o GMC digitado ao lado continua sem marca
    expect(texto(bloco(container, 'gmc'))).not.toMatch(/≈|aproximad/);
  });

  it('GMC calculado e não aproximado: "(calculado)", sem "≈"', () => {
    const { container } = render(<PosicaoIEP ctx={ctxDe({ 'machos.cms': '10,4', 'machos.eb': '134,48' })} />);
    const b = bloco(container, 'gmc');
    expect(texto(b.querySelector('.frase-voce')!)).toMatch(/^Você \(calculado\): 1,16 kg\/cab\.\/dia/);
    expect(texto(b)).toContain('Valor calculado pela plataforma com os seus outros números.');
    expect(texto(b)).not.toMatch(/≈|aproximad/i);
  });
});

describe('página inteira com a caixa de cálculo marcada', () => {
  it('o resultado aproximado aparece como tal no campo e nas figuras (texto, não só cor); o exato não ganha marca', () => {
    window.sessionStorage.clear();
    window.sessionStorage.setItem(
      CHAVE_ARMAZENAMENTO,
      JSON.stringify({ ...ESTADO_INICIAL, calcularAuto: true, valores: { 'machos.cms': '10,4', 'machos.gmc': '1,06', 'machos.peso_entrada': '380', 'machos.peso_saida': '551,2', 'machos.dias_cocho': '108' } }),
    );
    const { container } = renderizarAppAberto();
    const t = texto(container);
    expect(t).toContain('Calculado pela plataforma (aproximado): ≈ 147 kg MS/@');
    expect(t).toContain('Você (calculado, aproximado): ≈ 147 kg MS/@');
    expect(screen.getAllByText(/^você \(calculado, aproximado\) ≈ 147$/).length).toBeGreaterThan(0);
    // o GMD (pesos digitados, 1,59) é calculado e exato: "(calculado)" sem "≈"
    expect(t).toContain('Calculado pela plataforma: 1,59 kg/cab./dia');
    expect(t).not.toMatch(/Você \(calculado\): ≈|Você \(calculado, aproximado\): ≈ 1,5/);
    window.sessionStorage.clear();
  });
});
