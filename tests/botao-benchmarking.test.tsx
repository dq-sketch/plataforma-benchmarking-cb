import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import BotaoBenchmarkingCompleto from '../src/components/BotaoBenchmarkingCompleto';
import Rodape from '../src/components/Rodape';
import { LINK_BENCHMARKING_COMPLETO } from '../src/data/links';
import { ESTADO_INICIAL } from '../src/state/pagina';
import { ID_RODAPE, rodapeVisivel, useRodapeNaJanela } from '../src/lib/useRolagem';

const NOME = 'Acessar benchmarking completo (abre em nova aba)';
const ALTURA_DA_JANELA = 700;

/** jsdom não tem layout: `topo` é onde o rodapé estaria (relativo à janela) e o teste o move como a rolagem faria. */
let topoDoRodape = 5000;
function rolarAteRodape(topo: number) {
  act(() => {
    topoDoRodape = topo;
    fireEvent.scroll(window);
  });
}

beforeEach(() => {
  window.sessionStorage.clear();
  topoDoRodape = 5000;
  Object.defineProperty(window, 'innerHeight', { value: ALTURA_DA_JANELA, configurable: true, writable: true });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const topo = this.parentElement?.id === ID_RODAPE ? topoDoRodape : 0; // o recipiente do rodapé (1º filho do <footer>)
    return { top: topo, bottom: topo + 200, left: 0, right: 100, width: 100, height: 200, x: 0, y: topo, toJSON: () => ({}) };
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('rodapeVisivel (regra de decisão, função pura)', () => {
  it('o rodapé conta como à vista assim que o topo dele fica acima da borda de baixo da janela', () => {
    expect(rodapeVisivel(5000, 700)).toBe(false); // longe, abaixo da janela
    expect(rodapeVisivel(700, 700)).toBe(false); // encostado na borda de baixo, ainda sem nenhum pixel dentro
    expect(rodapeVisivel(699, 700)).toBe(true); // 1 px dentro
    expect(rodapeVisivel(300, 700)).toBe(true);
    expect(rodapeVisivel(0, 700)).toBe(true);
    expect(rodapeVisivel(-50, 700)).toBe(true); // já passou do topo da janela (página curta ou rolagem no fim)
  });
  it('acompanha a altura da janela', () => {
    expect(rodapeVisivel(800, 700)).toBe(false);
    expect(rodapeVisivel(800, 900)).toBe(true);
  });
});

describe('useRodapeNaJanela', () => {
  function Sonda() {
    const noRodape = useRodapeNaJanela();
    return (
      <>
        <p data-testid="s">{String(noRodape)}</p>
        <footer id={ID_RODAPE}>
          <div>rodapé</div>
        </footer>
      </>
    );
  }
  it('começa falso longe do rodapé, vira verdadeiro quando entra na janela e volta a falso ao subir', () => {
    render(<Sonda />);
    expect(screen.getByTestId('s')).toHaveTextContent('false');
    rolarAteRodape(699);
    expect(screen.getByTestId('s')).toHaveTextContent('true');
    rolarAteRodape(0);
    expect(screen.getByTestId('s')).toHaveTextContent('true');
    rolarAteRodape(2000);
    expect(screen.getByTestId('s')).toHaveTextContent('false');
  });
  it('lê a posição já existente ao montar (página recarregada no fim)', () => {
    topoDoRodape = 100;
    render(<Sonda />);
    expect(screen.getByTestId('s')).toHaveTextContent('true');
  });
  it('reage ao redimensionar a janela', () => {
    topoDoRodape = 800;
    render(<Sonda />);
    expect(screen.getByTestId('s')).toHaveTextContent('false');
    act(() => {
      window.innerHeight = 900;
      fireEvent.resize(window);
    });
    expect(screen.getByTestId('s')).toHaveTextContent('true');
  });
  it('mede o início do CONTEÚDO do rodapé: topo do recipiente + padding-top (onde fica o botão), não o topo do <footer>', () => {
    function ComRecuo() {
      return (
        <>
          <p data-testid="s">{String(useRodapeNaJanela())}</p>
          <footer id={ID_RODAPE}>
            <div style={{ paddingTop: '40px' }}>rodapé</div>
          </footer>
        </>
      );
    }
    topoDoRodape = 680; // 680 < 700, mas o botão só começa em 680 + 40 = 720
    render(<ComRecuo />);
    expect(screen.getByTestId('s')).toHaveTextContent('false');
    rolarAteRodape(659); // 659 + 40 = 699 < 700
    expect(screen.getByTestId('s')).toHaveTextContent('true');
    rolarAteRodape(660); // 700 não é menor que 700
    expect(screen.getByTestId('s')).toHaveTextContent('false');
  });
  it('sem rodapé na página, fica falso (e não dá erro)', () => {
    function SemRodape() {
      return <p data-testid="s">{String(useRodapeNaJanela())}</p>;
    }
    render(<SemRodape />);
    expect(screen.getByTestId('s')).toHaveTextContent('false');
  });
  it('reage à mudança de altura da página (abrir ou fechar temas) por ResizeObserver, sem precisar rolar', () => {
    let aviso: (() => void) | null = null;
    const desconectar = vi.fn();
    const observar = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          aviso = cb;
        }
        observe = observar;
        disconnect = desconectar;
        unobserve = () => {};
      },
    );
    const { unmount } = render(<Sonda />);
    expect(observar).toHaveBeenCalledWith(document.body);
    expect(screen.getByTestId('s')).toHaveTextContent('false');
    act(() => {
      topoDoRodape = 400; // um tema foi fechado: o rodapé subiu para dentro da janela sem nenhuma rolagem
      aviso!();
    });
    expect(screen.getByTestId('s')).toHaveTextContent('true');
    unmount();
    expect(desconectar).toHaveBeenCalled();
  });
  it('só renderiza de novo quando a resposta muda (rolar dentro da mesma faixa não atualiza)', () => {
    let desenhos = 0;
    function Conta() {
      desenhos += 1;
      return (
        <>
          <p>{String(useRodapeNaJanela())}</p>
          <footer id={ID_RODAPE}>
            <div />
          </footer>
        </>
      );
    }
    render(<Conta />);
    const base = desenhos;
    for (const t of [4000, 3000, 2000, 1000]) rolarAteRodape(t);
    expect(desenhos).toBe(base);
    rolarAteRodape(500);
    expect(desenhos).toBe(base + 1);
    for (const t of [400, 200, 0]) rolarAteRodape(t);
    expect(desenhos).toBe(base + 1);
  });
  it('remove os ouvintes ao desmontar', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(<Sonda />);
    unmount();
    expect(remove.mock.calls.some((c) => c[0] === 'scroll')).toBe(true);
    expect(remove.mock.calls.some((c) => c[0] === 'resize')).toBe(true);
  });
});

