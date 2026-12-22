import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import VoltarAoTopo, { ID_INICIO } from '../src/components/VoltarAoTopo';
import { DISTANCIA_MAXIMA_PX, DISTANCIA_EM_TELAS, distanciaParaMostrar, useRolouAlem } from '../src/lib/useRolagem';
import { ESTADO_INICIAL } from '../src/state/pagina';

const NOME = 'Voltar ao topo da página';
const botao = () => screen.queryByRole('button', { name: NOME });

function rolarPara(y: number) {
  act(() => {
    Object.defineProperty(window, 'scrollY', { value: y, configurable: true, writable: true });
    fireEvent.scroll(window);
  });
}
function movimento(semPreferencia: boolean) {
  vi.stubGlobal(
    'matchMedia',
    (consulta: string) => ({
      matches: consulta.includes('no-preference') ? semPreferencia : !semPreferencia,
      media: consulta,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  );
}

function Pagina() {
  return (
    <>
      <h1 id={ID_INICIO} tabIndex={-1}>
        Início da página
      </h1>
      <a href="#x">Um link</a>
      <VoltarAoTopo />
    </>
  );
}

let rolou: ReturnType<typeof vi.fn>;
beforeEach(() => {
  window.sessionStorage.clear();
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true, writable: true });
  Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true, writable: true });
  rolou = vi.fn();
  vi.stubGlobal('scrollTo', rolou);
  movimento(true);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('distância para aparecer', () => {
  it('é mais de 1,5 altura de tela ou 800 px, o que for MENOR', () => {
    expect(DISTANCIA_EM_TELAS).toBe(1.5);
    expect(DISTANCIA_MAXIMA_PX).toBe(800);
    expect(distanciaParaMostrar(400)).toBe(600); // celular baixo: 1,5 tela
    expect(distanciaParaMostrar(800)).toBe(800); // 1,5 tela seria 1200: vale o teto
    expect(distanciaParaMostrar(2000)).toBe(800);
  });
});

describe('useRolouAlem', () => {
  function Sonda({ distancia }: { distancia: number }) {
    return <p data-testid="s">{String(useRolouAlem(distancia))}</p>;
  }
  it('começa falso no topo, vira verdadeiro só depois da distância e volta a falso', () => {
    render(<Sonda distancia={500} />);
    expect(screen.getByTestId('s')).toHaveTextContent('false');
    rolarPara(500);
    expect(screen.getByTestId('s')).toHaveTextContent('false'); // exatamente no limite ainda não passou dele
    rolarPara(501);
    expect(screen.getByTestId('s')).toHaveTextContent('true');
    rolarPara(10);
    expect(screen.getByTestId('s')).toHaveTextContent('false');
  });
  it('lê a posição já existente ao montar (página recarregada no meio)', () => {
    Object.defineProperty(window, 'scrollY', { value: 900, configurable: true, writable: true });
    render(<Sonda distancia={500} />);
    expect(screen.getByTestId('s')).toHaveTextContent('true');
  });
  it('ouve a rolagem de forma passiva e remove o mesmo ouvinte ao desmontar', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(<Sonda distancia={500} />);
    const chamada = add.mock.calls.find((c) => c[0] === 'scroll');
    expect(chamada).toBeDefined();
    expect(chamada![2]).toMatchObject({ passive: true });
    unmount();
    expect(remove.mock.calls.some((c) => c[0] === 'scroll' && c[1] === chamada![1])).toBe(true);
  });
  it('só renderiza de novo quando cruza o limite (rolar dentro da mesma faixa não atualiza)', () => {
    let desenhos = 0;
    function Conta() {
      desenhos += 1;
      return <p>{String(useRolouAlem(500))}</p>;
    }
    render(<Conta />);
    const base = desenhos;
    for (const y of [10, 50, 200, 499]) rolarPara(y);
    expect(desenhos).toBe(base);
    rolarPara(900);
    expect(desenhos).toBe(base + 1);
    for (const y of [901, 2000, 1500]) rolarPara(y);
    expect(desenhos).toBe(base + 1);
  });
});

