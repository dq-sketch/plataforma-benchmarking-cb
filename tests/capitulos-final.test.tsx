import { readFileSync } from 'node:fs';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { AVISO_FIGURA_QUEBRADA } from '../src/components/figuras/Renderizador';
import { UFS } from '../src/data/indicadores';
import { CAPITULOS as CAPITULOS_DA_PAGINA } from '../src/lib/capitulos';
import { CHAVE_ARMAZENAMENTO, ESTADO_INICIAL } from '../src/state/pagina';
import { figurasDoCapitulo } from '../src/components/figuras/registro';
import { Renderizador } from '../src/components/figuras/Renderizador';
import { razaoContraste } from '../src/lib/contraste';
import { FORCA_COM_TEXTO_CLARO, forcaDaCelula, NOTA_IEP_DO_PRODUTOR } from '../src/components/figuras/iep';
import { criarContexto } from '../src/lib/selecao';
import { tabelaDoRelatorio } from './ajuda-relatorio';
import { COMPLETOS, PARCIAIS, ctxCom, dados, dadosCorrigidos, doHtml, estadoDoCenario, renderizarAppAberto, textoCorrido, textosDe, textosDoElemento } from './ajuda-figuras';

/** Capítulos desta tarefa (os quatro últimos do HTML do cliente) e as figuras de cada um, na ordem do HTML. */
const ORDEM_SANIDADE = ['Figura 91', 'Figura 94', 'Figura 95', 'Figura 97', 'Figura 100', 'Figura 103'];
const ORDEM_INFRA = ['Tabela por estado', 'Figura 105', 'Figura 107', 'Figuras 109 e 111', 'Figura 113', 'Figuras 116 e 117', 'Figura 123', 'Figura 124'];
const ORDEM_PESSOAS = ['Figura 127', 'Tabela 39', 'Figura 129', 'Figura 134'];
const ORDEM_IEP = ['Tabela 24', 'Tabela 25', 'Tabelas 26 e 27', 'Tabela 28'];
const CAPITULOS: Record<string, string[]> = { sanidade: ORDEM_SANIDADE, infra: ORDEM_INFRA, pessoas: ORDEM_PESSOAS, iep: ORDEM_IEP };
/** Figuras do IEP cuja paridade tem exceção nomeada (enquadramento do produtor): testadas à parte, abaixo. */
const EXCECAO_IEP = ['Tabela 24'];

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
          if (capitulo === 'iep' && EXCECAO_IEP.includes(nome)) continue;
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
      const titulosDesenhados = [...container.querySelectorAll('h5')].map((h) => h.textContent);
      expect(titulosDesenhados, nome).toEqual(titulos);
      // ordem: título, rosca, título, rosca
      const filhos = [...container.firstElementChild!.children].map((bloco) => [bloco.querySelector('h5')?.textContent, bloco.querySelectorAll('[data-arco]').length]);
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

// ---------------------------------------------------------------------------------------------------------------
// Pessoas
// ---------------------------------------------------------------------------------------------------------------

