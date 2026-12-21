import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { figurasDoCapitulo } from '../src/components/figuras/registro';
import { Renderizador } from '../src/components/figuras/Renderizador';
import { criarContexto } from '../src/lib/selecao';
import { COMPLETOS, PARCIAIS, ctxCom, dados, dadosCorrigidos, doHtml, estadoDoCenario, textoCorrido, textosDe, textosDoElemento } from './ajuda-figuras';

/** Capítulos desta tarefa (os quatro últimos do HTML do cliente) e as figuras de cada um, na ordem do HTML. */
const ORDEM_SANIDADE = ['Figura 91', 'Figura 94', 'Figura 95', 'Figura 97', 'Figura 100', 'Figura 103'];
const ORDEM_INFRA = ['Tabela por estado', 'Figura 105', 'Figura 107', 'Figuras 109 e 111', 'Figura 113', 'Figuras 116 e 117', 'Figura 123', 'Figura 124'];
const CAPITULOS: Record<string, string[]> = { sanidade: ORDEM_SANIDADE, infra: ORDEM_INFRA };

const figura = (capitulo: string, nome: string) => {
  const f = figurasDoCapitulo(capitulo).find((x) => x.fig === nome);
  if (!f) throw new Error(`figura ausente: ${capitulo}:${nome}`);
  return f;
};
const bruta = (capitulo: string, nome: string) => dadosCorrigidos.figuras.find((x) => x.capitulo === capitulo && x.fig === nome)!;

describe('capítulos finais: registro', () => {
  for (const [capitulo, ordem] of Object.entries(CAPITULOS)) {
    it(`${capitulo}: figuras na ordem do HTML, com título e nota do figuras.json (corrigidos)`, () => {
      const lista = figurasDoCapitulo(capitulo);
      expect(lista.map((f) => f.fig)).toEqual(ordem);
      for (const f of lista) {
        expect(f.capitulo).toBe(capitulo);
        expect(f.titulo).toBe(bruta(capitulo, f.fig).titulo);
        expect(f.nota).toBe(bruta(capitulo, f.fig).nota ?? undefined);
        expect(`${f.titulo} ${f.nota ?? ''}`).not.toMatch(/confira|erro de digita|estimad|regra de bolso/i);
      }
    });
  }
});

describe('paridade com o HTML (4 seleções x números do produtor vazios e preenchidos)', () => {
  for (const c of COMPLETOS) {
    describe(c.id, () => {
      const ctx = criarContexto(estadoDoCenario(c), dados.D);
      for (const [capitulo, ordem] of Object.entries(CAPITULOS)) {
        for (const nome of ordem) {
          const alvo = c.cartoes[`${capitulo}:${nome}`];
          it(`${capitulo}:${nome}: conclusão igual ao texto do HTML`, () => {
            expect(textoCorrido(figura(capitulo, nome).conclusao(ctx))).toBe(doHtml(alvo.tk));
          });
          it(`${capitulo}:${nome}: rótulos e valores do gráfico iguais aos do HTML`, () => {
            expect(textosDe(figura(capitulo, nome).grafico(ctx))).toBe(doHtml(alvo.grafico.join(' ')));
          });
        }
      }
    });
  }
});