describe('VoltarAoTopo', () => {
  it('não existe no topo nem depois de pequenas rolagens (não fica na ordem do Tab)', () => {
    render(<Pagina />);
    expect(botao()).toBeNull();
    for (const y of [0, 100, 400, 800]) rolarPara(y);
    expect(botao()).toBeNull();
  });
  it('aparece depois de rolar mais de 800 px (tela alta) e some ao voltar', () => {
    render(<Pagina />);
    rolarPara(801);
    expect(botao()).toBeInTheDocument();
    rolarPara(0);
    expect(botao()).toBeNull();
  });
  it('em tela baixa, o limite é 1,5 tela (400 px de altura: depois de 600 px)', () => {
    Object.defineProperty(window, 'innerHeight', { value: 400, configurable: true, writable: true });
    render(<Pagina />);
    rolarPara(600);
    expect(botao()).toBeNull();
    rolarPara(601);
    expect(botao()).toBeInTheDocument();
  });
  it('tem nome acessível, é um botão que não envia formulário, com texto "Voltar ao topo" visível e seta decorativa', () => {
    render(<Pagina />);
    rolarPara(2000);
    const b = botao()!;
    expect(b.tagName).toBe('BUTTON');
    expect(b).toHaveAttribute('type', 'button');
    expect(b).toHaveTextContent('Voltar ao topo');
    const svg = b.querySelector('svg')!;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
    expect(svg.outerHTML).toContain('currentColor');
  });
  it('no celular a seta diminui e o texto quebra em "Voltar" / "ao topo" (largura mínima do conteúdo), sem mudar o texto lido', () => {
    render(<Pagina />);
    rolarPara(2000);
    const b = botao()!;
    expect(b.querySelector('svg')!.getAttribute('class')).toMatch(/\bsize-6\b.*\bmax-sm:size-5\b/);
    const rotulo = b.querySelector('span')!;
    expect(rotulo.className).toContain('max-sm:w-min');
    expect(rotulo.textContent).toBe('Voltar ao topo');
    expect(rotulo.querySelector('span')!.textContent).toBe('ao topo'); // "ao topo" nunca se parte: no celular o rótulo fica em duas linhas
    expect(rotulo.querySelector('span')!.className).toContain('whitespace-nowrap');
  });
  it('clique rola ao topo com rolagem suave', async () => {
    render(<Pagina />);
    rolarPara(2000);
    await userEvent.click(botao()!);
    expect(rolou).toHaveBeenCalledTimes(1);
    expect(rolou).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });
  it('com "reduzir movimento", a rolagem é imediata', async () => {
    movimento(false);
    render(<Pagina />);
    rolarPara(2000);
    await userEvent.click(botao()!);
    expect(rolou).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });
  it('sem matchMedia, a rolagem é imediata (não arrisca animar)', async () => {
    vi.stubGlobal('matchMedia', undefined);
    render(<Pagina />);
    rolarPara(2000);
    await userEvent.click(botao()!);
    expect(rolou).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });
  it('depois do clique o foco vai ao início da página (teclado e leitor de tela)', async () => {
    render(<Pagina />);
    rolarPara(2000);
    await userEvent.click(botao()!);
    expect(document.activeElement).toBe(document.getElementById(ID_INICIO));
    expect(document.getElementById(ID_INICIO)).toHaveAttribute('tabindex', '-1');
  });
  it('o foco no início não rola a página de novo (a rolagem é a do clique)', async () => {
    render(<Pagina />);
    const inicio = document.getElementById(ID_INICIO)!;
    const foco = vi.spyOn(inicio, 'focus');
    rolarPara(2000);
    await userEvent.click(botao()!);
    expect(foco).toHaveBeenCalledWith({ preventScroll: true });
  });
  it('o Tab alcança o botão e Enter e Espaço o ativam', async () => {
    const u = userEvent.setup();
    render(<Pagina />);
    rolarPara(2000);
    await u.tab(); // h1 tem tabindex -1: não entra na ordem
    expect(screen.getByRole('link', { name: 'Um link' })).toHaveFocus();
    await u.tab();
    expect(botao()).toHaveFocus();
    await u.keyboard('{Enter}');
    expect(rolou).toHaveBeenCalledTimes(1);
    // O foco foi ao início da página: o Tab recomeça dali (link, depois o botão de novo, que segue à vista).
    expect(document.getElementById(ID_INICIO)).toHaveFocus();
    await u.tab();
    await u.tab();
    expect(botao()).toHaveFocus();
    await u.keyboard(' ');
    expect(rolou).toHaveBeenCalledTimes(2);
  });
  it('se o início da página não existir, o clique ainda rola ao topo sem erro', async () => {
    render(<VoltarAoTopo />);
    rolarPara(2000);
    await userEvent.click(botao()!);
    expect(rolou).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });
});

