// Tira capturas de tela de dist/ em 360, 768 e 1280 px (pasta capturas/, ignorada no git; `CAPTURAS_PASTA` troca a pasta).
// Cada cena grava um arquivo por largura; as cenas com `armazenado` pré-enchem o sessionStorage antes de abrir a página.
// A página nasce com os cinco temas FECHADOS: as cenas com `fechada` ficam assim (página inicial, busca); todas as outras clicam em
// "Abrir todos" antes das fotos de capítulo.
// Falha (código 1) se houver rolagem horizontal ou alvo de toque (botão, link, campo) menor que 44 px em qualquer largura,
// se a barra fixa sair do topo ou cobrir o título do tema, se o tema atual da barra não for o certo, se a página fechada
// desenhar figuras, ou se a busca não achar nada / não abrir o tema do resultado.
// Uso: npm run build && node scripts/capturas.mjs
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const LARGURAS = [360, 768, 1280];
const PASTA = resolve(process.env.CAPTURAS_PASTA ?? 'capturas');
const CHAVE = 'confina-benchmarking-2026-pagina';
const ALVO_MINIMO = 44;

// Todos os 29 campos digitados (como o produtor digitaria), dois estados escolhidos e depreciação respondida.
const VALORES = {
  'machos.peso_entrada': '380', 'machos.peso_saida': '545,5', 'machos.dias_cocho': '95', 'machos.cms': '10,2',
  'machos.gmd': '1,75', 'machos.gmc': '0,95', 'machos.rc': '54,5', 'machos.ca': '6,3', 'machos.eb': '172',
  'femeas.peso_entrada': '330', 'femeas.peso_saida': '460', 'femeas.dias_cocho': '100', 'femeas.cms': '8,9',
  'femeas.gmd': '1,3', 'femeas.gmc': '0,7', 'femeas.rc': '53', 'femeas.ca': '6,9', 'femeas.eb': '165',
  'custos.custo_nutricional': '1.250', 'custos.custo_operacional': '14,44', 'custos.diaria': '14,44', 'custos.custo_arroba': '250',
  'extras.capacidade': '8000', 'extras.giros': '2,6', 'extras.raio': '350', 'extras.colaboradores': '12', 'extras.tratos': '3',
  'extras.volumoso': '18', 'extras.mortalidade': '0,6',
};
// Cena dos capítulos de índices técnicos e custos: machos e fêmeas com números dentro, acima e abaixo da amostra
// (peso de saída de machos 700 kg > máx. 690; dias de cocho de machos 50 < mín. 60), GO e TO escolhidos, depreciação respondida.
const VALORES_INDICES = {
  'machos.peso_entrada': '380', 'machos.peso_saida': '700', 'machos.dias_cocho': '50', 'machos.cms': '10,2',
  'machos.gmd': '1,75', 'machos.gmc': '0,95', 'machos.rc': '54,5', 'machos.ca': '6,3', 'machos.eb': '172',
  'femeas.peso_entrada': '330', 'femeas.peso_saida': '460', 'femeas.dias_cocho': '100', 'femeas.cms': '8,9',
  'femeas.gmd': '1,3', 'femeas.gmc': '0,7', 'femeas.rc': '53', 'femeas.ca': '6,9', 'femeas.eb': '180',
  'custos.custo_nutricional': '12,2', 'custos.custo_operacional': '2,6', 'custos.diaria': '14,8', 'custos.custo_arroba': '250',
  'extras.capacidade': '8000', 'extras.mortalidade': '0,6',
};
// Ids dos cinco temas da barra fixa (ver `src/lib/temas.ts`) e dos 11 capítulos que ficam dentro deles.
const TEMAS = ['perfil', 'desempenho', 'cadeia', 'manejo-nutricao', 'gestao-pessoas'];
const TODOS_OS_CAPITULOS = ['manejo', 'indices', 'custos', 'reposicao', 'venda', 'gestao', 'nutricao', 'sanidade', 'infra', 'pessoas', 'iep'];
// Cada cena grava um arquivo por largura (ou só pelas `larguras` dela). `fonte` (%) simula a letra do sistema aumentada: acrescenta
// `html { font-size: N% }` depois de abrir a página (tudo no projeto é em rem, então é o que o aparelho faria).
// `armazenado` pré-enche o sessionStorage; `fechada` deixa os temas fechados (como a página nasce); `busca` digita a consulta no campo
// de busca antes das conferências; `ir` (id de tema) clica no link da barra e confere que o título do tema não fica atrás dela;
// `vista` grava também só o que cabe na tela naquele ponto; `voltarAoTopo` confere o botão "Voltar para o topo" (some no topo, aparece
// depois de rolar, não cobre a barra, o rodapé nem "Ver meus índices técnicos", rola ao topo e leva o foco ao título).
const CENAS = [
  // Página inicial como o visitante a encontra: cartões de destaque, busca, "Comece por você" e os cinco temas fechados.
  { nome: 'inicio-fechado', armazenado: null, fechada: true },
  {
    // A mesma página com dois estados e valores já digitados: o botão da barra passa a dizer "2 estados".
    nome: 'inicio-fechado-preenchido',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES },
    fechada: true,
  },
  // Busca com resultados (temas fechados): ao escolher uma figura, o tema dela abre e ela fica abaixo da barra.
  { nome: 'busca', armazenado: null, fechada: true, busca: 'sanidade' },
  // Tudo aberto, sem dados: confere rolagem horizontal e alvos de toque nos 64 cartões.
  { nome: 'topo', armazenado: null },
  {
    nome: 'preenchido',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES },
    ir: 'perfil',
    vista: true,
  },
  {
    nome: 'indices',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES_INDICES },
    // Um arquivo por capítulo (a seção inteira) e, em "Índices técnicos", a tabela por estado de machos e de fêmeas.
    capitulos: ['indices', 'custos'],
    porEstado: true,
  },
  {
    // Reposição e venda com GO e TO, capacidade (8.000, faixa "5 a 10 mil") e raio (350 km) digitados.
    nome: 'reposicao-venda',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES },
    capitulos: ['reposicao', 'venda'],
  },
  {
    // Gestão e nutrição com GO e TO, capacidade 8.000 (faixa "5 a 10 mil"), volumoso 18% e 3 tratos por dia digitados.
    nome: 'gestao-nutricao',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES },
    capitulos: ['gestao', 'nutricao'],
  },
  {
    // Os quatro últimos capítulos com GO e TO, capacidade 8.000 e 12 colaboradores (667 cabeças por colaborador) digitados.
    // `periodo`: depois da foto do capítulo de infraestrutura, clica em "Seca" e fotografa o cartão do espaço por animal.
    nome: 'final',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES },
    capitulos: ['sanidade', 'infra', 'pessoas', 'iep'],
    periodo: true,
  },
  {
    // Botão "Voltar para o topo": com a página cheia (GO e TO, dados digitados), a 360 e 1280 px, e com letra em 200% a 360 px.
    nome: 'voltar-ao-topo',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES },
    larguras: [360, 1280],
    voltarAoTopo: true,
  },
  {
    nome: 'voltar-ao-topo-fonte-200',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES },
    larguras: [360],
    fonte: 200,
    voltarAoTopo: true,
  },
  {
    // Os últimos temas da barra (a lista rola por dentro): ao ir para eles, o botão atual tem de ficar inteiro à vista na lista.
    nome: 'barra-temas',
    armazenado: null,
    larguras: [360],
    centrar: ['desempenho', 'cadeia', 'manejo-nutricao', 'gestao-pessoas'],
  },
  {
    // Letra do sistema em 150% e 200% num celular de 360 px: nenhum capítulo, nem a tabela por estado, pode passar da tela.
    nome: 'fonte-150',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES_INDICES },
    larguras: [360],
    fonte: 150,
    capitulos: TODOS_OS_CAPITULOS,
    porEstado: true,
    periodo: true,
  },
  {
    nome: 'fonte-200',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES_INDICES },
    larguras: [360],
    fonte: 200,
    capitulos: TODOS_OS_CAPITULOS,
    porEstado: true,
    periodo: true,
  },
];