describe('Sanidade', () => {
  it('nenhuma figura do capítulo lê o número do produtor (meKeys vazio): a mortalidade fica em Índices técnicos', () => {
    for (const nome of ORDEM_SANIDADE) expect(dados.figuras.find((x) => x.capitulo === 'sanidade' && x.fig === nome)?.meKeys).toEqual([]);
    expect(dados.figuras.find((x) => x.capitulo === 'indices' && x.fig === 'Tabela 38')?.meKeys).toEqual(['mort']);
  });

  it('nenhuma chamada `custom` no capítulo; o desenho do capítulo é todo do mapeador genérico', () => {
    for (const nome of ORDEM_SANIDADE) {
      expect(bruta('sanidade', nome).chamadas.map((c) => c.motor), nome).not.toContain('custom');
      expect(figura('sanidade', nome).graficoProprio, nome).toBe(false);
    }
  });

  it('a rosca da Figura 103 mostra as três fatias', () => {
    const { container } = render(<>{figura('sanidade', 'Figura 103').grafico(criarContexto(estadoDoCenario(COMPLETOS[0]), dados.D))}</>);
    expect(container.querySelectorAll('[data-arco]')).toHaveLength(3);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Infraestrutura
// ---------------------------------------------------------------------------------------------------------------

/** Texto da chamada `custom` do HTML (marcas tiradas): o que a peça em JSX precisa dizer. */
const textoDoCustom = (html: string) => normalizarTexto(new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '');
const normalizarTexto = (t: string) => t.replace(/\s+/g, ' ').trim();

describe('Infraestrutura: peças `custom` recriadas em JSX', () => {
  it('nenhuma peça usa HTML solto: o código das figuras não tem dangerouslySetInnerHTML nem innerHTML', async () => {
    const { readFileSync } = await import('node:fs');
    for (const arq of ['infra', 'pessoas', 'iep', 'pecas', 'sanidade']) {
      let fonte = '';
      try {
        fonte = readFileSync(`src/components/figuras/${arq}.tsx`, 'utf8');
      } catch {
        continue; // ainda não existe
      }
      expect(fonte, arq).not.toMatch(/dangerouslySetInnerHTML|innerHTML/);
    }
  });

  it('Figuras 109/111 e 116/117: as chamadas custom do JSON são cabeçalhos; o texto de cada um aparece, na ordem, entre as roscas', () => {
    const casos: [string, string[]][] = [
      ['Figuras 109 e 111', ['Cocho', 'Baia']],
      ['Figuras 116 e 117', ['Coleta', 'Enriquecimento do resíduo']],
    ];
    for (const [nome, titulos] of casos) {
      const motores = bruta('infra', nome).chamadas.map((c) => c.motor);
      expect(motores, nome).toEqual(['custom', 'donut', 'custom', 'donut']);
      const customs = bruta('infra', nome).chamadas.filter((c) => c.motor === 'custom').map((c) => textoDoCustom(c.args[0] as string));
      expect(customs, nome).toEqual(titulos);
      const { container } = render(<>{figura('infra', nome).grafico(ctxCom([]))}</>);
      const titulosDesenhados = [...container.querySelectorAll('h4')].map((h) => h.textContent);
      expect(titulosDesenhados, nome).toEqual(titulos);
      // ordem: título, rosca, título, rosca
      const filhos = [...container.firstElementChild!.children].map((bloco) => [bloco.querySelector('h4')?.textContent, bloco.querySelectorAll('[data-arco]').length]);
      expect(filhos.map(([t]) => t)).toEqual(titulos);
      expect(filhos.every(([, n]) => (n as number) >= 2)).toBe(true);
    }
  });

  it('Tabela por estado: o custom do JSON são os botões Águas e Seca', () => {
    const c = bruta('infra', 'Tabela por estado').chamadas;
    expect(c.map((x) => x.motor)).toEqual(['custom', 'spans']);
    expect(textoDoCustom(c[0].args[0] as string)).toBe('ÁguasSeca');
  });
});

describe('Infraestrutura: espaço por animal, botões Águas e Seca', () => {
  const abrir = (ufs: string[] = []) => render(<Renderizador figura={figura('infra', 'Tabela por estado')} ctx={ctxCom(ufs)} />);
  const linhas = (c: HTMLElement) => [...c.querySelectorAll('[data-faixa-linha-externa]')].map((l) => l.textContent);

  it('abre nas águas, com os dois botões `aria-pressed`', () => {
    abrir();
    const aguas = screen.getByRole('button', { name: 'Águas' });
    const seca = screen.getByRole('button', { name: 'Seca' });
    expect(aguas).toHaveAttribute('aria-pressed', 'true');
    expect(seca).toHaveAttribute('aria-pressed', 'false');
    expect(aguas.tagName).toBe('BUTTON');
  });

  it('clicar em Seca troca o gráfico (MT cai de 48,6 para 23,6 m²) e o botão; voltar às águas devolve', async () => {
    const user = userEvent.setup();
    const { container } = abrir();
    expect(linhas(container).find((l) => l?.startsWith('MT'))).toBe('MT48,6 m²');
    await user.click(screen.getByRole('button', { name: 'Seca' }));
    expect(screen.getByRole('button', { name: 'Seca' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Águas' })).toHaveAttribute('aria-pressed', 'false');
    expect(linhas(container).find((l) => l?.startsWith('MT'))).toBe('MT23,6 m²');
    expect(linhas(container).find((l) => l?.startsWith('PR'))).toBe('PR9,1 m²');
    await user.click(screen.getByRole('button', { name: 'Águas' }));
    expect(linhas(container).find((l) => l?.startsWith('PR'))).toBe('PR5,0 m²');
  });

  it('a conclusão não depende do período; estados selecionados ficam em destaque nos dois', async () => {
    const user = userEvent.setup();
    const { container } = abrir(['GO', 'MT']);
    const antes = container.querySelector('p.text-lg')?.textContent;
    expect(container.querySelectorAll('[data-destaque]')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Seca' }));
    expect(container.querySelector('p.text-lg')?.textContent).toBe(antes);
    expect(container.querySelectorAll('[data-destaque]')).toHaveLength(2);
  });

  it('o "Você" não aparece (nenhum número do produtor entra neste gráfico)', () => {
    const { container } = render(<Renderizador figura={figura('infra', 'Tabela por estado')} ctx={ctxCom(['GO'], { 'extras.capacidade': '8000', 'extras.colaboradores': '35' })} />);
    expect(container.textContent).not.toMatch(/Você/);
  });

  for (const c of PARCIAIS.filter((x) => x.lot === 1)) {
    it(`${c.id}: com Seca escolhida, texto igual ao do HTML (conclusão e gráfico)`, async () => {
      const user = userEvent.setup();
      const alvo = c.cartoes['infra:Tabela por estado'];
      const ctx = criarContexto(estadoDoCenario(c), dados.D);
      const { container } = render(<div>{figura('infra', 'Tabela por estado').grafico(ctx)}</div>);
      await user.click(screen.getByRole('button', { name: 'Seca' }));
      expect(textoCorrido(figura('infra', 'Tabela por estado').conclusao(ctx))).toBe(doHtml(alvo.tk));
      expect(textosDoElemento(container)).toBe(doHtml(alvo.grafico.join(' ')));
    });
  }

  it('estado sem linha na tabela ("AC e RJ") avisa na conclusão, como o HTML', () => {
    const t = textoCorrido(figura('infra', 'Tabela por estado').conclusao(ctxCom(['AC', 'RJ'])));
    expect(t).toContain('AC e RJ não aparecem neste recorte.');
  });
  it('frases por estado usam "Em UF" (nunca "No UF"), com 1 casa e m²', () => {
    const t = textoCorrido(figura('infra', 'Tabela por estado').conclusao(ctxCom(['GO', 'PR', 'MT'])));
    expect(t).toContain('Em GO, 19,9 m² nas águas e 12,3 m² na seca.');
    expect(t).toContain('Em PR, 5,0 m² nas águas e 9,1 m² na seca.');
    expect(t).not.toMatch(/\bNo [A-Z]{2}\b/);
  });
});