describe('BotaoBenchmarkingCompleto', () => {
  it.each(['flutuante', 'rodape'] as const)('%s: link para o relatório completo, em nova aba, com nome que começa pelo texto visível', (variante) => {
    render(<BotaoBenchmarkingCompleto variante={variante} escondido={false} />);
    const link = screen.getByRole('link', { name: NOME });
    expect(link).toHaveAttribute('href', LINK_BENCHMARKING_COMPLETO);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.textContent?.trim()).toBe('Acessar benchmarking completo');
    expect(link.getAttribute('aria-label')!.startsWith(link.textContent!.trim())).toBe(true);
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(link.className).toContain('botao-benchmarking');
    expect(link.className).toContain(`botao-benchmarking-${variante}`);
    expect(link).not.toHaveAttribute('data-escondido');
    expect(link).not.toHaveAttribute('inert');
  });
  it('escondido: fora da ordem de Tab e da leitura de tela, e marcado para o CSS (visibility: hidden)', async () => {
    render(
      <>
        <BotaoBenchmarkingCompleto variante="flutuante" escondido />
        <a href="#x">Outro</a>
      </>,
    );
    const link = document.querySelector('a.botao-benchmarking')!;
    expect(link).toHaveAttribute('data-escondido', 'true');
    expect(link).toHaveAttribute('aria-hidden', 'true');
    expect(link).toHaveAttribute('inert');
    expect(screen.queryByRole('link', { name: NOME })).toBeNull();
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'Outro' })).toHaveFocus();
  });
  it('visível, o Tab alcança o link e ele é de verdade um link (Enter ativa pelo navegador)', async () => {
    render(<BotaoBenchmarkingCompleto variante="flutuante" escondido={false} />);
    await userEvent.tab();
    expect(screen.getByRole('link', { name: NOME })).toHaveFocus();
  });
});