describe('Pessoas: capacidade e colaboradores do produtor', () => {
  const CAP = 'extras.capacidade';
  const COLAB = 'extras.colaboradores';
  const grafico = (nome: string, valores: Record<string, string> = {}, ufs: string[] = []) =>
    render(<div>{figura('pessoas', nome).grafico(ctxCom(ufs, valores))}</div>).container;
  const conclusao = (nome: string, valores: Record<string, string> = {}) => textoCorrido(figura('pessoas', nome).conclusao(ctxCom([], valores)));
  const emDestaque = (c: HTMLElement) =>
    [...c.querySelectorAll('[data-destaque]')].map((e) => e.closest('div.grid')?.querySelector('[data-rotulo]')?.getAttribute('data-rotulo'));
  const rotulos = (c: HTMLElement) => [...c.querySelectorAll('[data-rotulo]')].map((e) => e.getAttribute('data-rotulo'));
  const FAIXAS = ['Até 1.500', '1.501 a 3.000', '3.001 a 5.000', '5.001 a 10.000', '10.001 a 20.000', 'Acima de 20.000'];

  it('Tabela 39 e Figura 129 estão marcadas como gráfico próprio (leem o produtor) e as outras duas não', () => {
    expect(figura('pessoas', 'Tabela 39').graficoProprio).toBe(true);
    expect(figura('pessoas', 'Figura 129').graficoProprio).toBe(true);
    expect(figura('pessoas', 'Figura 127').graficoProprio).toBe(false);
    expect(figura('pessoas', 'Figura 134').graficoProprio).toBe(false);
    for (const nome of ['Tabela 39', 'Figura 129']) expect(bruta('pessoas', nome).meKeys).toEqual(['cap', 'colab']);
  });

  describe.each(['Tabela 39', 'Figura 129'])('%s: faixa de porte pela capacidade (limite pertence à faixa de baixo)', (nome) => {
    it.each([
      ['1', 0],
      ['1500', 0],
      ['1501', 1],
      ['3000', 1],
      ['3001', 2],
      ['5000', 2],
      ['5001', 3],
      ['10000', 3],
      ['10001', 4],
      ['20000', 4],
      ['20001', 5],
      ['8000', 3],
    ])('capacidade %s destaca só a faixa %i', (cap, i) => {
      expect(emDestaque(grafico(nome, { [CAP]: cap }))).toEqual([FAIXAS[i]]);
    });

    it('sem capacidade válida (vazio, 0, negativo, texto) nenhuma faixa é destacada', () => {
      for (const v of [undefined, '', '0', '-5', 'abc']) {
        expect(emDestaque(grafico(nome, v === undefined ? {} : { [CAP]: v })), String(v)).toEqual([]);
      }
    });

    it('colaboradores sozinhos não destacam faixa; estados selecionados não destacam as faixas (sem sigla)', () => {
      expect(emDestaque(grafico(nome, { [COLAB]: '35' }))).toEqual([]);
      expect(emDestaque(grafico(nome, {}, ['GO', 'TO']))).toEqual([]);
    });
  });

  describe('Tabela 39: conclusão com os colaboradores', () => {
    it('só com colaboradores válidos: "Você informou N colaboradores no confinamento."', () => {
      expect(conclusao('Tabela 39', { [COLAB]: '35' })).toContain('Você informou 35 colaboradores no confinamento.');
      expect(conclusao('Tabela 39', { [COLAB]: '1' })).toContain('Você informou 1 colaborador no confinamento.');
      for (const v of [undefined, '', '0', '-2', 'xyz']) {
        expect(conclusao('Tabela 39', v === undefined ? {} : { [COLAB]: v }), String(v)).not.toMatch(/Você/);
      }
    });
    it('a capacidade sozinha destaca a faixa mas não escreve nada sobre o produtor', () => {
      expect(conclusao('Tabela 39', { [CAP]: '8000' })).not.toMatch(/Você/);
    });
    it('nenhuma barra "Você" no gráfico (o HTML só destaca a faixa)', () => {
      expect(grafico('Tabela 39', { [CAP]: '8000', [COLAB]: '35' }).textContent).not.toMatch(/Você/);
    });
  });

  describe('Figura 129: bois confinados por colaborador', () => {
    it('com capacidade e colaboradores: barra "Você" depois das 6 faixas, com capacidade ÷ colaboradores (8000 ÷ 35 = 229)', () => {
      const c = grafico('Figura 129', { [CAP]: '8000', [COLAB]: '35' });
      expect(rotulos(c)).toEqual([...FAIXAS, 'Você']);
      expect(c.querySelector('[data-voce]')?.getAttribute('aria-label')).toBe('Você: 229');
      expect(emDestaque(c)).toEqual(['5.001 a 10.000']);
      expect(conclusao('Figura 129', { [CAP]: '8000', [COLAB]: '35' })).toContain('Você tem 229 cabeças por colaborador.');
    });
    it('os dois números são necessários: só um deles (ou nenhum) não desenha "Você" nem escreve a frase', () => {
      for (const valores of [{ [CAP]: '8000' }, { [COLAB]: '35' }, {} as Record<string, string>, { [CAP]: '8000', [COLAB]: '0' }, { [CAP]: '0', [COLAB]: '35' }, { [CAP]: '-8000', [COLAB]: '35' }, { [CAP]: '8000', [COLAB]: 'abc' }]) {
        const c = grafico('Figura 129', valores);
        expect(rotulos(c), JSON.stringify(valores)).toEqual(FAIXAS);
        expect(c.querySelector('[data-voce]')).toBeNull();
        expect(conclusao('Figura 129', valores), JSON.stringify(valores)).not.toMatch(/Você/);
      }
    });
    it('1 cabeça por colaborador usa o singular; o eixo cresce com valor acima de todas as faixas, sem aviso', () => {
      expect(conclusao('Figura 129', { [CAP]: '10', [COLAB]: '10' })).toContain('Você tem 1 cabeça por colaborador.');
      const c = grafico('Figura 129', { [CAP]: '300000', [COLAB]: '10' });
      expect(c.querySelector('[data-voce]')?.getAttribute('aria-label')).toBe('Você: 30.000');
      expect(c.textContent).not.toMatch(/confira|erro/i);
    });
    it('a barra do produtor mora sozinha entre as faixas e os estados, sem cálculo de percentual nem posição estimada', () => {
      const c = grafico('Figura 129', { [CAP]: '8000', [COLAB]: '35' });
      expect(c.textContent).not.toMatch(/melhor que|pior que|estimad|esperad/i);
    });
  });
});

