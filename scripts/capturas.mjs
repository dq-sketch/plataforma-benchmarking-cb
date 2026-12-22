// Tira capturas de tela de dist/ em 360, 768 e 1280 px (pasta capturas/, ignorada no git; `CAPTURAS_PASTA` troca a pasta).
// Cada cena grava um arquivo por largura; as cenas com `armazenado` pré-enchem o sessionStorage antes de abrir a página.
// A página nasce com os cinco temas FECHADOS: as cenas com `fechada` ficam assim (página inicial, busca); todas as outras clicam em
// "Abrir todos" antes das fotos de capítulo.
// Falha (código 1) se houver rolagem horizontal ou alvo de toque (botão, link, campo) menor que 44 px em qualquer largura,
// se a barra fixa sair do topo ou cobrir o título do tema, se o tema atual da barra não for o certo, se a página fechada
// desenhar figuras, ou se a busca não achar nada / não abrir o tema do resultado.
// O botão "Acessar benchmarking completo" (flutuante à esquerda; do rodapé no fim da página) é conferido nas cenas do botão "Voltar ao topo":
// no topo e no meio só o flutuante está à vista (sem cobrir o "Voltar ao topo" nem a barra), no fim só o do rodapé, e ao subir o flutuante volta.
// Os botões fixos são conferidos a 360, 768 e 1280 px com letra a 100%, 150% e 200% (nunca sobrepostos, texto sem vazar). Com a letra a 100% e tela de 1024 px
// ou mais, os cinco chips de tema cabem inteiros na barra (a Montserrat, mais larga, já chegou a cortar o último).
// No celular (abaixo de 640 px de largura) os botões fixos são menores: com letra a 100% ficam lado a lado e juntos ocupam no máximo 9% da altura da
// janela; com letra maior só empilham se não couberem lado a lado; em qualquer letra o texto não vaza de nenhum dos botões.
// Em toda cena com os temas abertos confere que nenhum rótulo numérico visível de barra empilhada está cortado (os que não cabem ficam escondidos).
// Em toda cena confere ainda o cabeçalho e o rodapé: as duas logos são links (nova aba, nome acessível com o destino, imagem do mesmo
// tamanho) e o rodapé não tem nenhum parágrafo nem texto além do botão. As cenas `campos-alinhados*` conferem que as caixas dos
// campos de uma mesma fileira ficam na mesma altura (±1 px) com e sem resultado calculado e com a memória de cálculo aberta, as
// `diaria-total*` conferem a "Diária total sugerida" (14,67 com 12,50 + 2,17; ausente com um só componente ou um inválido).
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