describe('Rodape', () => {
  it('traz o botão do benchmarking completo, escondido enquanto o rodapé não está na janela', () => {
    const { container } = render(<Rodape noRodape={false} />);
    const rodape = container.querySelector('footer')!;
    expect(rodape.id).toBe(ID_RODAPE);
    const link = rodape.querySelector('a')!;
    expect(link).toHaveAttribute('href', LINK_BENCHMARKING_COMPLETO);
    expect(link).toHaveAttribute('data-escondido', 'true');
    expect(link.className).toContain('botao-benchmarking-rodape');
  });
  it('aparece quando o rodapé está na janela', () => {
    render(<Rodape noRodape />);
    expect(screen.getByRole('link', { name: NOME })).not.toHaveAttribute('data-escondido');
  });
});

describe('troca entre o botão flutuante e o do rodapé, na página', () => {
  const links = () => [...document.querySelectorAll<HTMLAnchorElement>(`a[href="${LINK_BENCHMARKING_COMPLETO}"]`)];
  const flutuante = () => links().find((a) => a.classList.contains('botao-benchmarking-flutuante'))!;
  const doRodape = () => links().find((a) => a.classList.contains('botao-benchmarking-rodape'))!;
  const escondido = (a: HTMLElement) => a.getAttribute('data-escondido') === 'true';

  it('há exatamente dois links iguais (flutuante e rodapé) e o rodapé é o último filho da página', () => {
    const { container } = render(<App />);
    expect(links()).toHaveLength(2);
    expect(container.querySelector('footer')!.contains(doRodape())).toBe(true);
    expect(container.querySelector('footer')!.contains(flutuante())).toBe(false);
  });
  it('no topo, só o flutuante está à vista; ao chegar ao rodapé, a troca é simultânea; ao subir, o inverso', () => {
    render(<App />);
    expect(escondido(flutuante())).toBe(false);
    expect(escondido(doRodape())).toBe(true);
    // Em nenhum momento os dois estão à vista juntos nem os dois escondidos.
    for (const topo of [5000, 1500, 701, 699, 400, 0, 400, 699, 701, 3000]) {
      rolarAteRodape(topo);
      const noRodape = rodapeVisivel(topo, ALTURA_DA_JANELA);
      expect(escondido(flutuante())).toBe(noRodape);
      expect(escondido(doRodape())).toBe(!noRodape);
      expect(links().filter((a) => !escondido(a))).toHaveLength(1);
    }
  });
  it('nunca há faixa de rolagem sem nenhum botão à vista: de 0 a innerHeight e além, exatamente um dos dois está visível', () => {
    render(<App />);
    for (let topo = ALTURA_DA_JANELA + 60; topo >= -20; topo--) {
      rolarAteRodape(topo);
      expect(links().filter((a) => !escondido(a))).toHaveLength(1);
    }
    for (let topo = -20; topo <= ALTURA_DA_JANELA + 60; topo++) {
      rolarAteRodape(topo);
      expect(links().filter((a) => !escondido(a))).toHaveLength(1);
    }
  });
  it('só o botão à vista aparece para o leitor de tela e para o Tab', () => {
    render(<App />);
    expect(screen.getAllByRole('link', { name: NOME })).toHaveLength(1);
    rolarAteRodape(300);
    const unico = screen.getAllByRole('link', { name: NOME });
    expect(unico).toHaveLength(1);
    expect(unico[0]).toBe(doRodape());
  });
  it('vale com os temas abertos ou fechados (decide pela geometria do rodapé, não pelas seções)', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir todos' }));
    rolarAteRodape(300);
    expect(escondido(flutuante())).toBe(true);
    expect(escondido(doRodape())).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar todos' }));
    rolarAteRodape(5000);
    expect(escondido(flutuante())).toBe(false);
    expect(escondido(doRodape())).toBe(true);
  });
  it('o flutuante vem logo depois do cabeçalho: o teclado o alcança sem passar pela página inteira', async () => {
    const u = userEvent.setup();
    render(<App />);
    await u.tab(); // logo Confina
    await u.tab(); // logo Scot
    await u.tab();
    expect(screen.getByRole('link', { name: NOME })).toHaveFocus();
  });
  it('com o aviso de divergências aberto o botão do rodapé também não atrapalha: o diálogo continua sendo o único lugar do foco', async () => {
    window.sessionStorage.setItem(
      'confina-benchmarking-2026-pagina',
      JSON.stringify({
        ...ESTADO_INICIAL,
        calcularAuto: true,
        valores: { 'femeas.peso_entrada': '330', 'femeas.peso_saida': '460', 'femeas.dias_cocho': '100', 'femeas.gmd': '1,5' },
      }),
    );
    const u = userEvent.setup();
    render(<App />);
    await u.click(screen.getByRole('button', { name: 'Conferir meus números' }));
    const janela = await screen.findByRole('dialog');
    for (let i = 0; i < 12; i++) {
      await u.tab();
      expect(within(janela).queryByRole('link', { name: NOME })).toBeNull();
      expect(janela.contains(document.activeElement)).toBe(true);
    }
  });
});