// ---------------------------------------------------------------------------------------------------------------
// IEP
// ---------------------------------------------------------------------------------------------------------------

describe('IEP: tabelas como publicadas; na Tabela 24 o produtor aparece entre as médias dos grupos, nunca dentro de um grupo', () => {
  const ctxMe = (ufs: string[] = []) => ctxCom(ufs, { 'machos.gmc': '1,1', 'machos.eb': '147,3', 'extras.capacidade': '8000' });
  const cartao = (nome: string, ctx = ctxCom([])) => `${textoCorrido(figura('iep', nome).conclusao(ctx))} ${textosDe(figura('iep', nome).grafico(ctx))}`;
  const gabarito = (id: string, nome: string) => COMPLETOS.find((c) => c.id === id)!.cartoes[`iep:${nome}`];

  const NOTA = 'O relatório não publica os valores de corte dos grupos do IEP; por isso não dizemos em qual grupo o seu confinamento está.';
  /** O que nenhum texto do capítulo pode dizer: em que grupo o produtor está, percentil dele, IEP ou posição estimados ("percentil" sozinho é a descrição do método no relatório). */
  const PROIBIDO = /você está|voce esta|você estaria|seu IEP|sua posição no IEP|IEP estimado|estimad|percentil em|seu percentil|percentil estimado|≈|pertence ao grupo|se enquadra|no grupo de eficiência|informe|aproxima|interpolad|confira/i;

  it('a nota sobre os valores de corte dos grupos é a constante do módulo e aparece uma vez só no capítulo', () => {
    expect(NOTA_IEP_DO_PRODUTOR).toBe(NOTA);
    const { container } = render(
      <>
        {ORDEM_IEP.map((n) => (
          <Renderizador key={n} figura={figura('iep', n)} ctx={ctxMe(['GO'])} />
        ))}
      </>,
    );
    expect(container.textContent!.split(NOTA)).toHaveLength(2);
    expect(container.querySelectorAll('[data-nota-iep]')).toHaveLength(1);
    expect(container.textContent).not.toContain('não é calculada aqui');
  });

  it('nenhum cartão do capítulo diz em que grupo o produtor está, nem fala de percentil ou IEP estimado (só a Tabela 24 fala com o produtor)', () => {
    for (const ufs of [[], ['GO'], ['GO', 'TO', 'MT'], ['AC', 'RJ']]) {
      for (const ctx of [ctxCom(ufs), ctxMe(ufs)]) {
        for (const nome of ORDEM_IEP) {
          const f = figura('iep', nome);
          const t = `${f.titulo} ${f.nota ?? ''} ${cartao(nome, ctx)}`.replaceAll(NOTA, '');
          expect(t, nome).not.toMatch(PROIBIDO);
          if (nome !== 'Tabela 24') expect(t, nome).not.toMatch(/você|voce|\bseu\b|\bsua\b|\bseus\b/i);
        }
      }
    }
  });

  it('as Tabelas 25, 26 e 27 e 28 não mudam com GMC, EB e capacidade digitados; a Tabela 24 só acrescenta o bloco do produtor', () => {
    for (const nome of ['Tabela 25', 'Tabelas 26 e 27', 'Tabela 28']) {
      expect(cartao(nome, ctxMe(['GO', 'TO'])), nome).toBe(cartao(nome, ctxCom(['GO', 'TO'])));
    }
    const { container } = render(<>{figura('iep', 'Tabela 25').grafico(ctxMe())}</>);
    expect(container.querySelector('[data-destaque]')).toBeNull();
    expect(container.querySelector('[data-voce]')).toBeNull();
    // a conclusão da Tabela 24 também não muda com os números digitados
    expect(textoCorrido(figura('iep', 'Tabela 24').conclusao(ctxMe()))).toBe(textoCorrido(figura('iep', 'Tabela 24').conclusao(ctxCom([]))));
  });

  it('o JSON marca gmc e eb como campos lidos pelas Tabelas 24 e 25, e nenhuma delas os lê aqui (exceção explícita no guarda)', () => {
    for (const nome of ['Tabela 24', 'Tabela 25']) {
      expect(bruta('iep', nome).meKeys).toEqual(['gmc', 'eb']);
      expect(figura('iep', nome).graficoProprio, nome).toBe(nome === 'Tabela 24');
    }
  });

  describe('Tabela 24: exceção nomeada de paridade', () => {
    const vazio = 'ufs=nenhum|me=vazio';
    const cheio = 'ufs=nenhum|me=preenchido';

    it('com campos vazios, a conclusão é a do HTML; o gráfico começa pelos cartões do HTML (sem a caixa "Informe seu GMC…") e termina com a nota dos cortes', () => {
      const alvo = gabarito(vazio, 'Tabela 24');
      expect(textoCorrido(figura('iep', 'Tabela 24').conclusao(ctxCom([])))).toBe(doHtml(alvo.tk));
      const html = doHtml(alvo.grafico.join(' '));
      const caixa = html.indexOf('Informe seu');
      expect(caixa).toBeGreaterThan(0);
      expect(html.slice(caixa)).toBe('Informe seu GMC e sua eficiência biológica em "Seus índices" para estimar seu IEP.');
      const nosso = textosDe(figura('iep', 'Tabela 24').grafico(ctxCom([])));
      expect(nosso.startsWith(html.slice(0, caixa))).toBe(true);
      expect(nosso.endsWith(NOTA)).toBe(true);
      expect(nosso).not.toMatch(/Você:|você \d/);
    });

    it('com GMC e EB digitados o HTML dizia "você estaria no grupo…" e "Seu IEP estimado…"; aqui o "Você" aparece entre as médias dos grupos, sem grupo nem percentil', () => {
      const alvo = gabarito(cheio, 'Tabela 24');
      expect(alvo.tk).toContain('Pelos seus números, você estaria no grupo de média eficiência (IEP estimado 49).');
      const html = doHtml(alvo.grafico.join(' '));
      expect(html).toContain('Seu IEP estimado: 49 de 100. Percentil em GMC ≈ 50; em eficiência biológica ≈ 48.');
      const semProdutor = doHtml(alvo.tk).replace(/ Pelos seus números, você estaria no grupo de .*?\(IEP estimado \d+\)\./, '');
      expect(textoCorrido(figura('iep', 'Tabela 24').conclusao(ctxMe()))).toBe(semProdutor);
      const nosso = textosDe(figura('iep', 'Tabela 24').grafico(ctxMe()));
      expect(nosso.startsWith(html.slice(0, html.indexOf('Seu IEP estimado')))).toBe(true);
      expect(nosso).toContain('Você: 1,1 kg/cab./dia');
      expect(nosso).toContain('Você: 147,3 kg MS/@');
      expect(nosso).toContain('Mesmo valor da média publicada do grupo de eficiência média (1,1)');
      expect(nosso).toContain('Entre a média do grupo de eficiência média (143,0) e a do grupo de eficiência baixa (156,5)');
      expect(nosso.replaceAll(NOTA, '')).not.toMatch(PROIBIDO);
    });

    it('valor calculado aproximado: só o rótulo de origem do próprio "Você" ganha "≈"/"aproximado"; as proibições de grupo, percentil e estimativa seguem valendo', () => {
      const ctx = criarContexto({ ...ESTADO_INICIAL, calcularAuto: true, valores: { 'machos.cms': '10,4', 'machos.gmc': '1,06' } }, dados.D);
      expect(ctx.detalhe('machos.eb')).toMatchObject({ origem: 'calculado', aproximado: true });
      const nosso = textosDe(figura('iep', 'Tabela 24').grafico(ctx)).replaceAll(NOTA, '');
      expect(nosso).toContain('Você (calculado, aproximado): ≈ 147 kg MS/@');
      // a única relaxação: o rótulo de origem do número do produtor, o "≈" que o precede e o "≈" do percentual dele
      const semRotuloDeOrigem = nosso
        .replaceAll(/Você \(calculado, aproximado\): ≈ [\d.,]+ [^·]+/g, 'Você: ')
        .replaceAll(/· ≈ (?:menos de 1|\d+)% (?:acima|abaixo) da média/g, '· ')
        .replaceAll('você (calculado, aproximado) ≈', 'você')
        .replaceAll('Valor calculado pela plataforma (aproximado) com', 'Valor calculado pela plataforma com');
      expect(semRotuloDeOrigem).not.toMatch(PROIBIDO);
      // fora desse rótulo, "≈" e "aproxima" continuam proibidos: um "≈" solto (como "percentil ≈ 50") é pego
      expect(`${semRotuloDeOrigem} Percentil em GMC ≈ 50`).toMatch(PROIBIDO);
      expect(`${semRotuloDeOrigem} valor aproximado do grupo`).toMatch(PROIBIDO);
    });

    it('os três grupos: GMC, EB e R$ por @ com 2 casas, exatamente como a Tabela 24 do relatório, com título "Eficiência baixa/média/alta"', () => {
      const { container } = render(<>{figura('iep', 'Tabela 24').grafico(ctxCom([]))}</>);
      const cards = [...container.querySelectorAll('[data-grupos-iep] > div')];
      expect(cards.map((c) => c.querySelector('h5')?.textContent)).toEqual(['Eficiência baixa', 'Eficiência média', 'Eficiência alta']);
      expect(cards.map((c) => [...c.querySelectorAll('span')].map((s) => s.textContent))).toEqual([
        ['1,0', '156,5', '234,86'],
        ['1,1', '143,0', '203,68'],
        ['1,2', '136,2', '183,39'],
      ]);
      // a verdade é o que o relatório imprime (revisão final): GMC e EB com 1 casa, custo por @ com 2
      expect(tabelaDoRelatorio('Tabela 24').map((l) => l.slice(1))).toEqual(
        cards.map((c) => [...c.querySelectorAll('span')].map((s) => s.textContent)),
      );
    });

    it('a conclusão diz que o grupo de baixa eficiência paga 28,1% a mais (e não "28,1% mais barato", que seria conta errada)', () => {
      const [alta, baixa] = [183.39, 234.86];
      expect(((baixa - alta) / alta) * 100).toBeCloseTo(28.1, 1); // o que o relatório chama de "diferença de 28,1%"
      expect(((baixa - alta) / baixa) * 100).toBeCloseTo(21.9, 1); // o custo da alta é 21,9% menor, não 28,1%
      const t = textoCorrido(figura('iep', 'Tabela 24').conclusao(ctxCom([])));
      expect(t).toContain('o grupo de baixa eficiência paga 28,1% a mais');
      expect(t).not.toContain('mais barato');
    });

    it('a nota do cartão não fala do "IEP pessoal" (correção da lista) e as outras notas não mudaram', () => {
      expect(figura('iep', 'Tabela 24').nota).toBe('Custo por @ considera custos nutricional e operacional.');
      expect(dados.figuras.find((x) => x.capitulo === 'iep' && x.fig === 'Tabela 24')?.nota).toContain('O IEP pessoal é uma aproximação desta página');
    });
  });

  describe('Tabelas 26 e 27', () => {
    it('as chamadas custom do JSON são os dois subtítulos, na ordem: custom, barras, custom, barras', () => {
      const c = bruta('iep', 'Tabelas 26 e 27').chamadas;
      expect(c.map((x) => x.motor)).toEqual(['custom', 'bars', 'custom', 'bars']);
      const titulos = c.filter((x) => x.motor === 'custom').map((x) => textoDoCustom(x.args[0] as string));
      expect(titulos).toEqual(['Por terço de eficiência biológica', 'Por terço de GMC']);
      const { container } = render(<>{figura('iep', 'Tabelas 26 e 27').grafico(ctxCom([]))}</>);
      const blocos = [...container.firstElementChild!.children];
      expect(blocos.map((b) => b.querySelector('h5')?.textContent)).toEqual(titulos);
      expect(blocos.map((b) => b.querySelectorAll('[data-rotulo]').length)).toEqual([3, 3]);
    });
    it('cada barra mostra o terço e a dieta (duas linhas do rótulo, com o custo diário do texto do relatório) e o custo por @ com 1 casa', () => {
      const relatorio = readFileSync('docs/fonte/topico-3.6-benchmarking-confina-brasil-2026.md', 'utf8');
      const { container } = render(<>{figura('iep', 'Tabelas 26 e 27').grafico(ctxCom([]))}</>);
      const rotulos = [...container.querySelectorAll('[data-rotulo]')].map((e) => e.textContent);
      expect(rotulos[0]).toBe('EB melhor · 133,6\ndieta R$ 12,81/dia');
      expect(rotulos[2]).toBe('EB pior · 162,8\nR$ 12,61/dia');
      // o texto do relatório (tópico 3.6) dá os custos da dieta das duas pontas com 2 casas: R$12,81 e R$12,61
      expect(relatorio).toContain('(R$12,81, contra R$12,61 no grupo de pior eficiência)');
      expect(container.textContent).toContain('R$ 192,5');
      expect(container.textContent).toContain('R$ 232,0');
    });
  });

  describe('Tabela 28: matriz', () => {
    it('é uma tabela com cabeçalhos de coluna e de linha; cada linha soma 100%', () => {
      render(<>{figura('iep', 'Tabela 28').grafico(ctxCom([]))}</>);
      const tabela = screen.getByRole('table');
      expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['GMC terço inferior', 'GMC intermediário', 'GMC terço superior']);
      const linhas = screen.getAllByRole('row').slice(1);
      expect(linhas).toHaveLength(3);
      for (const l of linhas) {
        const soma = [...l.querySelectorAll('td')].reduce((t, td) => t + Number(td.textContent!.replace('%', '').replace(',', '.')), 0);
        expect(soma).toBeCloseTo(100, 0);
        expect(l.querySelector('th[scope="row"]')).not.toBeNull();
      }
      expect(tabela).toHaveAttribute('aria-label');
    });

    it('contraste do número sobre o fundo de cada célula: ≥ 4,5:1 (branco nas fortes, escuro nas fracas)', () => {
      const css = readFileSync('src/index.css', 'utf8');
      const cor = (n: string) => new RegExp(`--cor-${n}\\s*:\\s*(#[0-9a-fA-F]{6})`).exec(css)![1];
      const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      const mistura = (a: string, b: string, f: number) => {
        const [x, y] = [hex(a), hex(b)];
        return `#${x.map((v, i) => Math.round(v * f + y[i] * (1 - f)).toString(16).padStart(2, '0')).join('')}`;
      };
      for (const v of [5.3, 31.6, 63.2, 36.8, 36.8, 26.3, 60, 30, 10]) {
        const forca = forcaDaCelula(v);
        const fundo = mistura(cor('serie-0'), cor('grafico'), forca / 100);
        const texto = forca > FORCA_COM_TEXTO_CLARO ? cor('rotulo-claro') : cor('rotulo-escuro');
        expect(razaoContraste(texto, fundo), `${v}% (força ${forca}%)`).toBeGreaterThanOrEqual(4.5);
      }
    });
  });

  it('os números por grupo (R$ por @) em erro/verde têm contraste de texto sobre o creme', () => {
    const css = readFileSync('src/index.css', 'utf8');
    const cor = (n: string) => new RegExp(`--cor-${n}\\s*:\\s*(#[0-9a-fA-F]{6})`).exec(css)![1];
    expect(razaoContraste(cor('erro'), cor('grafico'))).toBeGreaterThanOrEqual(4.5);
    expect(razaoContraste(cor('verde'), cor('grafico'))).toBeGreaterThanOrEqual(4.5);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Teste global: a página inteira, com os 11 capítulos
// ---------------------------------------------------------------------------------------------------------------

describe('os 11 capítulos e todas as figuras do figuras.json estão registrados', () => {
  it('cada capítulo da página tem exatamente as figuras do figuras.json, na ordem, e nenhuma sobra', () => {
    expect(CAPITULOS_DA_PAGINA).toHaveLength(11);
    expect(dados.capitulos.map((c) => c.id)).toEqual(CAPITULOS_DA_PAGINA.map((c) => c.id));
    let total = 0;
    for (const c of CAPITULOS_DA_PAGINA) {
      const esperadas = dados.figuras.filter((f) => f.capitulo === c.id).map((f) => f.fig);
      expect(figurasDoCapitulo(c.id).map((f) => f.fig), c.id).toEqual(esperadas);
      total += esperadas.length;
    }
    expect(total).toBe(dados.figuras.length);
    expect(total).toBe(64); // o plano diz 64 figuras em 11 capítulos; é a contagem real do HTML do cliente
  });
});

describe('página inteira: nenhum cartão "Em preparação" nem "Não foi possível desenhar este gráfico."', () => {
  afterEach(() => {
    cleanup();
    window.sessionStorage.clear();
  });

  const TODOS_OS_NUMEROS: Record<string, string> = {
    'machos.gmd': '1,6', 'machos.gmc': '1,1', 'machos.eb': '147,3', 'machos.ca': '6,6', 'machos.rc': '55,8', 'machos.cms': '10,4',
    'machos.dias_cocho': '107,9', 'machos.peso_entrada': '379,9', 'machos.peso_saida': '551,2',
    'femeas.gmd': '1,4', 'femeas.eb': '170', 'femeas.rc': '53',
    'custos.custo_nutricional': '12,50', 'custos.custo_operacional': '2,17', 'custos.diaria': '14,44', 'custos.custo_arroba': '211,65',
    'extras.capacidade': '8000', 'extras.colaboradores': '35', 'extras.giros': '2,1', 'extras.raio': '431', 'extras.tratos': '4',
    'extras.volumoso': '17,2', 'extras.mortalidade': '0,43',
  };

  function conferirPagina() {
    const t = document.body.textContent ?? '';
    expect(t).not.toContain('Em preparação');
    expect(t).not.toContain(AVISO_FIGURA_QUEBRADA);
    for (const c of CAPITULOS_DA_PAGINA) {
      const cartoes = document.getElementById(c.id)!.querySelectorAll('article');
      expect(cartoes, c.id).toHaveLength(dados.figuras.filter((f) => f.capitulo === c.id).length);
    }
    expect(document.querySelectorAll('article')).toHaveLength(64);
  }

  for (const c of COMPLETOS) {
    it(`${c.id}: 64 cartões, sem "Em preparação" nem aviso de gráfico quebrado`, () => {
      window.sessionStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify({ ...estadoDoCenario(c), depreciacao: 'sim' }));
      renderizarAppAberto();
      conferirPagina();
    });
  }

  it('todos os 17 estados selecionados e todos os números do produtor preenchidos', () => {
    window.sessionStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify({ ...ESTADO_INICIAL, ufs: UFS.map((u) => u.sigla), valores: TODOS_OS_NUMEROS, depreciacao: 'nao' }));
    renderizarAppAberto();
    conferirPagina();
    // os números entraram de verdade: "Você" aparece em figuras de vários capítulos e os 17 estados ficam em destaque
    for (const id of ['indices', 'custos', 'manejo', 'reposicao', 'nutricao', 'pessoas']) expect(document.getElementById(id)!.textContent, id).toMatch(/Você/);
    expect(document.getElementById('gestao')!.querySelectorAll('[data-destaque]').length).toBeGreaterThanOrEqual(10);
  });

  it('números fora da amostra (muito acima e muito abaixo) não quebram nenhum cartão', () => {
    for (const valores of [
      Object.fromEntries(Object.keys(TODOS_OS_NUMEROS).map((k) => [k, '999999'])),
      Object.fromEntries(Object.keys(TODOS_OS_NUMEROS).map((k) => [k, '0,001'])),
    ]) {
      window.sessionStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify({ ...ESTADO_INICIAL, ufs: ['GO'], valores }));
      const { unmount } = renderizarAppAberto();
      conferirPagina();
      unmount();
    }
  });
});

