import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Faixas } from '../src/components/graficos/Faixas';
import { Regua } from '../src/components/graficos/Regua';
import { base2026, estatisticaDaAmostra } from '../src/data/base';

const estGmd = estatisticaDaAmostra(base2026, 'machos', 'gmd')!;
const estEb = estatisticaDaAmostra(base2026, 'femeas', 'eb')!;

const pos = (el: Element) => Number.parseFloat((el as HTMLElement).style.getPropertyValue('--pos'));
const marcador = (c: HTMLElement, chave: string) => c.querySelector(`[data-marcador="${chave}"]`);

function Gmd({ voce }: { voce: number | null }) {
  return <Regua nome="GMD machos" unidade="kg/cab./dia" casas={1} estatistica={estGmd} voce={voce} />;
}

describe('Regua com GMD machos (média = mediana)', () => {
  it('mostra o nome, a média no cabeçalho e os rótulos mín., mediana, média e máx.', () => {
    render(<Gmd voce={null} />);
    expect(screen.getByText('GMD machos')).toBeInTheDocument();
    expect(screen.getByText('mín. 1,3')).toBeInTheDocument();
    expect(screen.getByText('mediana 1,6')).toBeInTheDocument();
    expect(screen.getByText('máx. 2,2')).toBeInTheDocument();
    expect(screen.getByText('média 1,6')).toBeInTheDocument();
    expect(screen.queryByText(/você/i)).not.toBeInTheDocument();
  });

  it('mín. e máx. ficam na linha 1, a mediana na 2 e a média na 3 (a Montserrat é larga: mín. e mediana se tocariam na linha 1)', () => {
    const { container } = render(<Gmd voce={null} />);
    const linha = (t: string) => screen.getByText(t).closest('[data-linha]')!.getAttribute('data-linha');
    expect(linha('mín. 1,3')).toBe('1');
    expect(linha('máx. 2,2')).toBe('1');
    expect(linha('mediana 1,6')).toBe('2');
    expect(linha('média 1,6')).toBe('3');
    expect(container.querySelectorAll('[data-rotulo-regua]')).toHaveLength(4);
  });

  it('desenha círculo (média), traço (mediana) e faixa mín-máx, cada um com texto acessível', () => {
    const { container } = render(<Gmd voce={null} />);
    expect(marcador(container as HTMLElement, 'media')?.getAttribute('aria-label')).toBe('Média: 1,6 kg/cab./dia');
    expect(marcador(container as HTMLElement, 'mediana')?.getAttribute('aria-label')).toBe('Mediana: 1,6 kg/cab./dia');
    expect(container.querySelector('[data-faixa]')?.getAttribute('aria-label')).toBe('Mínimo a máximo: 1,3 a 2,2 kg/cab./dia');
    expect(marcador(container as HTMLElement, 'voce')).toBeNull();
    // média = círculo, mediana = traço: formas diferentes, não só cor
    expect(marcador(container as HTMLElement, 'media')?.className).toContain('regua-media');
    expect(marcador(container as HTMLElement, 'mediana')?.className).toContain('regua-mediana');
  });

  it('marcadores de média e mediana na mesma posição (1,6)', () => {
    const { container } = render(<Gmd voce={null} />);
    expect(pos(marcador(container as HTMLElement, 'media')!)).toBeCloseTo(pos(marcador(container as HTMLElement, 'mediana')!), 6);
  });
});