describe('estilos (src/index.css)', () => {
  const css = readFileSync('src/index.css', 'utf8');
  const bloco = (seletor: string) => css.match(new RegExp(`${seletor.replace(/[.[\]="()]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
  const z = (texto: string) => Number(texto.match(/z-index:\s*(\d+)/)?.[1]);

  it('o flutuante é fixo no canto inferior ESQUERDO, acima da área segura, com alvo de 3 rem', () => {
    const b = bloco('.botao-benchmarking-flutuante');
    expect(b).toMatch(/position:\s*fixed/);
    expect(b).toMatch(/left:\s*1rem/);
    expect(b).not.toMatch(/right:/);
    expect(b).toMatch(/bottom:[^;]*env\(safe-area-inset-bottom\)/);
    expect(bloco('.botao-benchmarking')).toMatch(/min-height:\s*3\.5rem/);
  });
  it('fica na camada 30: acima do conteúdo e da barra (20), abaixo do diálogo (50)', () => {
    const barra = Number(readFileSync('src/components/BarraTopo.tsx', 'utf8').match(/sticky top-0 z-(\d+)/)?.[1]);
    expect(z(bloco('.botao-benchmarking-flutuante'))).toBe(30);
    expect(z(bloco('.botao-benchmarking-flutuante'))).toBeGreaterThan(barra);
    expect(z(bloco('.botao-benchmarking-flutuante'))).toBeLessThan(z(bloco('.aviso-fundo')));
  });
  it('a largura máxima deixa o "Voltar ao topo" livre e, em tela muito estreita (letra grande), o botão sobe para cima do "Voltar ao topo"', () => {
    const b = bloco('.botao-benchmarking-flutuante');
    expect(b).toMatch(/max-width:[^;]*100vw/);
    expect(b).toMatch(/--largura-botao-topo/);
    expect(b).toMatch(/clamp\(/);
  });
  it('some de vez enquanto o aviso de divergências está aberto', () => {
    expect(css).toMatch(/html\.aviso-aberto\s+\.botao-benchmarking-flutuante\s*\{[^}]*display:\s*none/);
  });
  it('escondido: visibility hidden, opacidade 0 e deslocamento curto; a visibilidade só muda depois da transição', () => {
    const esc = bloco('.botao-benchmarking[data-escondido="true"]');
    expect(esc).toMatch(/visibility:\s*hidden/);
    expect(esc).toMatch(/opacity:\s*0/);
    expect(esc).toMatch(/transform:\s*translateY\(/);
    const base = bloco('.botao-benchmarking');
    expect(base).toMatch(/transition:[^;]*opacity[^;]*transform[^;]*visibility/);
    expect(bloco('.botao-benchmarking:not([data-escondido="true"])') + base).toMatch(/visibility/);
  });
  it('com movimento reduzido: só opacidade, sem deslocamento', () => {
    const reduzido = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g)?.find((m) => m.includes('botao-benchmarking'));
    expect(reduzido).toBeDefined();
    expect(reduzido).toMatch(/transform:\s*none/);
    expect(reduzido).not.toMatch(/translate/);
  });
  it('usa só tokens de cor, com anel de foco duplo (visível sobre a página clara e sobre o verde)', () => {
    const b = bloco('.botao-benchmarking');
    expect(b).toMatch(/background-color:\s*var\(--cor-botao-benchmarking\)/);
    expect(b).toMatch(/color:\s*var\(--cor-sobre-botao-benchmarking\)/);
    expect(b).toMatch(/border:[^;]*var\(--cor-contorno-botao-benchmarking\)/);
    expect(b).not.toMatch(/#[0-9a-f]{3,6}\b/i);
    const foco = bloco('.botao-benchmarking:focus-visible');
    expect(foco).toMatch(/outline:[^;]*var\(--cor-texto\)/);
    expect(foco).toMatch(/box-shadow:[^;]*var\(--cor-tinta\)/);
  });
  it('a rolagem por foco (Tab) deixa folga embaixo para um campo não parar atrás dos botões fixos', () => {
    expect(css).toMatch(/html\s*\{[^}]*scroll-padding-bottom:\s*calc\(6\.5rem/);
  });
  it('a caixa alta é só visual (CSS), nas duas versões: o texto-fonte e o nome acessível seguem em minúsculas', () => {
    expect(bloco('.botao-benchmarking')).toMatch(/text-transform:\s*uppercase/);
    expect(readFileSync('src/components/BotaoBenchmarkingCompleto.tsx', 'utf8')).not.toMatch(/ACESSAR|toUpperCase/);
  });
  it('o botão do rodapé fica centralizado e maior', () => {
    const r = bloco('.botao-benchmarking-rodape');
    expect(r).toMatch(/min-height:\s*4\.25rem/);
    expect(r).not.toMatch(/position:\s*fixed/);
  });
});

describe('celular: botões fixos menores (src/index.css, abaixo de `sm`)', () => {
  const css = readFileSync('src/index.css', 'utf8');
  /** Texto de TODOS os blocos `@media (width < 40rem) { ... }` (com chaves aninhadas), na ordem em que aparecem. */
  const blocosCelular = (() => {
    const blocos: string[] = [];
    const marca = '@media (width < 40rem)';
    let i = css.indexOf(marca);
    while (i !== -1) {
      const ini = css.indexOf('{', i);
      let fundo = 1;
      let j = ini + 1;
      while (fundo > 0 && j < css.length) {
        if (css[j] === '{') fundo++;
        else if (css[j] === '}') fundo--;
        j++;
      }
      blocos.push(css.slice(ini + 1, j - 1));
      i = css.indexOf(marca, j);
    }
    return blocos;
  })();
  const celular = blocosCelular.join('\n');
  const bloco = (seletor: string) => celular.match(new RegExp(`${seletor.replace(/[.[\]="()]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';

  it('o limite do celular é o breakpoint `sm` do Tailwind (40 rem), em rem (acompanha a letra) e nunca em px', () => {
    const sm = readFileSync('node_modules/tailwindcss/theme.css', 'utf8').match(/--breakpoint-sm:\s*([\d.]+rem)/)?.[1];
    expect(sm).toBe('40rem');
    expect(blocosCelular.length).toBeGreaterThanOrEqual(3);
    expect(celular).not.toMatch(/(?<![\d.])[1-9]\d*(?:\.\d+)?px/); // só o `0px` do `clamp` é permitido
    expect(css).not.toMatch(/@media[^{]*\d\s*px/);
  });
  it('"Voltar ao topo": fonte de 1 rem, altura mínima de 2,75 rem (44 px) e menos folga que no computador', () => {
    const t = bloco('.botao-topo');
    expect(t).toMatch(/font-size:\s*1rem/);
    expect(t).toMatch(/min-height:\s*2\.75rem/);
    expect(t).toMatch(/min-width:\s*2\.75rem/);
    expect(t).toMatch(/padding:\s*0\.375rem 0\.5rem/); // recuo menor que antes (0,75 rem): a Montserrat alarga o botão
  });
  it('"Acessar benchmarking completo" flutuante: fonte de 0,8125 rem (com o teto de 9vw), altura mínima de 2,75 rem', () => {
    const b = bloco('.botao-benchmarking');
    expect(b).toMatch(/font-size:\s*min\(0\.8125rem,\s*9vw\)/);
    expect(b).toMatch(/min-height:\s*2\.75rem/);
    expect(b).toMatch(/padding:\s*0\.375rem 0\.5rem/);
  });
  it('o botão do rodapé também fica menor, mas segue bem visível (3,5 rem, fonte de 1,125 rem)', () => {
    const r = bloco('.botao-benchmarking-rodape');
    expect(r).toMatch(/min-height:\s*3\.5rem/);
    expect(r).toMatch(/font-size:\s*min\(1\.125rem,\s*10vw\)/);
  });
  it('nenhuma altura ou largura mínima do celular fica abaixo de 2,75 rem (alvo de toque de 44 px)', () => {
    const minimos = [...celular.matchAll(/min-(?:height|width):\s*([\d.]+)rem/g)].map((m) => Number(m[1]));
    expect(minimos.length).toBeGreaterThanOrEqual(4);
    for (const m of minimos) expect(m).toBeGreaterThanOrEqual(2.75);
  });
  it('as larguras do celular alimentam a regra que empilha: "Voltar ao topo" de 6,75 rem e flutuante com no mínimo 12,75 rem; o computador, 13,75 e 19,5 rem (medidos com a Montserrat)', () => {
    expect(css).toMatch(/:root\s*\{[^}]*--largura-botao-topo:\s*13\.75rem;[^}]*--largura-minima-flutuante:\s*19\.5rem;[^}]*--limite-lado-a-lado:\s*calc\(2rem \+ var\(--largura-botao-topo\) \+ 0\.5rem \+ var\(--largura-minima-flutuante\)\)/);
    expect(celular).toMatch(/:root\s*\{[^}]*--largura-botao-topo:\s*6\.75rem;[^}]*--largura-minima-flutuante:\s*12\.75rem;/);
  });
  it('lado a lado o flutuante fica na mesma linha do "Voltar ao topo" (0,75 rem do fundo); empilhado sobe 3,75 rem pela mesma regra de `clamp`', () => {
    const f = bloco('.botao-benchmarking-flutuante');
    expect(f).toMatch(/bottom:\s*calc\(0\.75rem \+ env\(safe-area-inset-bottom\) \+ clamp\(0px,[^;]*--limite-lado-a-lado[^;]*3\.75rem\)\)/);
    expect(bloco('.botao-topo')).toMatch(/bottom:\s*calc\(0\.75rem \+ env\(safe-area-inset-bottom\)\)/);
  });
  it('a folga de rolagem por foco (Tab) acompanha a nova altura ocupada: 5 rem lado a lado, 9,5 rem empilhado', () => {
    expect(celular).toMatch(/html\s*\{[^}]*scroll-padding-bottom:\s*calc\(5rem \+ clamp\(0px,[^;]*--limite-lado-a-lado[^;]*4\.5rem\)\)/);
  });
  it('caixa alta, contorno dourado e anel de foco continuam valendo no celular (o celular só muda tamanhos)', () => {
    expect(celular).not.toMatch(/text-transform|border-color|border:|outline|background|color:|--cor-/);
  });
});