describe('guarda geral: figura que lê o produtor precisa de gráfico próprio', () => {
  /**
   * Exceções, com o motivo de cada uma (o teste abaixo confere o motivo):
   * - manejo:Figura 34: a barra "Você" (giros) vem do `meKey` que o próprio `figuras.json` traz nos `args`; o mapeador
   *   genérico a desenha (Task 6, com teste próprio).
   * - iep:Tabela 25: o HTML destacava a linha do grupo do produtor (IEP estimado). O relatório não publica os cortes dos
   *   grupos, então não há enquadramento; a figura não lê gmc/eb e usa o mapeador genérico de propósito (a posição do
   *   produtor entre as médias dos grupos está na Tabela 24, `PosicaoIEP`).
   */
  const EXCECOES: Record<string, string> = {
    'manejo:Figura 34': 'meKey nos args do JSON',
    'iep:Tabela 25': 'enquadramento nos grupos do IEP não entra (cortes dos grupos não publicados)',
  };

  it('toda figura registrada com `meKeys` não vazio tem `graficoProprio`, fora a lista de exceções', () => {
    const sem: string[] = [];
    let comMeKeys = 0;
    for (const b of dados.figuras) {
      if (!b.meKeys?.length) continue;
      comMeKeys++;
      const f = figurasDoCapitulo(b.capitulo).find((x) => x.fig === b.fig);
      expect(f, `${b.capitulo}:${b.fig} não registrada`).toBeDefined();
      if (!f!.graficoProprio && !Object.hasOwn(EXCECOES, `${b.capitulo}:${b.fig}`)) sem.push(`${b.capitulo}:${b.fig}`);
    }
    expect(comMeKeys).toBe(17); // as 17 figuras que o HTML liga a números do produtor
    expect(sem).toEqual([]);
  });

  it('as exceções existem de verdade, continuam sem gráfico próprio e o motivo vale', () => {
    for (const chave of Object.keys(EXCECOES)) {
      const [capitulo, nome] = chave.split(':');
      const b = dados.figuras.find((x) => x.capitulo === capitulo && x.fig === nome)!;
      expect(b.meKeys?.length, chave).toBeGreaterThan(0);
      expect(figura(capitulo, nome).graficoProprio, chave).toBe(false);
    }
    // Figura 34: o `meKey` está nos args e a barra "Você" aparece com os giros digitados
    const args = bruta('manejo', 'Figura 34').chamadas[0].args as [unknown, { meKey?: string }];
    expect(args[1].meKey).toBe('giros');
    const { container } = render(<>{figura('manejo', 'Figura 34').grafico(ctxCom([], { 'extras.giros': '3,2' }))}</>);
    expect(container.querySelector('[data-voce]')).not.toBeNull();
    // Tabela 25 do IEP: digitar GMC e EB não muda nada (os cortes dos grupos não são publicados)
    const m = { 'machos.gmc': '1,1', 'machos.eb': '147,3' };
    expect(textosDe(figura('iep', 'Tabela 25').grafico(ctxCom([], m)))).toBe(textosDe(figura('iep', 'Tabela 25').grafico(ctxCom([]))));
  });
});