// Botões, links e campos visíveis menores que 44 px (largura ou altura), como texto para o relatório de erros.
function alvosPequenos(pagina) {
  return pagina.evaluate((minimo) => {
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
}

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
// Cenários do cálculo automático (a caixa de cálculo marcada em `armazenado.calcularAuto`).
// Aproximado: pesos e dias inteiros: o GMD calculado (1,74) é exato nas casas do indicador, mas o CA calculado (≈ 5,9) herda a incerteza.
const VALORES_APROXIMADO = {
  'machos.peso_entrada': '380', 'machos.peso_saida': '545', 'machos.dias_cocho': '95', 'machos.cms': '10,2', 'machos.rc': '54,5',
};
// Divergência relevante: GMD de machos 1,60 contra 1,48 calculado, CA de machos 7,2 contra ≈ 6,5 e GMD de fêmeas 1,5 contra 1,3.
const VALORES_DIVERGENCIA = {
  'machos.peso_entrada': '380', 'machos.peso_saida': '540', 'machos.dias_cocho': '108', 'machos.gmd': '1,60', 'machos.cms': '10,4', 'machos.ca': '7,2',
  'femeas.peso_entrada': '330', 'femeas.peso_saida': '460', 'femeas.dias_cocho': '100', 'femeas.gmd': '1,5',
};
// Só uma divergência (GMD de fêmeas 1,5 contra 1,30 calculado): o produtor escolhe "Usar o valor calculado" e abre a memória de cálculo.
const VALORES_DECISAO = {
  'femeas.peso_entrada': '330', 'femeas.peso_saida': '460', 'femeas.dias_cocho': '100', 'femeas.gmd': '1,5',
};
// IEP: GMC e custo por @ digitados; a eficiência biológica dos machos sai calculada (≈ 161, aproximada) a partir do CMS e do GMC.
const VALORES_IEP = {
  'machos.peso_entrada': '380', 'machos.peso_saida': '545,5', 'machos.dias_cocho': '95', 'machos.cms': '10,2', 'machos.rc': '54,5',
  'machos.gmc': '0,95', 'custos.custo_arroba': '250',
};
// Alinhamento dos campos: machos com PE 300, PS 500, DIAS 100 e CMS 12 (GMD e CA saem calculados, lado a lado, ao marcar a caixa).
const VALORES_ALINHAMENTO = { 'machos.peso_entrada': '300', 'machos.peso_saida': '500', 'machos.dias_cocho': '100', 'machos.cms': '12' };
// Diária total sugerida: custos nutricional e operacional válidos (soma 14,67) ou só um deles.
const VALORES_DIARIA = { 'custos.custo_nutricional': '12,50', 'custos.custo_operacional': '2,17' };
const COM_CALCULO = (valores) => ({ ufs: ['GO', 'TO'], depreciacao: 'sim', valores, calcularAuto: true, decisoes: {} });
// Ids dos cinco temas da barra fixa (ver `src/lib/temas.ts`) e dos 11 capítulos que ficam dentro deles.
const TEMAS = ['perfil', 'desempenho', 'cadeia', 'manejo-nutricao', 'gestao-pessoas'];
const TODOS_OS_CAPITULOS = ['manejo', 'indices', 'custos', 'reposicao', 'venda', 'gestao', 'nutricao', 'sanidade', 'infra', 'pessoas', 'iep'];
// Cada cena grava um arquivo por largura (ou só pelas `larguras` dela). `fonte` (%) simula a letra do sistema aumentada: acrescenta
// `html { font-size: N% }` depois de abrir a página (tudo no projeto é em rem, então é o que o aparelho faria).
// `armazenado` pré-enche o sessionStorage; `fechada` deixa os temas fechados (como a página nasce); `busca` digita a consulta no campo
// de busca antes das conferências; `ir` (id de tema) clica no link da barra e confere que o título do tema não fica atrás dela;
// `vista` grava também só o que cabe na tela naquele ponto; `voltarAoTopo` confere o botão "Voltar ao topo" (some no topo, aparece
// depois de rolar, não cobre a barra, o rodapé nem "Ver meus índices técnicos", rola ao topo e leva o foco ao título);
// `roteiro` ('aproximado', 'divergencia', 'decisao', 'iep', 'alinhamento', 'diariaTotal', 'diariaAusente') abre o cálculo automático/aviso/memória/IEP, confere os textos e grava fotos
// (as cenas dele guardam `calcularAuto: true`).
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
    // Cálculo automático com resultado aproximado: o campo mostra "≈" e "aproximado" em texto, a frase e a régua dos índices técnicos também.
    // Abre "Como a plataforma calcula" e "Ver como foi calculado" do CA de machos.
    nome: 'calculo-aproximado',
    armazenado: COM_CALCULO(VALORES_APROXIMADO),
    larguras: [360, 1280],
    roteiro: 'aproximado',
    capitulos: ['indices'],
  },
  {
    nome: 'calculo-aproximado-fonte-200',
    armazenado: COM_CALCULO(VALORES_APROXIMADO),
    larguras: [360],
    fonte: 200,
    roteiro: 'aproximado',
  },
  {
    // Divergência relevante: "Conferir meus números" abre o aviso consolidado (3 blocos, ações individuais e gerais).
    nome: 'calculo-divergencia',
    armazenado: COM_CALCULO(VALORES_DIVERGENCIA),
    larguras: [360, 1280],
    roteiro: 'divergencia',
  },
  {
    nome: 'calculo-divergencia-fonte-150',
    armazenado: COM_CALCULO(VALORES_DIVERGENCIA),
    larguras: [360],
    fonte: 150,
    roteiro: 'divergencia',
  },
  {
    nome: 'calculo-divergencia-fonte-200',
    armazenado: COM_CALCULO(VALORES_DIVERGENCIA),
    larguras: [360],
    fonte: 200,
    roteiro: 'divergencia',
  },
  {
    // Decisão "Usar o valor calculado" (GMD de fêmeas) e a memória de cálculo aberta; o original continua guardado.
    nome: 'calculo-decisao',
    armazenado: COM_CALCULO(VALORES_DECISAO),
    larguras: [360, 1280],
    roteiro: 'decisao',
    capitulos: ['indices'],
  },
  {
    nome: 'calculo-decisao-fonte-200',
    armazenado: COM_CALCULO(VALORES_DECISAO),
    larguras: [360],
    fonte: 200,
    roteiro: 'decisao',
  },
  {
    // Tabela 24 com o bloco "Onde o seu valor fica em relação ao IEP": GMC e custo por @ digitados, EB dos machos calculada e aproximada.
    nome: 'iep-posicao',
    armazenado: COM_CALCULO(VALORES_IEP),
    larguras: [360, 1280],
    roteiro: 'iep',
  },
  {
    nome: 'iep-posicao-fonte-200',
    armazenado: COM_CALCULO(VALORES_IEP),
    larguras: [360],
    fonte: 200,
    roteiro: 'iep',
  },
  {
    // Campos alinhados: cálculo automático ligado (GMD e CA calculados, vizinhos), memória de cálculo aberta, depois sem a caixa.
    nome: 'campos-alinhados',
    armazenado: COM_CALCULO(VALORES_ALINHAMENTO),
    roteiro: 'alinhamento',
  },
  {
    nome: 'campos-alinhados-fonte-200',
    armazenado: COM_CALCULO(VALORES_ALINHAMENTO),
    larguras: [360],
    fonte: 200,
    roteiro: 'alinhamento',
  },
  {
    // Diária total sugerida = nutricional + operacional (12,50 + 2,17 = 14,67 R$/cab./dia); muda, some e não toca na "Diária" digitada.
    nome: 'diaria-total',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES_DIARIA },
    larguras: [360, 1280],
    roteiro: 'diariaTotal',
  },
  {
    nome: 'diaria-total-fonte-200',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES_DIARIA },
    larguras: [360],
    fonte: 200,
    roteiro: 'diariaTotal',
  },
  {
    // Só um dos dois componentes: nada que pareça um total.
    nome: 'diaria-total-ausente',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: { 'custos.custo_nutricional': '12,50' } },
    larguras: [360, 1280],
    roteiro: 'diariaAusente',
  },
  {
    // Botão "Voltar ao topo": com a página cheia (GO e TO, dados digitados), a 360 e 1280 px, e com letra em 200% a 360 px.
    nome: 'voltar-ao-topo',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES },
    larguras: [360, 768, 1280],
    voltarAoTopo: true,
  },
  {
    nome: 'voltar-ao-topo-fonte-200',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES },
    larguras: [360, 768, 1280],
    fonte: 200,
    voltarAoTopo: true,
  },
  {
    nome: 'voltar-ao-topo-fonte-150',
    armazenado: { ufs: ['GO', 'TO'], depreciacao: 'sim', valores: VALORES },
    larguras: [360, 768, 1280],
    fonte: 150,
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

// Alinhamento: em cada grade de campos (`[data-campo-item]` são filhos diretos dela), as caixas (`input[data-campo]`) de uma mesma
// fileira têm o mesmo `top` (±1 px). Em coluna única não há comparação lateral (cada campo está sozinho na fileira).
function medirAlinhamento(pagina) {
  return pagina.evaluate(() => {
    const falhas = [];
    const tops = {};
    let comparadas = 0;
    let maxColunas = 0;
    const grades = new Set([...document.querySelectorAll('[data-campo-item]')].map((i) => i.parentElement));
    for (const grade of grades) {
      const colunas = getComputedStyle(grade).gridTemplateColumns.split(' ').filter(Boolean).length;
      maxColunas = Math.max(maxColunas, colunas);
      const caixas = [...grade.querySelectorAll(':scope > [data-campo-item] input[data-campo]')];
      for (const c of caixas) tops[c.getAttribute('data-campo')] = c.getBoundingClientRect().top + window.scrollY;
      if (colunas < 2) continue;
      for (let i = 0; i < caixas.length; i += colunas) {
        const fileira = caixas.slice(i, i + colunas);
        if (fileira.length < 2) continue;
        comparadas += 1;
        const t = fileira.map((c) => c.getBoundingClientRect().top);
        if (Math.max(...t) - Math.min(...t) > 1) falhas.push(`${fileira.map((c) => c.getAttribute('data-campo')).join(' / ')}: topos ${t.map((x) => x.toFixed(1)).join(' / ')}`);
      }
    }
    return { falhas, tops, comparadas, maxColunas, campos: Object.keys(tops).length };
  });
}

// Roteiros do cálculo automático e da posição no IEP. Cada um recebe a página já aberta (todos os temas abertos, letra simulada),
// confere textos e geometria com `ok` (marca erro e segue) e grava fotos com `foto(sufixo, alvo?)`.
const sem = (a, b) => a.replace(/\s+/g, ' ').includes(b);
const ROTEIROS = {
  aproximado: async ({ pagina, ok, foto }) => {
    const painel = pagina.locator('section#comece');
    await pagina.getByRole('button', { name: 'Como a plataforma calcula' }).click();
    const metodo = (await painel.innerText()).replace(/\s+/g, ' ');
    ok(/15 kg/.test(metodo), 'o bloco "Como a plataforma calcula" devia citar a arroba de 15 kg');
    ok(/Custo por @|custo por @/.test(metodo), 'o bloco "Como a plataforma calcula" devia dizer o que não é calculado (custo por @)');
    await pagina.getByRole('button', { name: /Ver como foi calculado.*Conversão alimentar.*machos/ }).click();
    const memoria = pagina.locator('[data-memoria-calculo]').first();
    await memoria.waitFor();
    const m = (await memoria.innerText()).replace(/\s+/g, ' ');
    ok(/Calculado pela plataforma/.test(m) && /≈ 5,9/.test(m) && /aproximado/.test(m) && /Fórmula/.test(m) && /Dados usados/.test(m),
      `a memória de cálculo do CA devia mostrar calculado "≈ 5,9 (aproximado)", fórmula e dados usados: ${m}`);
    const campo = (await painel.innerText()).replace(/\s+/g, ' ');
    ok(/Calculado pela plataforma \(aproximado\): ≈ 5,9/.test(campo), 'o campo do CA devia dizer "Calculado pela plataforma (aproximado): ≈ 5,9"');
    await memoria.scrollIntoViewIfNeeded();
    await foto('memoria');
    await pagina.addStyleTag({ content: '.barra-topo, .botao-topo, .botao-benchmarking-flutuante { visibility: hidden !important; }' }); // as fotos de elemento não levam a barra fixa
    await painel.screenshot({ path: foto.caminho('painel') });
    console.log(`  (painel Comece por você) ${foto.caminho('painel')}`);
    const frases = await pagina.evaluate(() => [...document.querySelectorAll('.frase-voce')].map((p) => p.textContent.replace(/\s+/g, ' ')));
    ok(frases.some((t) => /^Você \(calculado, aproximado\): ≈ 5,9/.test(t)), `a frase do CA devia dizer "Você (calculado, aproximado): ≈ 5,9": ${JSON.stringify(frases.slice(0, 4))}`);
    ok(frases.some((t) => /^Você \(calculado\): 1,74/.test(t)), 'a frase do GMD devia dizer "Você (calculado): 1,74" (exato, sem aproximado)');
  },

  divergencia: async ({ pagina, largura, ok, foto }) => {
    await pagina.getByRole('button', { name: 'Conferir meus números' }).click();
    const dialogo = pagina.getByRole('dialog');
    await dialogo.waitFor();
    const blocos = await pagina.evaluate(() => [...document.querySelectorAll('[role="dialog"] [data-divergencia]')].map((b) => b.getAttribute('data-divergencia')));
    ok(JSON.stringify(blocos) === JSON.stringify(['machos.gmd', 'machos.ca', 'femeas.gmd']), `o aviso devia ter 3 blocos: ${JSON.stringify(blocos)}`);
    const nome = await dialogo.getAttribute('aria-label') ?? '';
    const titulo = await dialogo.locator('h2, h3').first().innerText();
    ok(/Encontramos possíveis divergências/.test(`${nome} ${titulo}`), `título do aviso inesperado: ${titulo}`);
    ok(/Diferença 8%/.test((await dialogo.innerText()).replace(/\s+/g, ' ')), 'o bloco do GMD de machos devia mostrar "Diferença 8%"');
    // O diálogo cabe na tela e os alvos de toque de dentro dele têm 44 px ou mais.
    const caixa = await dialogo.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { esq: r.left, dir: r.right, topo: r.top, fundo: r.bottom, largura: window.innerWidth, altura: window.innerHeight, rolaX: el.scrollWidth > el.clientWidth };
    });
    ok(caixa.esq >= -1 && caixa.dir <= caixa.largura + 1 && caixa.topo >= -1 && caixa.fundo <= caixa.altura + 1 && !caixa.rolaX, `o aviso passa da tela: ${JSON.stringify(caixa)}`);
    for (const p of await alvosPequenos(pagina)) ok(false, `alvo de toque menor que ${ALVO_MINIMO}px no aviso: ${p}`);
    await foto('aviso');
    // Rola o corpo do diálogo até o fim (rodapé com as ações gerais) e confere que as quatro ações estão à vista e inteiras.
    await dialogo.evaluate((el) => {
      for (const f of el.querySelectorAll('*')) if (f.scrollHeight > f.clientHeight + 4 && getComputedStyle(f).overflowY !== 'visible') f.scrollTop = f.scrollHeight;
    });
    await pagina.waitForTimeout(150);
    const acoes = await pagina.evaluate(() => ['Revisar todos', 'Utilizar todos os calculados', 'Manter todos os informados', 'Decidir depois'].map((n) => {
      const b = [...document.querySelectorAll('[role="dialog"] button')].find((x) => x.textContent.trim() === n);
      const r = b?.getBoundingClientRect();
      return { n, visivel: !!r && r.left >= -1 && r.right <= window.innerWidth + 1 && r.top >= -1 && r.bottom <= window.innerHeight + 1 };
    }));
    for (const a of acoes) {
      if (!a.visivel) {
        // Com letra grande o rodapé rola junto com o corpo do diálogo: basta alcançar o botão rolando.
        await pagina.getByRole('button', { name: a.n, exact: true }).scrollIntoViewIfNeeded();
      }
    }
    await foto('aviso-rodape');
    const horizontal = await pagina.evaluate(() => document.documentElement.scrollWidth);
    ok(horizontal <= largura, `rolagem horizontal com o aviso aberto (${horizontal} > ${largura})`);
    // Esc fecha o aviso e devolve o foco ao botão "Conferir meus números".
    await pagina.keyboard.press('Escape');
    await pagina.waitForTimeout(150);
    const depois = await pagina.evaluate(() => ({ dialogos: document.querySelectorAll('[role="dialog"]').length, foco: document.activeElement?.textContent?.trim() }));
    ok(depois.dialogos === 0 && depois.foco === 'Conferir meus números', `Esc devia fechar o aviso e devolver o foco: ${JSON.stringify(depois)}`);
  },

  decisao: async ({ pagina, ok, foto }) => {
    await pagina.getByRole('button', { name: 'Conferir meus números' }).click();
    const dialogo = pagina.getByRole('dialog');
    await dialogo.waitFor();
    await dialogo.getByRole('button', { name: 'Usar o valor calculado' }).click();
    await foto('aviso-decidido');
    await dialogo.getByRole('button', { name: 'Fechar', exact: true }).click();
    await pagina.waitForTimeout(150);
    const estado = await pagina.evaluate((chave) => JSON.parse(window.sessionStorage.getItem(chave)), CHAVE);
    const d = estado.decisoes['femeas.gmd'];
    ok(estado.valores['femeas.gmd'] === '1,5' && d?.decisao === 'usar_calculado' && d?.original === '1,5',
      `a decisão devia guardar o original (1,5) e deixar o valor digitado intacto: ${JSON.stringify(d)}`);
    await pagina.getByRole('button', { name: /Ver como foi calculado.*Ganho médio diário.*fêmeas/ }).click();
    const memoria = pagina.locator('[data-memoria-calculo]').first();
    await memoria.waitFor();
    const m = (await memoria.innerText()).replace(/\s+/g, ' ');
    ok(/Você escolheu usar o valor calculado\. O valor que você digitou continua guardado\./.test(m) && /Informado por você 1,5/.test(m) && /Calculado pela plataforma 1,3/.test(m),
      `a memória devia mostrar o informado (1,5), o calculado (1,3) e a decisão: ${m}`);
    ok(await pagina.getByRole('button', { name: 'Voltar ao valor informado' }).count() === 1, 'faltou o botão "Voltar ao valor informado"');
    const frases = await pagina.evaluate(() => [...document.querySelectorAll('.frase-voce')].map((p) => p.textContent.replace(/\s+/g, ' ')));
    ok(frases.some((t) => /^Você \(calculado, aceito por você\): 1,3/.test(t)), `a frase devia dizer "Você (calculado, aceito por você): 1,3": ${JSON.stringify(frases.slice(0, 4))}`);
    await memoria.scrollIntoViewIfNeeded();
    await foto('memoria');
  },

  alinhamento: async ({ pagina, largura, ok, foto }) => {
    const painel = pagina.locator('section#comece');
    const conferir = async (etapa) => {
      const a = await medirAlinhamento(pagina);
      ok(a.campos === 29, `${etapa}: devia haver 29 caixas nas grades (há ${a.campos})`);
      if (a.maxColunas >= 2) ok(a.comparadas >= 8, `${etapa}: poucas fileiras comparadas (${a.comparadas})`);
      for (const f of a.falhas) ok(false, `${etapa}: caixas da mesma fileira desalinhadas (${f})`);
      const rola = await pagina.evaluate(() => document.documentElement.scrollWidth);
      ok(rola <= largura, `${etapa}: rolagem horizontal (${rola} > ${largura})`);
      return a;
    };
    // Resultado calculado nos dois campos vizinhos (GMD e CA dos machos).
    const calculados = await painel.locator('[data-mensagem] p', { hasText: /^Calculado pela plataforma/ }).allInnerTexts();
    ok(calculados.length >= 2, `devia haver dois campos "Calculado pela plataforma" (há ${calculados.length}: ${JSON.stringify(calculados)})`);
    ok(calculados.every((t) => !/Fórmula|÷|×|=/.test(t)), `o texto sob o valor calculado não repete a fórmula: ${JSON.stringify(calculados)}`);
    const antes = await conferir('com resultados calculados');
    await foto('calculados');
    // Abrir a memória de cálculo do GMD só cresce para baixo: as caixas da fileira dele e das de cima não se mexem.
    await pagina.getByRole('button', { name: /Ver como foi calculado.*Ganho médio diário.*machos/ }).click();
    await painel.locator('[data-memoria-calculo]').first().waitFor();
    const depois = await conferir('com a memória de cálculo aberta');
    const limite = antes.tops['machos.gmd'] + 1;
    for (const [chave, topo] of Object.entries(antes.tops)) {
      if (topo <= limite && Math.abs(depois.tops[chave] - topo) > 1) ok(false, `abrir a memória deslocou a caixa ${chave} (${topo.toFixed(1)} -> ${depois.tops[chave].toFixed(1)})`);
    }
    await painel.locator('[data-memoria-calculo]').first().scrollIntoViewIfNeeded();
    await foto('memoria');
    // Sem resultado calculado (caixa desmarcada): as mesmas conferências.
    await pagina.getByRole('checkbox').first().uncheck();
    await pagina.waitForTimeout(150);
    ok((await painel.locator('[data-mensagem] p', { hasText: /^Calculado pela plataforma/ }).count()) === 0, 'sem a caixa de cálculo nenhum campo devia mostrar "Calculado pela plataforma"');
    await conferir('sem resultados calculados');
    await foto('sem-calculo');
  },

  diariaTotal: async ({ pagina, ok, foto }) => {
    const painel = pagina.locator('section#comece');
    const nutricional = pagina.locator('input[data-campo="custos.custo_nutricional"]');
    const operacional = pagina.locator('input[data-campo="custos.custo_operacional"]');
    const diaria = pagina.locator('input[data-campo="custos.diaria"]');
    const linha = painel.locator('[data-diaria-total]');
    const texto = async () => ((await linha.count()) === 0 ? null : (await linha.innerText()).replace(/\s+/g, ' '));
    let t = await texto();
    ok(t !== null && /Diária total sugerida: 14,67 R\$\/cab\.\/dia/.test(t), `12,50 + 2,17 devia mostrar "Diária total sugerida: 14,67 R$/cab./dia": ${t}`);
    ok(t !== null && /Calculado pela plataforma/.test(t), `a Diária total sugerida devia dizer "Calculado pela plataforma": ${t}`);
    ok((await diaria.inputValue()) === '', 'a Diária (campo próprio) devia continuar vazia: a sugestão não a preenche');
    await linha.scrollIntoViewIfNeeded();
    await foto('com-os-dois');
    // Muda um componente: atualiza sozinha (12,50 + 3,5 = 16,00).
    await operacional.fill('3,5');
    t = await texto();
    ok(t !== null && /Diária total sugerida: 16,00 R\$\/cab\.\/dia/.test(t), `ao mudar o operacional para 3,5 devia mostrar 16,00: ${t}`);
    await nutricional.fill('10');
    t = await texto();
    ok(t !== null && /Diária total sugerida: 13,50 R\$\/cab\.\/dia/.test(t), `ao mudar o nutricional para 10 devia mostrar 13,50: ${t}`);
    // Falta um dos componentes (ou é inválido): nada que pareça total.
    for (const [campo, valor] of [[operacional, ''], [operacional, 'abc'], [operacional, '0']]) {
      await campo.fill(valor);
      t = await texto();
      const corpo = (await pagina.locator('body').innerText()).replace(/\s+/g, ' ');
      ok(t === null && !/Diária total/.test(corpo), `com o operacional "${valor}" a Diária total sugerida devia sumir: ${t}`);
    }
    await operacional.fill('2,17');
    await nutricional.fill('12,50');
    ok(/14,67/.test((await texto()) ?? ''), 'voltando aos dois valores a soma devia voltar a 14,67');
    // Valor digitado nunca é sobrescrito: a Diária digitada (14,44) fica como está e a soma continua 14,67.
    await diaria.fill('14,44');
    t = await texto();
    ok((await diaria.inputValue()) === '14,44' && /14,67/.test(t ?? ''), `a Diária digitada devia ficar 14,44 e a soma 14,67: ${t}`);
    const a = await medirAlinhamento(pagina);
    for (const f of a.falhas) ok(false, `caixas da mesma fileira desalinhadas com a Diária total sugerida (${f})`);
    await linha.scrollIntoViewIfNeeded();
    await foto('diaria-digitada');
  },

  diariaAusente: async ({ pagina, ok, foto }) => {
    const painel = pagina.locator('section#comece');
    const operacional = pagina.locator('input[data-campo="custos.custo_operacional"]');
    const corpo = async () => (await pagina.locator('body').innerText()).replace(/\s+/g, ' ');
    ok((await painel.locator('[data-diaria-total]').count()) === 0 && !/Diária total/.test(await corpo()), 'só com o nutricional (12,50) não podia aparecer "Diária total sugerida" nem soma parcial');
    await operacional.fill('abc');
    ok((await painel.locator('[data-diaria-total]').count()) === 0 && !/Diária total/.test(await corpo()), 'com o operacional inválido ("abc") não podia aparecer "Diária total sugerida"');
    await operacional.fill('');
    await operacional.scrollIntoViewIfNeeded();
    await foto('so-um');
  },

  iep: async ({ pagina, ok, foto }) => {
    const bloco = pagina.locator('[data-posicao-iep]');
    await bloco.waitFor();
    const t = (await bloco.innerText()).replace(/\s+/g, ' ');
    ok(/Onde o seu valor fica em relação ao IEP/.test(t), 'faltou o título do bloco de posição no IEP');
    ok(/≈/.test(t) && /aproximado/.test(t), 'a EB calculada devia aparecer com "≈" e "aproximado" no bloco do IEP');
    ok(!/grupo de (baixa|média|alta) eficiência é o seu|você está no grupo|seu grupo é/i.test(t), 'o bloco nunca diz em qual grupo o produtor está');
    ok(/não publica os valores de corte dos grupos do IEP; por isso não dizemos em qual grupo/.test(t), 'faltou a nota de que o relatório não publica os cortes e o grupo não é dito');
    await pagina.addStyleTag({ content: '.barra-topo, .botao-topo, .botao-benchmarking-flutuante { visibility: hidden !important; }' }); // as fotos de elemento não levam a barra fixa
    await bloco.scrollIntoViewIfNeeded();
    await bloco.screenshot({ path: foto.caminho('bloco') });
    console.log(`  (bloco de posição no IEP) ${foto.caminho('bloco')}`);
    await pagina.locator('section#iep article', { hasText: 'Tabela 24' }).first().screenshot({ path: foto.caminho('tabela-24') });
    console.log(`  (Tabela 24 inteira) ${foto.caminho('tabela-24')}`);
  },
};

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
// `--bypass-lock`: o vite recusa um segundo "preview" do mesmo projeto; a porta é livre e própria, então outro preview aberto não atrapalha.
const servidor = spawn(
  process.execPath,
  [resolve('node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(porta), '--strictPort', '--bypass-lock'],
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
          expandidos: temas.filter((id) => document.querySelector(`#${id} h2 button`)?.getAttribute('aria-expanded') !== 'false').length,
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
      const pequenos = await alvosPequenos(pagina);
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
      // Com a Montserrat (mais larga que a Barlow) a lista de temas chegou a cortar o último chip a 1280 px: com a letra a 100% e tela de 1024 px ou mais,
      // todos os cinco chips têm de caber inteiros na barra (sem rolar por dentro).
      if (!cena.fonte && largura >= 1024) {
        const lista = await pagina.evaluate(() => {
          const ul = document.querySelector('nav[aria-label="Temas"] ul');
          return { rola: ul.scrollWidth > ul.clientWidth + 1, scrollWidth: ul.scrollWidth, clientWidth: ul.clientWidth, chips: ul.querySelectorAll('a').length };
        });
        if (lista.rola || lista.chips !== 5) {
          estourou = true;
          console.error(`ERRO: a lista de temas da barra devia caber inteira (5 chips) em ${cena.nome} ${largura}px: ${JSON.stringify(lista)}`);
        }
      }
      // Só na barra estreita (celular): em 768 e 1280 px a lista de temas segue à vista também com a letra ampliada.
      if (cena.fonte && largura < 640 && !barra.linkVisivel) {
        estourou = true;
        console.error(`ERRO: com a letra em ${cena.fonte}% a barra devia mostrar o link "Temas" em ${cena.nome} ${largura}px: ${JSON.stringify(barra)}`);
      }
      if (cena.fonte && largura < 640 && barra.linkVisivel) {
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
      // Rótulos numéricos das barras empilhadas: só aparecem quando cabem INTEIROS no segmento (o que não cabe fica escondido por CSS; o valor
      // segue no `title` do segmento e no `aria-label` da barra). Um rótulo visível (dentro da altura do segmento) mais largo que o segmento
      // está cortado, e isso é erro, em qualquer largura e letra (o caso crítico é 360 px com letra a 150% e 200%).
      if (!cena.fechada) {
        const rotulos = await pagina.evaluate(() => {
          const segmentos = [...document.querySelectorAll('[data-barra] [data-segmento]')];
          let visiveis = 0;
          let escondidos = 0;
          const cortados = [];
          for (const seg of segmentos) {
            const rotulo = seg.firstElementChild;
            if (!rotulo) continue;
            const s = seg.getBoundingClientRect();
            const r = rotulo.getBoundingClientRect();
            const dentro = r.top < s.bottom - 1 && r.bottom > s.top + 1 && getComputedStyle(rotulo).visibility !== 'hidden';
            if (!dentro) {
              escondidos += 1;
              continue;
            }
            visiveis += 1;
            if (r.width > s.width + 0.01 || seg.scrollWidth > seg.clientWidth) {
              cortados.push(`"${rotulo.textContent}" ${r.width.toFixed(1)}px em segmento de ${s.width.toFixed(1)}px`);
            }
          }
          return { segmentos: segmentos.length, visiveis, escondidos, cortados };
        });
        if (cena.busca === undefined && rotulos.segmentos === 0) {
          estourou = true;
          console.error(`ERRO: nenhuma barra empilhada encontrada em ${cena.nome} ${largura}px (a checagem dos rótulos não conferiu nada)`);
        }
        if (rotulos.cortados.length > 0) {
          estourou = true;
          console.error(`ERRO: ${rotulos.cortados.length} rótulo(s) de barra empilhada cortado(s) em ${cena.nome} ${largura}px (letra ${cena.fonte ?? 100}%): ${rotulos.cortados.slice(0, 5).join('; ')}`);
        }
        if (largura === 360 && cena.fonte >= 150) {
          console.log(`  (rótulos das barras empilhadas: ${rotulos.visiveis} visíveis inteiros, ${rotulos.escondidos} escondidos por não caberem, 0 cortados)`);
        }
      }
      for (const p of pequenos) {
        estourou = true;
        console.error(`ERRO: alvo de toque menor que ${ALVO_MINIMO}px em ${cena.nome} ${largura}px: ${p}`);
      }
      // Logos do cabeçalho: dois links (nova aba, nome acessível com o destino) com a imagem no tamanho de sempre (h-10; h-12 a partir de 640 px).
      // Rodapé: nenhum parágrafo nem texto além do botão "Acessar benchmarking completo".
      const cabecalho = await pagina.evaluate(() => {
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
        const links = [...document.querySelectorAll('header a[href]')].map((a) => {
          const img = a.querySelector('img');
          const r = img?.getBoundingClientRect();
          return { href: a.getAttribute('href'), alvo: a.getAttribute('target'), rel: a.getAttribute('rel'), nome: a.getAttribute('aria-label'), alt: img?.getAttribute('alt') ?? null, altura: r?.height ?? 0, rem, filhos: a.children.length };
        });
        const rodape = document.querySelector('footer');
        return { links, rodapeParagrafos: rodape.querySelectorAll('p').length, rodapeTexto: rodape.textContent.replace(/\s+/g, ' ').trim() };
      });
      const logosEsperadas = [
        ['https://confinabrasil.com/', 'Confina Brasil', 'Confina Brasil (abre o site em nova aba)'],
        ['https://www.scotconsultoria.com.br/', 'Scot Consultoria', 'Scot Consultoria (abre o site em nova aba)'],
      ];
      const alturaLogo = (largura >= 640 ? 3 : 2.5) * (cabecalho.links[0]?.rem ?? 16);
      if (cabecalho.links.length !== 2 || logosEsperadas.some(([href, alt, nome], i) => {
        const l = cabecalho.links[i];
        return l.href !== href || l.alvo !== '_blank' || !/\bnoopener\b/.test(l.rel ?? '') || !/\bnoreferrer\b/.test(l.rel ?? '') || l.nome !== nome || l.alt !== alt || l.filhos !== 1 || Math.abs(l.altura - alturaLogo) > 1;
      })) {
        estourou = true;
        console.error(`ERRO: as logos do cabeçalho devem ser links (nova aba, rel noopener noreferrer, nome acessível com o destino, imagem de ${alturaLogo}px de altura) em ${cena.nome} ${largura}px: ${JSON.stringify(cabecalho.links)}`);
      }
      if (cabecalho.rodapeParagrafos !== 0 || cabecalho.rodapeTexto !== 'Acessar benchmarking completo') {
        estourou = true;
        console.error(`ERRO: o rodapé devia ter só o botão "Acessar benchmarking completo", sem parágrafo nem outro texto, em ${cena.nome} ${largura}px: ${JSON.stringify({ p: cabecalho.rodapeParagrafos, texto: cabecalho.rodapeTexto })}`);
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
            abertos: temas.filter((t) => document.querySelector(`#${t} h2 button`)?.getAttribute('aria-expanded') === 'true').length,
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
        // Botão "Acessar benchmarking completo": no topo da página só o flutuante está à vista (o do rodapé fica escondido).
        const estadoBenchmarking = () => pagina.evaluate(() => {
          const e = (c) => document.querySelector(c);
          const info = (el) => {
            const r = el.getBoundingClientRect();
            const css = getComputedStyle(el);
            const centro = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return {
              visivel: css.visibility === 'visible' && Number(css.opacity) > 0.99, escondido: css.visibility === 'hidden' && Number(css.opacity) === 0,
              l: r.left, r: r.right, t: r.top, b: r.bottom, largura: r.width, altura: r.height, naFrente: centro === el || el.contains(centro),
              nome: el.getAttribute('aria-label'), texto: el.textContent.trim(), href: el.getAttribute('href'), alvo: el.getAttribute('target'), rel: el.getAttribute('rel'),
              vaza: el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight, // o texto passou da caixa do botão
            };
          };
          const topo = e('.botao-topo')?.getBoundingClientRect() ?? null;
          const barra = e('.barra-topo').getBoundingClientRect();
          const bate = (a) => topo !== null && !a.escondido && a.l < topo.right && a.r > topo.left && a.t < topo.bottom && a.b > topo.top;
          const f = info(e('.botao-benchmarking-flutuante'));
          const o = info(e('.botao-benchmarking-rodape'));
          return {
            f, o, fBateNoTopo: bate(f), oBateNoTopo: bate(o), sobreABarra: f.t < barra.bottom, larguraPagina: document.documentElement.scrollWidth, janela: window.innerWidth,
            alturaJanela: window.innerHeight,
            visiveisComEsseLink: document.querySelectorAll('a[href="https://materiais.confinabrasil.com/baixar-benchmarking-cb-2026"]:not([data-escondido])').length,
          };
        });
        const NOME_BENCHMARKING = 'Acessar benchmarking completo (abre em nova aba)';
        const LINK_BENCHMARKING = 'https://materiais.confinabrasil.com/baixar-benchmarking-cb-2026';
        const conferirLink = (b, onde) => {
          if (b.nome !== NOME_BENCHMARKING || b.texto !== 'Acessar benchmarking completo' || b.href !== LINK_BENCHMARKING || b.alvo !== '_blank' || b.rel !== 'noopener noreferrer') {
            estourou = true;
            console.error(`ERRO: o botão "Acessar benchmarking completo" (${onde}) está com nome, texto ou link errado em ${cena.nome} ${largura}px: ${JSON.stringify(b)}`);
          }
        };
        const noInicio = await estadoBenchmarking();
        conferirLink(noInicio.f, 'flutuante'); conferirLink(noInicio.o, 'rodapé');
        if (!noInicio.f.visivel || !noInicio.o.escondido || noInicio.visiveisComEsseLink !== 1 || noInicio.f.altura < 48 || noInicio.f.l < 8 || noInicio.f.r > noInicio.janela - 8
          || noInicio.f.b > noInicio.alturaJanela - 8 || !noInicio.f.naFrente || noInicio.larguraPagina > noInicio.janela) {
          estourou = true;
          console.error(`ERRO: no topo da página só o botão "Acessar benchmarking completo" flutuante devia estar à vista, inteiro e dentro da tela em ${cena.nome} ${largura}px: ${JSON.stringify(noInicio)}`);
        }
        await pagina.screenshot({ path: resolve(PASTA, `${cena.nome}-benchmarking-topo-${largura}.png`) });
        const noTopo = await pagina.locator('.botao-topo').count();
        await rolarPara(300);
        const pouco = await pagina.locator('.botao-topo').count();
        if (noTopo !== 0 || pouco !== 0) {
          estourou = true;
          console.error(`ERRO: o botão "Voltar ao topo" devia estar ausente no topo e depois de rolar 300 px em ${cena.nome} ${largura}px (${noTopo}, ${pouco})`);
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
          || geometria.nome !== 'Voltar ao topo da página' || geometria.texto !== 'Voltar ao topo' || geometria.larguraPagina > innerWidth) {
          estourou = true;
          console.error(`ERRO: o botão "Voltar ao topo" está mal posicionado ou mal nomeado em ${cena.nome} ${largura}px: ${JSON.stringify(geometria)}`);
        }
        const noMeio = await estadoBenchmarking();
        if (!noMeio.f.visivel || !noMeio.o.escondido || noMeio.visiveisComEsseLink !== 1 || noMeio.fBateNoTopo || !noMeio.f.naFrente || noMeio.f.r > noMeio.janela - 8
          || noMeio.f.l < 8 || noMeio.sobreABarra || noMeio.f.altura < 48 || noMeio.larguraPagina > noMeio.janela) {
          estourou = true;
          console.error(`ERRO: no meio da página o botão "Acessar benchmarking completo" flutuante devia estar à vista, sem cobrir o "Voltar ao topo" nem a barra, em ${cena.nome} ${largura}px: ${JSON.stringify(noMeio)}`);
        }
        // Texto dentro dos botões fixos em qualquer letra; no celular com letra a 100%, lado a lado e no máximo 9% da altura da janela.
        const fixos = await pagina.evaluate(() => {
          const r = (c) => document.querySelector(c).getBoundingClientRect();
          const f = r('.botao-benchmarking-flutuante');
          const t = r('.botao-topo');
          const topoDoMaisAlto = Math.min(f.top, t.top);
          return {
            vazaTopo: (() => { const e = document.querySelector('.botao-topo'); return e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight; })(),
            ladoALado: f.right <= t.left && Math.abs(f.bottom - t.bottom) < 1,
            ocupado: window.innerHeight - topoDoMaisAlto, janela: window.innerHeight,
            folga: t.top - f.bottom, // empilhado: respiro entre os dois (negativo = sobrepostos); exigido >= 4 px
          };
        });
        const celular = largura < 640;
        if (noMeio.f.vaza || fixos.vazaTopo || noInicio.f.vaza || (!fixos.ladoALado && fixos.folga < 4)) {
          estourou = true;
          console.error(`ERRO: texto vazando de um botão fixo ou botões fixos colados em ${cena.nome} ${largura}px: ${JSON.stringify({ fixos, fVazaMeio: noMeio.f.vaza, fVazaTopo: noInicio.f.vaza })}`);
        }
        if (celular && !cena.fonte && (!fixos.ladoALado || fixos.ocupado > fixos.janela * 0.09)) {
          estourou = true;
          console.error(`ERRO: no celular com letra a 100% os botões fixos devem ficar lado a lado e ocupar no máximo 9% da altura da janela em ${cena.nome} ${largura}px: ${JSON.stringify(fixos)}`);
        }
        console.log(`${cena.nome} (botões fixos) ${largura}px: ocupam ${fixos.ocupado}px de ${fixos.janela}px (${((fixos.ocupado / fixos.janela) * 100).toFixed(1)}%), ${fixos.ladoALado ? 'lado a lado' : 'empilhados'}`);
        const vistaBotao = resolve(PASTA, `${cena.nome}-botao-${largura}.png`);
        await pagina.screenshot({ path: vistaBotao });
        console.log(`${cena.nome} (botão à vista) ${largura}px: ${vistaBotao}`);
        // No fim da página (rodapé): o flutuante já se escondeu, o botão do rodapé está à vista e o "Voltar ao topo" não cobre nenhum dos dois.
        await pagina.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
        await pagina.waitForTimeout(600); // a troca dura 0,35 s
        const noFim = await estadoBenchmarking();
        conferirLink(noFim.o, 'rodapé, no fim');
        if (!noFim.o.visivel || !noFim.f.escondido || noFim.visiveisComEsseLink !== 1 || noFim.oBateNoTopo || noFim.fBateNoTopo || !noFim.o.naFrente
          || noFim.o.altura < 56 || noFim.o.l < 8 || noFim.o.r > noFim.janela - 8 || noFim.larguraPagina > noFim.janela) {
          estourou = true;
          console.error(`ERRO: no fim da página só o botão "Acessar benchmarking completo" do rodapé devia estar à vista, sem o "Voltar ao topo" por cima, em ${cena.nome} ${largura}px: ${JSON.stringify(noFim)}`);
        }
        const fimDaPagina = resolve(PASTA, `${cena.nome}-fim-${largura}.png`);
        await pagina.screenshot({ path: fimDaPagina });
        console.log(`${cena.nome} (fim da página) ${largura}px: ${fimDaPagina}`);
        // Subindo de volta: o do rodapé some e o flutuante volta (o inverso).
        await rolarPara(2500);
        await pagina.waitForTimeout(600);
        const voltou = await estadoBenchmarking();
        if (!voltou.f.visivel || !voltou.o.escondido || voltou.visiveisComEsseLink !== 1) {
          estourou = true;
          console.error(`ERRO: ao subir do rodapé o botão flutuante devia voltar e o do rodapé sumir em ${cena.nome} ${largura}px: ${JSON.stringify(voltou)}`);
        }
        // "Ver meus índices técnicos", rolado até ficar logo acima da borda inferior da tela (onde alguém o tocaria), não pode ficar
        // coberto pelo botão do topo.
        for (const nomeBotao of ['Ver meus índices técnicos']) {
          const alvo = pagina.getByRole('link', { name: nomeBotao });
          if ((await alvo.count()) === 0) continue;
          await alvo.first().evaluate((el) => {
            const r = el.getBoundingClientRect();
            // Logo acima do mais alto dos botões fixos de baixo que estão à vista ("Voltar ao topo" e "Acessar benchmarking completo"; este sobe
            // para cima do "Voltar ao topo" em tela estreita com letra grande), com no mínimo 90 px de folga.
            const ocupado = [...document.querySelectorAll('.botao-topo, .botao-benchmarking-flutuante')]
              .filter((b) => getComputedStyle(b).visibility === 'visible')
              .reduce((maior, b) => Math.max(maior, window.innerHeight - b.getBoundingClientRect().top), 0);
            window.scrollBy({ top: r.bottom - window.innerHeight + Math.max(90, ocupado + 16), behavior: 'instant' });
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
            console.error(`ERRO: o botão "Voltar ao topo" cobre o centro de "${nomeBotao}" em ${cena.nome} ${largura}px`);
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
          console.error(`ERRO: depois de clicar em "Voltar ao topo" a página não voltou ao topo com o foco no título em ${cena.nome} ${largura}px: ${JSON.stringify(depois)}`);
        }
      }
      if (cena.roteiro) {
        const ok = (condicao, mensagem) => {
          if (!condicao) {
            estourou = true;
            console.error(`ERRO: ${mensagem} em ${cena.nome} ${largura}px`);
          }
        };
        const foto = async (sufixo) => {
          await pagina.screenshot({ path: foto.caminho(sufixo) });
          console.log(`${cena.nome} (${sufixo}) ${largura}px: ${foto.caminho(sufixo)}`);
        };
        foto.caminho = (sufixo) => resolve(PASTA, `${cena.nome}-${sufixo}-${largura}.png`);
        await ROTEIROS[cena.roteiro]({ pagina, largura, ok, foto });
        const larguraRoteiro = await pagina.evaluate(() => document.documentElement.scrollWidth);
        ok(larguraRoteiro <= innerWidth, `rolagem horizontal depois do roteiro "${cena.roteiro}" (${larguraRoteiro} > ${innerWidth})`);
        for (const p of await alvosPequenos(pagina)) ok(false, `alvo de toque menor que ${ALVO_MINIMO}px depois do roteiro "${cena.roteiro}": ${p}`);
      }
      if (cena.capitulos) {
        // A barra fixa cobriria o topo das fotos de seção: some só durante as fotos (não muda o layout).
        await pagina.addStyleTag({ content: '.barra-topo, .botao-topo, .botao-benchmarking-flutuante { visibility: hidden !important; }' });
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