describe('Regua com o produtor', () => {
  it('dentro da amostra: losango "Você" com texto acessível, sem contorno nos extremos', () => {
    const { container } = render(<Gmd voce={1.7} />);
    const v = marcador(container as HTMLElement, 'voce')!;
    expect(v.getAttribute('aria-label')).toBe('Você: 1,7 kg/cab./dia');
    expect(v.className).toContain('regua-voce');
    expect(screen.getByText('você 1,7')).toBeInTheDocument();
    expect(container.querySelector('[data-contorno]')).toBeNull();
  });

  it('acima do máximo: eixo esticado, contorno em "máx.", nenhum alerta nem aviso de erro', () => {
    const { container } = render(<Gmd voce={3.0} />);
    expect(marcador(container as HTMLElement, 'voce')).not.toBeNull();
    expect(pos(marcador(container as HTMLElement, 'voce')!)).toBeLessThan(100);
    expect(pos(marcador(container as HTMLElement, 'voce')!)).toBeGreaterThan(pos(marcador(container as HTMLElement, 'mediana')!));
    expect(screen.getByText('máx. 2,2').closest('[data-contorno]')).not.toBeNull();
    expect(screen.getByText('mín. 1,3').closest('[data-contorno]')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(container.textContent).not.toMatch(/confira|digita|erro|fora d/i);
  });

  it('abaixo do mínimo: contorno em "mín." e sem mensagem de erro', () => {
    const { container } = render(<Gmd voce={1.0} />);
    expect(screen.getByText('mín. 1,3').closest('[data-contorno]')).not.toBeNull();
    expect(screen.getByText('máx. 2,2').closest('[data-contorno]')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(container.textContent).not.toMatch(/confira|digita|erro|fora d/i);
  });

  it('destaqueFora=false não desenha contorno', () => {
    const { container } = render(
      <Regua nome="GMD" unidade="kg" casas={1} estatistica={estGmd} voce={3} destaqueFora={false} />,
    );
    expect(container.querySelector('[data-contorno]')).toBeNull();
  });

  it('valores 0, negativo ou nulo não desenham "Você"', () => {
    for (const v of [null, 0, -2]) {
      const { container, unmount } = render(<Gmd voce={v} />);
      expect(marcador(container as HTMLElement, 'voce')).toBeNull();
      expect(screen.queryByText(/^você/)).toBeNull();
      unmount();
    }
  });
});

describe('Regua com EB fêmeas (média 173,8 < mediana 174,0)', () => {
  it('mostra os dois rótulos em linhas diferentes e a média à esquerda da mediana', () => {
    const { container } = render(
      <Regua nome="EB fêmeas" unidade="kg MS/@" casas={1} estatistica={estEb} voce={null} />,
    );
    expect(screen.getByText('mediana 174,0')).toBeInTheDocument();
    expect(screen.getByText('média 173,8')).toBeInTheDocument();
    expect(pos(marcador(container as HTMLElement, 'media')!)).toBeLessThan(pos(marcador(container as HTMLElement, 'mediana')!));
  });
});

describe('Regua com média ausente ou estatística vazia', () => {
  it('média nula: sem círculo, sem rótulo "média" e sem "média" no cabeçalho', () => {
    const { container } = render(
      <Regua nome="X" unidade="kg" casas={1} estatistica={{ ...estGmd, media: null }} voce={1.7} />,
    );
    expect(marcador(container as HTMLElement, 'media')).toBeNull();
    expect(screen.queryByText(/média/)).toBeNull();
    expect(marcador(container as HTMLElement, 'mediana')).not.toBeNull();
  });

  it('estatística sem mínimo nem máximo: não quebra', () => {
    const vazia = { min: null, media: null, mediana: null, max: null, q1: null, q3: null, n: null };
    const { container } = render(<Regua nome="X" unidade="kg" casas={1} estatistica={vazia} voce={null} />);
    expect(container.querySelector('[data-faixa]')).toBeNull();
  });
});

describe('Faixas', () => {
  const linhas = [
    { rotulo: 'MT', min: 0.07, media: 0.5, max: 1.3 },
    { rotulo: 'GO', min: 0.1, media: 0.4, max: 0.9, destaque: true },
    { rotulo: 'Geral', min: 0.07, media: 0.43, max: 1.3 },
  ];

  it('uma linha por rótulo, com a média impressa e a faixa mín–máx acessível', () => {
    const { container } = render(<Faixas linhas={linhas} unidade="%" casas={2} />);
    expect(screen.getByText('MT')).toBeInTheDocument();
    expect(screen.getByText('0,50%')).toBeInTheDocument();
    const faixas = container.querySelectorAll('[data-faixa-linha]');
    expect(faixas).toHaveLength(3);
    expect(faixas[0].getAttribute('aria-label')).toBe('MT: de 0,07% a 1,30%, média 0,50%');
  });

  it('desenha o traço do "você" na posição proporcional ao eixo de 0 até o maior valor × 1,03', () => {
    const { container } = render(<Faixas linhas={linhas} unidade="%" casas={2} voce={0.65} />);
    const tracos = container.querySelectorAll('[data-voce-faixa]');
    expect(tracos).toHaveLength(3);
    for (const t of tracos) expect(pos(t)).toBeCloseTo((0.65 / (1.3 * 1.03)) * 100, 3);
    expect(tracos[0].className).toContain('faixa-voce');
    expect(screen.getByText(/Você: 0,65%/)).toBeInTheDocument();
  });

  it('você acima do maior máximo estica o eixo, sem aviso', () => {
    const { container } = render(<Faixas linhas={linhas} unidade="%" casas={2} voce={2.6} />);
    const t = container.querySelector('[data-voce-faixa]')!;
    expect(pos(t)).toBeCloseTo(100 / 1.03, 3);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(container.textContent).not.toMatch(/confira|digita|erro/i);
  });

  it('sem você, não há traço; estado selecionado fica em destaque e é anunciado', () => {
    const { container } = render(<Faixas linhas={linhas} unidade="%" casas={2} />);
    expect(container.querySelector('[data-voce-faixa]')).toBeNull();
    expect(container.querySelector('[data-destaque]')?.textContent).toContain('GO');
    expect(container.querySelectorAll('[data-faixa-linha]')[1].getAttribute('aria-label')).toBe(
      'GO, selecionado: de 0,10% a 0,90%, média 0,40%',
    );
  });

  it('lista vazia não desenha nada', () => {
    const { container } = render(<Faixas linhas={[]} unidade="%" casas={2} voce={1} />);
    expect(container.firstChild).toBeNull();
  });
});

describe('origem do "Você" calculado (régua e faixas)', () => {
  it('Regua calculada: marca e rótulo dizem "calculado" em texto', () => {
    const { container } = render(
      <Regua nome="GMD machos" unidade="kg/cab./dia" casas={1} estatistica={estGmd} voce={1.9} origem="calculado" />,
    );
    expect(marcador(container as HTMLElement, 'voce')?.getAttribute('aria-label')).toBe('Você (calculado): 1,9 kg/cab./dia');
    expect(screen.getByText('você (calculado) 1,9')).toBeInTheDocument();
  });

  it('Regua digitada (ou sem origem) continua como era', () => {
    const { container } = render(
      <Regua nome="GMD machos" unidade="kg/cab./dia" casas={1} estatistica={estGmd} voce={1.9} origem="digitado" />,
    );
    expect(marcador(container as HTMLElement, 'voce')?.getAttribute('aria-label')).toBe('Você: 1,9 kg/cab./dia');
    expect(screen.getByText('você 1,9')).toBeInTheDocument();
  });

  it('Faixas calculada: a legenda diz "Você (calculado): …"', () => {
    const linhas = [{ rotulo: 'GO', min: 0.5, media: 0.8, max: 1.2, destaque: false }];
    render(<Faixas linhas={linhas} unidade="%" casas={2} voce={0.65} origem="calculado" />);
    expect(screen.getByText(/Você \(calculado\): 0,65%/)).toBeInTheDocument();
  });
});