if (!existsSync(resolve('dist', 'index.html'))) {
  console.error('dist/index.html não encontrado. Rode "npm run build" antes.');
  process.exit(1);
}

function portaLivre() {
  return new Promise((ok, erro) => {
    const s = createServer();
    s.once('error', erro);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });
}

async function esperarServidor(url, processo) {
  for (let i = 0; i < 100; i++) {
    if (processo.exitCode !== null) throw new Error('o "vite preview" terminou antes de responder');
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* ainda subindo */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('o "vite preview" não respondeu a tempo');
}

const porta = await portaLivre();
const url = `http://127.0.0.1:${porta}/`;
// Roda o vite direto com o node (sem npx) e em grupo próprio, para encerrar o servidor de verdade no fim.
const servidor = spawn(
  process.execPath,
  [resolve('node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(porta), '--strictPort'],
  { stdio: 'ignore', detached: true },
);

let navegador;
let estourou = false;

function encerrarServidor() {
  try {
    process.kill(-servidor.pid);
  } catch {
    servidor.kill();
  }
}
for (const sinal of ['SIGINT', 'SIGTERM']) {
  process.on(sinal, () => {
    encerrarServidor();
    process.exit(1);
  });
}

try {
  await esperarServidor(url, servidor);
  mkdirSync(PASTA, { recursive: true });
  navegador = await chromium.launch();
  for (const cena of CENAS) {
    for (const largura of cena.larguras ?? LARGURAS) {
      const pagina = await navegador.newPage({ viewport: { width: largura, height: 800 }, deviceScaleFactor: 1 });
      if (cena.armazenado) {
        await pagina.addInitScript(
          ([chave, texto]) => window.sessionStorage.setItem(chave, texto),
          [CHAVE, JSON.stringify(cena.armazenado)],
        );
      }
      await pagina.goto(url, { waitUntil: 'networkidle' });
      // A barra fixa tem um link por tema, na ordem da página, mais "Buscar" e o botão de estados (nada de links de capítulo).
      const hrefs = await pagina.evaluate(() => [...document.querySelectorAll('nav[aria-label="Temas"] a')].map((a) => a.getAttribute('href')));
      if (JSON.stringify(hrefs) !== JSON.stringify(TEMAS.map((t) => `#${t}`))) {
        estourou = true;
        console.error(`ERRO: links da barra errados em ${cena.nome} ${largura}px: ${JSON.stringify(hrefs)}`);
      }
      if (cena.fechada) {
        // A página inicial só tem os títulos dos temas: nenhum capítulo nem figura pode estar desenhado.
        const aberto = await pagina.evaluate((temas) => ({
          expandidos: temas.filter((id) => document.querySelector(`#${id} > h2 button`)?.getAttribute('aria-expanded') !== 'false').length,
          capitulos: document.querySelectorAll('main section section[id]').length,
          cartoes: document.querySelectorAll('main article').length,
        }), TEMAS);
        if (aberto.expandidos !== 0 || aberto.capitulos !== 0 || aberto.cartoes !== 0) {
          estourou = true;
          console.error(`ERRO: a página devia nascer com os temas fechados em ${cena.nome} ${largura}px: ${JSON.stringify(aberto)}`);
        }
      } else {
        await pagina.getByRole('button', { name: 'Abrir todos', exact: true }).click();
        await pagina.waitForSelector('section#iep h3');
      }
      if (cena.fonte) await pagina.addStyleTag({ content: `html { font-size: ${cena.fonte}% !important; }` });
      await pagina.evaluate(() => document.fonts.ready);
      if (cena.busca) {
        await pagina.getByRole('searchbox').fill(cena.busca);
        await pagina.waitForSelector('#busca ul a');
        const achados = await pagina.locator('#busca ul a').count();
        if (achados < 1) {
          estourou = true;
          console.error(`ERRO: a busca por "${cena.busca}" não achou nada em ${cena.nome} ${largura}px`);
        }
      }
      const { scrollWidth, innerWidth } = await pagina.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      const pequenos = await pagina.evaluate((minimo) => {
        const alvos = document.querySelectorAll(
          'button, a[href], select, input:not([type="radio"]):not([type="checkbox"]), label:has(input[type="radio"]), label:has(input[type="checkbox"])',
        );
        const lista = [];
        for (const el of alvos) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          if (r.width < minimo || r.height < minimo) {
            lista.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.id).trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
          }
        }
        return lista;
      }, ALVO_MINIMO);
      // A barra tem de ser usável em qualquer largura e tamanho de letra: todos os controles visíveis ficam dentro dela e há um jeito de
      // chegar aos temas: pelo menos 1 chip de tema INTEIRO à vista na lista OU, quando a lista some (barra estreita), o link "Temas".
      const barra = await pagina.evaluate(() => {
        const caixa = document.querySelector('.barra-topo').getBoundingClientRect();
        const lista = document.querySelector('nav[aria-label="Temas"] ul').getBoundingClientRect();
        const controles = [...document.querySelectorAll('.barra-topo button, .barra-topo > div > a')].filter((el) => el.getBoundingClientRect().width > 0);
        const fora = controles
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left < caixa.left - 1 || r.right > caixa.right + 1 || r.top < caixa.top - 1 || r.bottom > caixa.bottom + 1;
          })
          .map((el) => el.textContent.trim().slice(0, 20));
        const chips = [...document.querySelectorAll('nav[aria-label="Temas"] a')].filter((a) => {
          const r = a.getBoundingClientRect();
          return r.width > 0 && r.left >= lista.left - 1 && r.right <= lista.right + 1;
        });
        const link = document.querySelector('.barra-topo a[href="#temas"]');
        const rl = link?.getBoundingClientRect();
        const linkVisivel = !!rl && rl.width >= 44 && rl.height >= 44 && rl.left >= caixa.left - 1 && rl.right <= caixa.right + 1;
        return { fora, chipsInteiros: chips.length, linkVisivel };
      });
      if (barra.fora.length > 0 || (barra.chipsInteiros < 1 && !barra.linkVisivel)) {
        estourou = true;
        console.error(`ERRO: a barra não dá acesso aos temas ou tem controle fora dela em ${cena.nome} ${largura}px: ${JSON.stringify(barra)}`);
      }
      if (cena.fonte && !barra.linkVisivel) {
        estourou = true;
        console.error(`ERRO: com a letra em ${cena.fonte}% a barra devia mostrar o link "Temas" em ${cena.nome} ${largura}px: ${JSON.stringify(barra)}`);
      }
      if (cena.fonte && barra.linkVisivel) {
        // O link "Temas" leva à linha "Abrir todos / Fechar todos" sem ela ficar atrás da barra.
        await pagina.locator('.barra-topo a[href="#temas"]').click();
        await pagina.waitForTimeout(800);
        const linha = await pagina.evaluate(() => ({
          topo: document.getElementById('temas').getBoundingClientRect().top,
          barraFundo: document.querySelector('.barra-topo').getBoundingClientRect().bottom,
        }));
        if (linha.topo < linha.barraFundo - 1) {
          estourou = true;
          console.error(`ERRO: o link "Temas" deixou a linha dos temas atrás da barra em ${cena.nome} ${largura}px: ${JSON.stringify(linha)}`);
        }
        await pagina.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      }
      if (cena.armazenado?.ufs?.length) {
        // O botão de estados da barra mostra "N estados" por inteiro (nunca cortado), em qualquer largura.
        const botao = await pagina.evaluate(() => {
          // O botão de estados é o último da barra (antes dele vem o "Buscar").
          const b = [...document.querySelectorAll('.barra-topo button')].at(-1);
          const texto = b.querySelector('span');
          return { texto: texto.textContent, cortado: texto.scrollWidth > texto.clientWidth, nome: b.getAttribute('aria-label') };
        });
        const esperado = `${cena.armazenado.ufs.length} ${cena.armazenado.ufs.length === 1 ? 'estado' : 'estados'}`;
        if (botao.texto !== esperado || botao.cortado || !botao.nome.includes(esperado)) {
          estourou = true;
          console.error(`ERRO: botão de estados da barra errado em ${cena.nome} ${largura}px: ${JSON.stringify(botao)}`);
        }
      }
      const arquivo = resolve(PASTA, `${cena.nome}-${largura}.png`);
      await pagina.screenshot({ path: arquivo, fullPage: true });
      const alturaDaPagina = await pagina.evaluate(() => document.documentElement.scrollHeight);
      console.log(`${cena.nome} ${largura}px: ${arquivo} (página inteira: ${alturaDaPagina}px de altura)`);
      if (scrollWidth > innerWidth) {
        estourou = true;
        console.error(`ERRO: rolagem horizontal em ${cena.nome} ${largura}px (scrollWidth ${scrollWidth} > ${innerWidth})`);
      }
      for (const p of pequenos) {
        estourou = true;
        console.error(`ERRO: alvo de toque menor que ${ALVO_MINIMO}px em ${cena.nome} ${largura}px: ${p}`);
      }
      if (cena.busca) {
        // Escolhe a primeira figura da lista: o tema dela (fechado) abre sozinho e a figura fica à vista, abaixo da barra.
        const link = pagina.locator('#busca ul a[href^="#fig-"]').first();
        const alvo = (await link.getAttribute('href')).slice(1);
        await link.click();
        let anterior = -1;
        for (let i = 0; i < 40; i++) {
          const y = await pagina.evaluate(() => window.scrollY);
          if (y === anterior) break;
          anterior = y;
          await pagina.waitForTimeout(150);
        }
        await pagina.waitForTimeout(300);
        const pos = await pagina.evaluate(([id, temas]) => {
          const el = document.getElementById(id);
          const barra = document.querySelector('.barra-topo').getBoundingClientRect();
          return {
            existe: el !== null,
            topo: el?.getBoundingClientRect().top ?? null,
            barraFundo: barra.bottom,
            abertos: temas.filter((t) => document.querySelector(`#${t} > h2 button`)?.getAttribute('aria-expanded') === 'true').length,
          };
        }, [alvo, TEMAS]);
        if (!pos.existe || pos.abertos !== 1 || pos.topo < pos.barraFundo - 1) {
          estourou = true;
          console.error(`ERRO: escolher "${alvo}" na busca não abriu só o tema dele ou a barra cobre a figura em ${cena.nome} ${largura}px: ${JSON.stringify(pos)}`);
        }
        const destino = resolve(PASTA, `${cena.nome}-destino-${largura}.png`);
        await pagina.screenshot({ path: destino });
        console.log(`${cena.nome} (depois de escolher ${alvo}) ${largura}px: ${destino}`);
        const larguraDepoisBusca = await pagina.evaluate(() => document.documentElement.scrollWidth);
        if (larguraDepoisBusca > innerWidth) {
          estourou = true;
          console.error(`ERRO: rolagem horizontal depois de escolher "${alvo}" na busca em ${cena.nome} ${largura}px`);
        }
      }
      if (cena.ir) {
        // Clica no link do tema na barra fixa, espera a rolagem parar e confere o resultado.
        const link = pagina.locator(`nav[aria-label="Temas"] a[href="#${cena.ir}"]`);
        const rotuloEsperado = (await link.textContent()).trim();
        await link.click();
        let anterior = -1;
        for (let i = 0; i < 40; i++) {
          const y = await pagina.evaluate(() => window.scrollY);
          if (y === anterior) break;
          anterior = y;
          await pagina.waitForTimeout(150);
        }
        await pagina.waitForTimeout(300);
        const pos = await pagina.evaluate((id) => {
          const barra = document.querySelector('.barra-topo').getBoundingClientRect();
          const titulo = document.querySelector(`#${id} h2`).getBoundingClientRect();
          const atual = [...document.querySelectorAll('nav[aria-label="Temas"] a[aria-current="true"]')].map((a) => a.textContent.trim());
          return { barraTopo: barra.top, barraFundo: barra.bottom, tituloTopo: titulo.top, atual };
        }, cena.ir);
        if (pos.barraTopo !== 0) {
          estourou = true;
          console.error(`ERRO: a barra não ficou fixa no topo em ${cena.nome} ${largura}px (top ${pos.barraTopo})`);
        }
        if (pos.tituloTopo < pos.barraFundo) {
          estourou = true;
          console.error(`ERRO: a barra cobre o título de "${cena.ir}" em ${cena.nome} ${largura}px (${pos.tituloTopo} < ${pos.barraFundo})`);
        }
        if (pos.atual.length !== 1 || pos.atual[0] !== rotuloEsperado) {
          estourou = true;
          console.error(`ERRO: tema atual da barra errado em ${cena.nome} ${largura}px: ${JSON.stringify(pos.atual)} (esperado "${rotuloEsperado}")`);
        }
        const larguraDepois = await pagina.evaluate(() => document.documentElement.scrollWidth);
        if (larguraDepois > innerWidth) {
          estourou = true;
          console.error(`ERRO: rolagem horizontal depois de ir para "${cena.ir}" em ${cena.nome} ${largura}px`);
        }
        if (cena.vista) {
          const vista = resolve(PASTA, `${cena.nome}-vista-${largura}.png`);
          await pagina.screenshot({ path: vista });
          console.log(`${cena.nome} (vista em ${cena.ir}) ${largura}px: ${vista}`);
          // Gráfico por estado com estados em destaque e a barra "Você" (Figura 34), nas fontes reais.
          await pagina.evaluate(() => {
            const cartao = [...document.querySelectorAll('#perfil article')].find((a) => /Figura 34/.test(a.textContent));
            cartao?.scrollIntoView({ behavior: 'instant', block: 'start' });
            window.scrollBy({ top: -80, behavior: 'instant' });
          });
          await pagina.waitForTimeout(300);
          const giros = resolve(PASTA, `${cena.nome}-giros-${largura}.png`);
          await pagina.screenshot({ path: giros });
          console.log(`${cena.nome} (Figura 34) ${largura}px: ${giros}`);
        }
      }
      if (cena.centrar) {
        for (const id of cena.centrar) {
          await pagina.locator(`nav[aria-label="Temas"] a[href="#${id}"]`).click();
          let anterior = -1;
          for (let i = 0; i < 40; i++) {
            const y = await pagina.evaluate(() => window.scrollY);
            if (y === anterior) break;
            anterior = y;
            await pagina.waitForTimeout(150);
          }
          await pagina.waitForTimeout(500);
          const caixa = await pagina.evaluate(() => {
            const lista = document.querySelector('nav[aria-label="Temas"] ul').getBoundingClientRect();
            const a = document.querySelector('nav[aria-label="Temas"] a[aria-current="true"]');
            const r = a?.getBoundingClientRect();
            return { lista: [lista.left, lista.right], botao: r ? [r.left, r.right, a.textContent] : null };
          });
          // Cabe? então inteiro dentro da lista. Mais largo que a lista (ex.: "Índice de Eficiência Produtiva")? então centrado nela.
          const cabe = caixa.botao && caixa.botao[1] - caixa.botao[0] <= caixa.lista[1] - caixa.lista[0];
          const centrado = caixa.botao && Math.abs((caixa.botao[0] + caixa.botao[1]) / 2 - (caixa.lista[0] + caixa.lista[1]) / 2) <= 2;
          const inteiro = caixa.botao && caixa.botao[0] >= caixa.lista[0] - 1 && caixa.botao[1] <= caixa.lista[1] + 1;
          if (!caixa.botao || (cabe ? !inteiro : !centrado)) {
            estourou = true;
            console.error(`ERRO: o tema atual "${id}" ficou cortado na barra em ${cena.nome} ${largura}px: ${JSON.stringify(caixa)}`);
          }
          const arq = resolve(PASTA, `${cena.nome}-${id}-${largura}.png`);
          await pagina.screenshot({ path: arq, clip: { x: 0, y: 0, width: largura, height: 120 } });
          console.log(`${cena.nome} (tema atual ${id}) ${largura}px: ${arq}`);
        }
      }
      if (cena.voltarAoTopo) {
        const rolarPara = async (y) => {
          await pagina.evaluate((alvo) => window.scrollTo({ top: alvo, behavior: 'instant' }), y);
          await pagina.waitForTimeout(250); // o evento de rolagem chega no próximo quadro
        };
        await rolarPara(0);
        const noTopo = await pagina.locator('.botao-topo').count();
        await rolarPara(300);
        const pouco = await pagina.locator('.botao-topo').count();
        if (noTopo !== 0 || pouco !== 0) {
          estourou = true;
          console.error(`ERRO: o botão "Voltar para o topo" devia estar ausente no topo e depois de rolar 300 px em ${cena.nome} ${largura}px (${noTopo}, ${pouco})`);
        }
        await rolarPara(2500);
        await pagina.waitForSelector('.botao-topo');
        const geometria = await pagina.evaluate(() => {
          const b = document.querySelector('.botao-topo');
          const r = b.getBoundingClientRect();
          const barra = document.querySelector('.barra-topo').getBoundingClientRect();
          const centro = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return {
            largura: r.width, altura: r.height, direita: window.innerWidth - r.right, baixo: window.innerHeight - r.bottom,
            sobreABarra: r.top < barra.bottom, naFrente: centro === b || b.contains(centro),
            nome: b.getAttribute('aria-label'), texto: b.textContent.trim(),
            larguraPagina: document.documentElement.scrollWidth,
          };
        });
        if (geometria.largura < 48 || geometria.altura < 48 || geometria.direita < 8 || geometria.baixo < 8 || geometria.sobreABarra || !geometria.naFrente
          || geometria.nome !== 'Voltar para o topo da página' || geometria.texto !== 'Topo' || geometria.larguraPagina > innerWidth) {
          estourou = true;
          console.error(`ERRO: o botão "Voltar para o topo" está mal posicionado ou mal nomeado em ${cena.nome} ${largura}px: ${JSON.stringify(geometria)}`);
        }
        const vistaBotao = resolve(PASTA, `${cena.nome}-botao-${largura}.png`);
        await pagina.screenshot({ path: vistaBotao });
        console.log(`${cena.nome} (botão à vista) ${largura}px: ${vistaBotao}`);
        // Não cobre o conteúdo no fim da página (rodapé) nem os botões de ação do painel (rolados para a borda inferior da tela).
        await pagina.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
        const cobre = await pagina.evaluate(() => {
          const b = document.querySelector('.botao-topo').getBoundingClientRect();
          const bate = (r) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top;
          return [...document.querySelectorAll('footer p')].filter((p) => bate(p.getBoundingClientRect())).map((p) => p.textContent.slice(0, 30));
        });
        if (cobre.length > 0) {
          estourou = true;
          console.error(`ERRO: o botão "Voltar para o topo" cobre o rodapé em ${cena.nome} ${largura}px: ${JSON.stringify(cobre)}`);
        }
        const fimDaPagina = resolve(PASTA, `${cena.nome}-fim-${largura}.png`);
        await pagina.screenshot({ path: fimDaPagina });
        console.log(`${cena.nome} (fim da página) ${largura}px: ${fimDaPagina}`);
        // "Ver meus índices técnicos", rolado até ficar logo acima da borda inferior da tela (onde alguém o tocaria), não pode ficar
        // coberto pelo botão do topo.
        for (const nomeBotao of ['Ver meus índices técnicos']) {
          const alvo = pagina.getByRole('link', { name: nomeBotao });
          if ((await alvo.count()) === 0) continue;
          await alvo.first().evaluate((el) => {
            const r = el.getBoundingClientRect();
            window.scrollBy({ top: r.bottom - window.innerHeight + 90, behavior: 'instant' });
          });
          await pagina.waitForTimeout(200);
          const sobreposto = await pagina.evaluate((nomeAlvo) => {
            const b = document.querySelector('.botao-topo')?.getBoundingClientRect();
            const el = [...document.querySelectorAll('a[href]')].find((x) => x.textContent.trim() === nomeAlvo);
            if (!b || !el) return null;
            const r = el.getBoundingClientRect();
            const centro = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return {
              cobreOCentro: centro !== el && !el.contains(centro),
              areaCoberta: Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)) * Math.max(0, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top)),
            };
          }, nomeBotao);
          const arquivoBotao = resolve(PASTA, `${cena.nome}-indices-${largura}.png`);
          await pagina.screenshot({ path: arquivoBotao });
          console.log(`${cena.nome} ("${nomeBotao}" perto da borda) ${largura}px: ${arquivoBotao} ${JSON.stringify(sobreposto)}`);
          if (sobreposto?.cobreOCentro) {
            estourou = true;
            console.error(`ERRO: o botão "Voltar para o topo" cobre o centro de "${nomeBotao}" em ${cena.nome} ${largura}px`);
          }
        }
        // Clicar: rola ao topo, o botão some e o foco vai ao título principal.
        await rolarPara(2500);
        await pagina.locator('.botao-topo').click();
        let anterior = -1;
        for (let i = 0; i < 60; i++) {
          const y = await pagina.evaluate(() => window.scrollY);
          if (y === 0 || y === anterior) break;
          anterior = y;
          await pagina.waitForTimeout(150);
        }
        await pagina.waitForTimeout(300);
        const depois = await pagina.evaluate(() => ({
          y: window.scrollY, botoes: document.querySelectorAll('.botao-topo').length,
          foco: document.activeElement?.tagName, focoId: document.activeElement?.id,
        }));
        if (depois.y !== 0 || depois.botoes !== 0 || depois.foco !== 'H1' || depois.focoId !== 'inicio-da-pagina') {
          estourou = true;
          console.error(`ERRO: depois de clicar em "Voltar para o topo" a página não voltou ao topo com o foco no título em ${cena.nome} ${largura}px: ${JSON.stringify(depois)}`);
        }
      }
      if (cena.capitulos) {
        // A barra fixa cobriria o topo das fotos de seção: some só durante as fotos (não muda o layout).
        await pagina.addStyleTag({ content: '.barra-topo, .botao-topo { visibility: hidden !important; }' });
        for (const id of cena.capitulos) {
          const arquivoCap = resolve(PASTA, `${cena.nome}-${id}-${largura}.png`);
          await pagina.locator(`section#${id}`).screenshot({ path: arquivoCap });
          console.log(`${cena.nome} (capítulo ${id}) ${largura}px: ${arquivoCap}`);
        }
        if (cena.porEstado) {
          const cartao = pagina.locator('section#indices article', { hasText: 'Indicadores técnicos por estado' });
          for (const [grupo, indicador] of [['Machos', 'Eficiência biológica'], ['Fêmeas', 'Eficiência biológica'], ['Fêmeas', 'Rendimento de carcaça']]) {
            await cartao.getByRole('button', { name: grupo, exact: true }).click();
            await cartao.getByRole('button', { name: indicador, exact: true }).click();
            const arquivoEstado = resolve(PASTA, `${cena.nome}-estado-${grupo === 'Machos' ? 'machos' : 'femeas'}-${indicador === 'Rendimento de carcaça' ? 'rc' : 'eb'}-${largura}.png`);
            await cartao.screenshot({ path: arquivoEstado });
            console.log(`${cena.nome} (por estado: ${grupo}, ${indicador}) ${largura}px: ${arquivoEstado}`);
          }
        }
        if (cena.periodo) {
          const cartaoLotacao = pagina.locator('section#infra article', { hasText: 'Espaço por animal nas águas e na seca' });
          await cartaoLotacao.getByRole('button', { name: 'Seca', exact: true }).click();
          const arquivoSeca = resolve(PASTA, `${cena.nome}-infra-seca-${largura}.png`);
          await cartaoLotacao.screenshot({ path: arquivoSeca });
          console.log(`${cena.nome} (espaço por animal na seca) ${largura}px: ${arquivoSeca}`);
        }
        const larguraFinal = await pagina.evaluate(() => document.documentElement.scrollWidth);
        if (larguraFinal > innerWidth) {
          estourou = true;
          console.error(`ERRO: rolagem horizontal depois de usar o seletor por estado em ${cena.nome} ${largura}px`);
        }
      }
      await pagina.close();
    }
  }
} catch (e) {
  console.error(e);
  estourou = true;
} finally {
  try {
    await navegador?.close();
  } finally {
    encerrarServidor();
  }
}
process.exit(estourou ? 1 : 0);