describe('VoltarAoTopo na página', () => {
  it('o App tem o botão (só depois de rolar) e o início da página é o título principal, focável por programa', () => {
    render(<App />);
    expect(botao()).toBeNull();
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.id).toBe(ID_INICIO);
    expect(h1).toHaveAttribute('tabindex', '-1');
    rolarPara(3000);
    expect(botao()).toBeInTheDocument();
  });
  it('clicar no App leva o foco ao título principal', async () => {
    render(<App />);
    rolarPara(3000);
    await userEvent.click(botao()!);
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
    expect(rolou).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });
  it('com o aviso de divergências aberto, o botão não é alcançado pelo teclado nem aparece por cima do diálogo', async () => {
    window.sessionStorage.setItem(
      'confina-benchmarking-2026-pagina',
      JSON.stringify({
        ...ESTADO_INICIAL,
        calcularAuto: true,
        valores: {
          'femeas.peso_entrada': '330', 'femeas.peso_saida': '460', 'femeas.dias_cocho': '100', 'femeas.gmd': '1,5',
        },
      }),
    );
    const u = userEvent.setup();
    render(<App />);
    rolarPara(3000);
    expect(botao()).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Conferir meus números' }));
    const janela = await screen.findByRole('dialog');
    expect(janela).toBeInTheDocument();
    for (let i = 0; i < 12; i++) {
      await u.tab();
      expect(janela.contains(document.activeElement)).toBe(true);
    }
  });
});

describe('estilos do botão (src/index.css)', () => {
  const css = readFileSync('src/index.css', 'utf8');
  const bloco = (seletor: string) =>
    css.match(new RegExp(`${seletor.replace(/[.[\]]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
  const z = (texto: string) => Number(texto.match(/z-index:\s*(\d+)/)?.[1]);

  it('fica fixo no canto inferior direito, afastado das bordas e acima da área segura do aparelho', () => {
    const b = bloco('.botao-topo');
    expect(b).toMatch(/position:\s*fixed/);
    expect(b).toMatch(/right:/);
    expect(b).toMatch(/bottom:[^;]*env\(safe-area-inset-bottom\)/);
    expect(b).toMatch(/min-height:\s*3\.5rem/);
    expect(b).toMatch(/min-width:\s*3\.5rem/);
  });
  it('fica acima do conteúdo e da barra fixa e ABAIXO do diálogo do aviso (z-50)', () => {
    const barra = Number(readFileSync('src/components/BarraTopo.tsx', 'utf8').match(/sticky top-0 z-(\d+)/)?.[1]);
    expect(z(bloco('.botao-topo'))).toBeGreaterThan(barra);
    expect(z(bloco('.botao-topo'))).toBeLessThan(z(bloco('.aviso-fundo')));
  });
  it('some enquanto o aviso está aberto (a página de trás fica inerte)', () => {
    expect(css).toMatch(/html\.aviso-aberto\s+\.botao-topo\s*\{[^}]*display:\s*none/);
  });
  it('usa só tokens de cor e anel de foco duplo (visível sobre o verde e sobre áreas brancas)', () => {
    const b = bloco('.botao-topo');
    expect(b).toMatch(/background-color:\s*var\(--cor-botao-topo\)/);
    expect(b).toMatch(/color:\s*var\(--cor-sobre-botao-topo\)/);
    expect(b).not.toMatch(/#[0-9a-f]{3,6}\b/i);
    const foco = bloco('.botao-topo:focus-visible');
    expect(foco).toMatch(/outline:[^;]*var\(--cor-texto\)/);
    expect(foco).toMatch(/box-shadow:[^;]*var\(--cor-tinta\)/);
  });
});
