# Guia para a TI — Benchmarking Confina Brasil 2026 ("Onde estou?")

Este guia explica, passo a passo, como publicar a ferramenta no site confinabrasil.com (WordPress + Elementor, hospedado na
Hostinger). Os comandos e os testes descritos aqui foram executados de verdade, numa cópia limpa do projeto; o que **não** pôde
ser conferido (porque depende do servidor real da Hostinger) está marcado com **(não verificado)**.

## 1. O que é

Uma página única, que rola, com os resultados do Confina Brasil 2026 (11 capítulos e 64 figuras, organizados em **cinco temas
expansíveis**). Ao abrir, a pessoa vê:

- uma faixa de **cartões de destaque** com os números gerais do levantamento (amostra, ganho médio diário, eficiência biológica e
  rendimento de carcaça dos machos, custo por arroba e diária);
- uma **busca interna** ("Buscar nos resultados"), que acha temas, capítulos e figuras mesmo com os temas fechados e abre sozinha o
  tema do resultado escolhido;
- o painel "Comece por você": o item **"1. Estados"** (botões para destacar estados nos gráficos) fica **sempre visível**; já os
  números da propriedade ficam no recolhível opcional **"Quero comparar com o meu confinamento (opcional)"**, fechado ao abrir, onde
  o pecuarista digita os indicadores dele; com isso os gráficos passam a mostrar onde ele fica em relação aos resultados do estudo, e a
  comparação com a média vem em **percentual** ("12% acima da média", "8% abaixo da média", "Igual à média"; "menos de 1% …" quando
  o arredondamento dá zero), sem julgar se é melhor ou pior. Há ainda uma caixa opcional, **desmarcada por padrão**, para a
  plataforma **calcular automaticamente** os indicadores que as fórmulas permitem e conferir se os números digitados fecham entre si
  (seção "Cálculo automático opcional", logo abaixo);
- os **cinco temas**, todos **fechados** ao carregar: Perfil e operação; Desempenho e custos; Reposição, venda e proteção de preços;
  Nutrição, sanidade e infraestrutura; Gestão, pessoas e perspectivas. Cada título é um botão que abre e fecha o tema; há também
  "Abrir todos" e "Fechar todos". Dentro de um tema aberto ficam os capítulos e as figuras. Um endereço com `#` (por exemplo
  `/benchmarking/#sanidade`) abre o tema certo e rola até o ponto.

Visual: o fundo da página é **claro** (verde-acinzentado muito claro, `#F4F7F5`), com cartões brancos e texto preto; o **verde**
(`#1f4836`/`#284e3c`) marca só a estrutura (cabeçalho, barra fixa, cabeça de cada tema, cartões de destaque, rodapé e a faixa de
título do aviso). O "Você" (o produtor) é **dourado** (`#d39136`) com contorno preto, losango e rótulo em negrito (a cor nunca é o
único sinal); os estados escolhidos vão em vermelho/coral. Um botão **"Voltar ao topo"** aparece no canto
inferior direito depois de rolar um pouco, volta ao início e leva o foco ao título. Um botão verde com contorno dourado, **"Acessar benchmarking completo"**, fica fixo no canto inferior esquerdo (abre o relatório completo em nova aba; no celular os dois botões fixos são menores e ficam lado a lado, ocupando pouco da tela); ao chegar ao fim da página ele some e o mesmo botão aparece dentro do rodapé, e volta ao canto quando a pessoa sobe. As duas logos do cabeçalho são links (nova aba) para os sites da Scot Consultoria e da Confina Brasil. O rodapé não tem texto, só esse botão. Todas as cores ficam em `src/index.css`.

No topo, uma barra fixa tem um chip por tema (título curto; ele abre o tema), o botão "Buscar" e o botão "Meus dados" (que vira
"N estados" quando há estados escolhidos). Em tela estreita ou com a letra do sistema grande, os chips somem e entra um só link
"Temas", que leva à linha "Abrir todos / Fechar todos". Os números que a pessoa digita ficam só no navegador dela (seção 8).

### Cálculo automático opcional (e o que a página mostra por conta própria)

Só com a caixa **"Quero que a plataforma calcule automaticamente os indicadores que forem possíveis com os dados informados"**
marcada. O produtor continua digitando tudo o que quiser; o digitado nunca é apagado nem trocado sem ele escolher.

- **Fórmulas** (por sexo, só em campo vazio, só quando todos os números da fórmula existem; a **arroba é de 15 kg**):
  GMD = (peso de saída − peso de entrada) ÷ dias de cocho; dias de cocho = (peso de saída − peso de entrada) ÷ GMD; peso de saída =
  peso de entrada + GMD × dias; peso de entrada = peso de saída − GMD × dias; conversão alimentar (CA) = CMS ÷ GMD; CMS = CA × GMD;
  GMD = CMS ÷ CA; eficiência biológica (EB) = CMS × 15 ÷ GMC; GMC = CMS × 15 ÷ EB; CMS = EB × GMC ÷ 15 (são as regras R1 a R10, em `src/lib/derivados.ts`).
- **O que NÃO é calculado**: o GMC a partir dos pesos (depende do rendimento de carcaça, critério de cada gestão), o rendimento de
  carcaça, os **custos** (nutricional, operacional, diária) e o **custo por @ produzida** (o relatório não publica a fórmula).
  **A arroba de 15 kg e a fórmula do custo por @ ainda precisam de confirmação da Scot.**
- **Precisão e "aproximado"**: cada número digitado vale ± meia unidade da última casa que a pessoa escreveu; a incerteza se acumula na
  conta, o resultado mostra só as casas que ela sustenta e, quando fica menos exato que a casa do relatório, vem com "≈" e a
  palavra "aproximado" (sempre em texto).
- **Conferência de consistência** (GMD, CA e EB, por sexo; só com a caixa marcada): diferença que o arredondamento explica = nenhum
  aviso; diferença maior, até **2%** do valor calculado = nota discreta sob o campo; acima de 2% = um **aviso único** com todas as
  divergências, aberto por "Conferir meus números" ou ao tocar em "Ver meus índices técnicos". Para cada uma a pessoa escolhe "Revisar os
  dados", "Usar o valor calculado" ou "Manter o valor informado" (ou decide todas de uma vez). Sob cada campo há "Ver como foi calculado"
  (fórmula e números usados) e, na caixa de cálculo, "Como a plataforma calcula". A decisão guarda o valor original, o calculado, a
  fórmula e uma assinatura; se a pessoa mudar um número envolvido, a decisão deixa de valer. O limite de 2% é um parâmetro da
  plataforma, ainda a confirmar com o cliente.
- **IEP**: a Tabela 24 mostra onde o valor do produtor fica em relação às **médias** dos três grupos de eficiência (GMC e EB dos
  machos; custo por @ com base única). **A ferramenta não diz em qual grupo ele está**: o relatório não publica os valores de corte.

- É um **site estático**: só arquivos (HTML, JavaScript, CSS, fontes e uma imagem). **Não há servidor, banco de dados, login nem API.**
- É **100% independente** de qualquer outra plataforma da empresa: não usa chaves, dados nem back-end compartilhados.
- Os números que o visitante digita e os estados que ele escolhe **ficam só no navegador dele** (veja a seção 8, que também diz o que a
  ferramenta **não** controla).

## 2. O que publicar

**Somente o conteúdo da pasta `dist/`**, que tem:

```
dist/
├── index.html
├── LICENCAS-FONTES.txt   (licença da fonte Montserrat, SIL OFL 1.1; publique junto)
└── assets/        (JavaScript, CSS, 1 fonte em .woff2 (Montserrat variável), 1 imagem .webp — 4 arquivos)
```

Ao todo são 6 arquivos. Tamanho total: cerca de 505 KB (517.464 bytes; todos os KB deste guia são de 1.024 bytes). Ao abrir a página
o navegador baixa 5 arquivos: o `index.html`, 1 JavaScript (422 KB; cerca de 128 KB comprimido com gzip), 1 CSS (36 KB; cerca de
8 KB comprimido), a fonte `.woff2` (Montserrat variável, só o conjunto latin, com todos os pesos de 100 a 900 em um único arquivo de cerca de 37 KB) e a imagem
`.webp` do logotipo. Abrir os temas não baixa mais nenhuma fonte. O `LICENCAS-FONTES.txt` (5 KB) **não** é baixado pelo navegador: é só para constar no pacote. Não é preciso publicar mais nada: o código-fonte, a pasta `node_modules` e os documentos ficam de fora.

## 3. Como gerar a pasta `dist/`

Se a equipe receber a pasta `dist/` pronta, pule para a seção 4. Para gerar do zero, a partir do código-fonte:

1. Instale o **Node.js 22.22.2 ou mais novo da série 22, 24.15 ou mais novo da série 24, ou 26 ou mais novo** (foi testado com Node 22.23.5 e npm 10.9.9). O `package.json` declara em `engines`
   `^22.22.2 || ^24.15.0 || >=26.0.0`, que é o que o Vite (gerar a pasta) e o jsdom (rodar os testes) aceitam ao mesmo tempo; as
   versões 24 e 26 não foram testadas aqui.
2. Na pasta do projeto, rode:

   ```
   npm ci
   npm run build
   ```

   `npm ci` instala as dependências exatamente como estão no `package-lock.json` (precisa de internet para baixar os pacotes do npm,
   só nessa hora). `npm run build` confere os tipos e gera a pasta `dist/`. O resultado esperado termina com `✓ built in …`.

3. Confira a pasta gerada:

   ```
   npm run verificar-dist
   ```

   Deve responder `dist ok`. Esse comando falha se encontrar qualquer endereço externo (`http://`, `https://` ou `//servidor`) ou
   qualquer caminho começando por `/` no `index.html`. A única exceção são endereços que aparecem no código mas **não geram
   requisição** (nomes de espaço XML `www.w3.org` e o texto de mensagem de erro do React em `react.dev/errors`) e os **três links de navegação do cliente**, que ficam em `src/data/links.ts` (Scot Consultoria, Confina Brasil e o relatório completo do benchmarking): abrem em nova aba só quando o produtor clica e não geram requisição. Qualquer outro endereço faz o comando falhar.

## 4. Como hospedar na Hostinger

A ferramenta usa **caminhos relativos** (`base: './'`), então funciona em qualquer subpasta. Exemplo:

1. No hPanel da Hostinger, abra **Gerenciador de Arquivos** e vá até `public_html/`.
2. Crie a pasta `benchmarking` (escolha um nome que **não** seja igual ao endereço de uma página já existente no WordPress).
3. Envie para dentro dela o **conteúdo** de `dist/` (o `index.html` e a pasta `assets/`), de modo que fique:

   ```
   public_html/benchmarking/index.html
   public_html/benchmarking/assets/…
   ```

4. Abra `https://confinabrasil.com/benchmarking/` (com a barra no final). A página deve aparecer.

Como a pasta existe de verdade no servidor, o Apache/LiteSpeed a entrega diretamente, sem passar pelo WordPress **(não verificado
na Hostinger; é o comportamento padrão de uma pasta física)**.

### A página precisa de `http://` ou `https://` — abrir o arquivo no computador não funciona

Observado num teste com o Chromium, com o mesmo `dist/`:

- **Abrindo `file:///…/dist/index.html` (duplo clique):** a página fica **em branco** (o elemento `#root` fica vazio). O Console do
  navegador mostra, para o JavaScript e para o CSS: `Access to script at 'file:///…/assets/index-….js' from origin 'null' has been
  blocked by CORS policy: Cross origin requests are only supported for protocol schemes: chrome, chrome-untrusted, data, http, https.`
  Isso acontece porque o `index.html` carrega os arquivos com `type="module" crossorigin`, e o navegador não permite isso a partir de `file://`.
- **Servindo por `http://`:** funciona. O teste usou um servidor estático comum, com o `dist/` copiado para a subpasta `benchmarking/`:

  ```
  python3 -m http.server 8765 --bind 127.0.0.1
  ```

  (executado numa pasta que contém `benchmarking/`), e a página abriu em `http://127.0.0.1:8765/benchmarking/`.

Para testar antes de publicar, portanto, use um servidor local como o acima, nunca o duplo clique no arquivo.

## 5. Como ligar a partir da página do Elementor

**Opção recomendada — link ou botão.** No Elementor, use um widget **Botão** (ou um texto com link) apontando para
`/benchmarking/` e marque "Abrir em nova janela". A ferramenta abre em tela cheia, que é o melhor para celular. **(não verificado no
Elementor; é um link comum.)**

**Opção — incorporar com `iframe`** (widget **HTML** do Elementor):

```html
<iframe src="/benchmarking/" title="Benchmarking Confina Brasil 2026 — Onde estou?"
        style="width:100%;height:85vh;min-height:800px;border:0"></iframe>
```

- Com os temas fechados (como a página abre) ela tem cerca de 3 mil px de altura em tela larga e 4,8 mil px em celular; **com todos
  os temas abertos fica muito longa** (cerca de 44 mil px em tela larga e 68 mil px em celular). Dentro do
  `iframe` ela rola **dentro da moldura**; por isso use uma altura grande (o teste usou 800 px de altura) e avise a equipe de design
  de que o `iframe` não "cresce" com o conteúdo. Em celulares, o link/botão costuma ser mais confortável.
- **Não use o atributo `sandbox`** no `iframe`. Testado: com `sandbox="allow-scripts"` (sem `allow-same-origin`) a página fica em
  branco, com erro de CORS no Console (`from origin 'null'`).
- Testado no Chromium, dentro de um `iframe` (na versão anterior da página, com os 11 capítulos sempre visíveis; não foi refeito para os cinco temas): a barra de temas e os botões funcionam, a rolagem acontece dentro da moldura,
  os números e os estados são guardados e nada aparece no Console, tanto com o `iframe` no mesmo endereço do site quanto em outro
  endereço (`localhost` contra `127.0.0.1`).
- Se o navegador **bloquear o armazenamento** dentro do `iframe` (por exemplo, configuração "bloquear cookies de terceiros"), a ferramenta
  continua abrindo e funcionando; só deixa de lembrar os números ao recarregar a página. Isso foi simulado (o acesso ao
  `sessionStorage` foi forçado a dar `SecurityError`), tanto na página direta quanto no `iframe`: nenhum erro no Console.
- Se o `iframe` aparecer em branco, abra `https://confinabrasil.com/benchmarking/` direto; se abrir, o problema está na
  incorporação (veja a seção 10).

## 6. O que verificar depois de publicar

Abra a página publicada, com as Ferramentas do Desenvolvedor do navegador (tecla F12):

1. A página abre, com o cabeçalho (logotipos), os cartões de destaque, a busca, o painel "Quero comparar com o meu confinamento"
   e os cinco temas **fechados**.
2. Escolha dois estados (por exemplo, Goiás e Tocantins) em "1. Estados"; abra o recolhível "Quero comparar com o meu confinamento"
   e digite alguns números (por exemplo, machos: ganho médio diário `1,75`). Abra um tema: os gráficos mostram o "Você" e os estados em destaque (vermelho).
3. Clique em cada um dos cinco botões da barra de temas: o tema abre e o título fica logo abaixo da barra. Clique em "Abrir todos":
   aparecem os 11 capítulos e as 64 figuras.
4. Digite `sanidade` na busca e escolha um resultado do tipo "Figura": o tema dela abre e a figura aparece abaixo da barra.
5. Aba **Console**: nenhuma mensagem de erro (vermelha) nem aviso.
6. Aba **Rede (Network)**, recarregando a página: **todas** as requisições devem ser do seu próprio domínio
   (`confinabrasil.com/benchmarking/...`). Na primeira visita são 5: `index.html`, 1 `.js`, 1 `.css`, 1 fonte
   `.woff2` (Montserrat) e 1 imagem `.webp`. Qualquer requisição para outro domínio indica que algo foi alterado nos arquivos.
7. Marque a caixa de cálculo automático, digite peso de entrada `380`, peso de saída `545` e dias de cocho `95` (machos): sob o campo do GMD aparece "Calculado pela plataforma: 1,74 …". Digite então GMD `1,9` (diferente do calculado) e toque em "Conferir meus números": abre o aviso com a divergência (informado 1,9, calculado 1,74). A comparação com a média vem em percentual ("N% acima/abaixo da média"). Role a página: o botão "Voltar ao topo" aparece no canto e volta ao início, e o botão "Acessar benchmarking completo" fica no canto inferior esquerdo até o fim da página, onde passa para dentro do rodapé. Em "Custos da operação", digite custo nutricional `12,50` e operacional `2,17`: aparece "Diária total sugerida: 14,67 R$/cab./dia" (some se um dos dois for apagado). Os links das logos e o do botão abrem em nova aba.
8. Recarregue a página: os números e os estados continuam lá. Clique em **Limpar meus dados** e depois em **Sim, apagar**: tudo
   volta a ficar vazio.

Uma conferência automatizada (Chromium + Playwright, `dist/` servido pelo `vite preview`, na estrutura de cinco temas) deu: 0 mensagens
de erro ou aviso no Console, 7 requisições com os temas fechados e 8 depois de "Abrir todos", todas para o próprio servidor, 64
figuras na tela com todos os temas abertos e nenhum cookie (rodada anterior a esta etapa; as cenas do cálculo automático, do aviso de divergências e do IEP foram acrescentadas ao `capturas.mjs`). A guarda e a restauração do estado, a limpeza e o uso dentro de `iframe`
foram testados na estrutura anterior (11 capítulos sempre visíveis) e não foram refeitos nesta; os testes automáticos do projeto
(`npm test`) continuam cobrindo o estado e a limpeza. `node scripts/capturas.mjs` confere em 360, 768 e 1280 px (e com a letra do
sistema em 150% e 200%) que não há rolagem horizontal nem alvo de toque menor que 44 px; confere ainda o alinhamento das caixas dos campos (com e sem resultado calculado), a "Diária total sugerida", os links das logos, o rodapé sem texto e a troca do botão "Acessar benchmarking completo" entre o canto e o rodapé.

## 7. Atualizações e cache

Os arquivos de `assets/` têm um código no nome (por exemplo `index-CPSlHmmm.js`) que **muda a cada versão**. Por isso eles podem ser
guardados em cache por muito tempo sem risco, e **o `index.html` é o único arquivo que precisa ser sempre baixado de novo**.

Para atualizar:

1. Gere um novo `dist/` (seção 3).
2. Envie primeiro a nova pasta `assets/` e **por último** o `index.html` (assim, ninguém vê uma página apontando para arquivos que
   ainda não chegaram).
3. Pode apagar os arquivos antigos de `assets/` (os nomes mudaram).
4. Se um plugin de cache do WordPress ou da Hostinger estiver ativo, limpe o cache depois de enviar.

Se quiser reforçar isso no servidor, um `.htaccess` dentro de `public_html/benchmarking/` costuma servir **(exemplo padrão do Apache,
não verificado na Hostinger)**:

```
<IfModule mod_headers.c>
  <FilesMatch "^index\.html$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
  <FilesMatch "\.(js|css|woff2?|webp)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
</IfModule>
```

## 8. Privacidade

### O que a página diz ao produtor

No início do painel "Comece por você" (sempre à vista, sem abrir nada), a página mostra:

> Seus números ficam só no seu aparelho. Eles não são enviados à Scot nem a ninguém, e a Scot não tem como consultá-los. A ferramenta não pede nome, e-mail nem login. Ficam só nesta aba do navegador, que os descarta ao fechá-la. Para apagá-los agora, use Limpar meus dados.

Em computador compartilhado, use Limpar meus dados antes de sair; reabrir a aba fechada ou restaurar a sessão do navegador pode trazer os números de volta.

Junto ao botão **Limpar meus dados** há uma versão curta da mesma ideia. O texto não usa as palavras "anônimo", "criptografado" ou
"seguro" de propósito: não há envio nem processamento de dados que pudessem ser anonimizados, e a ferramenta não protege os dados
com criptografia (ela simplesmente não os envia). O texto fica no arquivo `src/components/AvisoPrivacidade.tsx`; mantenha-o igual
a este guia e ao `README.md`.

### O que foi verificado no código (auditoria técnica) e como repetir

- **Nenhuma chamada de rede feita pela ferramenta.** Não há `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`,
  formulário, `iframe`, imagem ou script externos, nem `import()` por endereço, no código-fonte (`src/`, `index.html`) nem no
  JavaScript gerado (`dist/assets/*.js`). Há só três **links de navegação** (`<a href>` em nova aba, endereços em `src/data/links.ts`): as logos do cabeçalho (Scot Consultoria e Confina Brasil) e o botão "Acessar benchmarking completo" (relatório completo; o flutuante e o do rodapé usam o mesmo endereço); abrir outro site só acontece quando o produtor clica, e `tests/privacidade.test.ts` e `npm run verificar-dist` barram qualquer outro endereço. As únicas ocorrências de `postMessage` e `navigator.` no JavaScript gerado são do próprio
  React (canal interno da página para agendar desenho; leitura, sem envio, de `navigator.connection`).
- **Nenhum rastreador.** Não há Google Analytics/Tag Manager, Meta Pixel, Hotjar, Matomo, Plausible, Sentry, Clarity nem biblioteca
  parecida. As dependências em produção são só cinco, e nenhuma faz chamada de rede: `react`, `react-dom` e `scheduler` (desenho da
  página) e a fonte `@fontsource-variable/montserrat` (só o arquivo de fonte Montserrat, subconjunto latin, copiado para `dist/`).
- **Sem cookies, `localStorage`, `IndexedDB`, cache do navegador, `service worker` nem `window.name`.** O único armazenamento é a
  `sessionStorage` (chave `confina-benchmarking-2026-pagina`), que existe só enquanto a aba está aberta e nunca é compartilhada com
  outra aba. Todo acesso a ela fica dentro de `try/catch`.
- **O que entra nessa chave:** os números digitados (como texto), os estados escolhidos, a resposta sobre depreciação, a caixa de
  cálculo automático e as decisões sobre divergências (valor informado, valor calculado e a escolha). **Nunca** nome, e-mail,
  telefone, documento, login, localização nem qualquer identificação: a ferramenta não tem campo para isso.
- **Nada do que o produtor digita vai para o endereço da página.** Só se lê o `#` do endereço (links como `#sanidade`, com
  identificadores fixos de tema, capítulo e figura); nunca se escreve dados nele (não há `pushState`, `replaceState` nem
  `location.search`).
- **Os campos de número têm `autocomplete="off"`** e não há `<form>`.

Para repetir a conferência: `npm test` (o arquivo `tests/privacidade.test.ts` varre o código e **falha** se aparecer qualquer item
acima, se `sessionStorage` sair de `src/App.tsx` e `src/state/pagina.ts` ou do `try/catch`, ou se o texto prometer o que a
arquitetura não sustenta) e `npm run verificar-dist`. Atenção: o `verificar-dist` só barra **endereços externos** e caminhos
absolutos no `index.html`; ele não pegaria, por exemplo, um `fetch` para o próprio servidor ou um cookie, e por isso existe a
guarda do `npm test`. Na aba Rede (seção 6), todas as requisições devem ser do próprio domínio e nenhuma deve levar os números
digitados.

### O que **não** pode ser afirmado (fora do alcance da ferramenta)

- **O site que hospeda a página** (WordPress/Hostinger, o Elementor e qualquer página que ligue ou incorpore a ferramenta) pode ter
  seus **próprios registros de acesso** (endereço IP, horário, páginas abertas, tipo de navegador), cookies, plugins de estatística
  e rastreadores. Esses registros **não** contêm os números digitados (eles nunca vão em requisição alguma), mas a ferramenta não os
  controla nem pode garantir que não existam. O mesmo vale para qualquer CDN ou proxy colocado na frente do site.
- **O aparelho e o navegador do produtor.** A `sessionStorage` é legível, no próprio aparelho, por quem usa aquele navegador (por
  exemplo, pelas Ferramentas do Desenvolvedor) e por extensões do navegador. Recursos como "reabrir aba fechada", "restaurar a
  sessão anterior" ou "duplicar aba" podem trazer os números de volta. Em computador compartilhado, o produtor deve usar **Limpar
  meus dados** antes de sair.
- **`iframe` no mesmo endereço do site.** Se a ferramenta for incorporada por `iframe` numa página do mesmo site, qualquer script
  dessa página do WordPress (plugins, por exemplo) poderia, tecnicamente, ler a `sessionStorage` do `iframe`. Por isso a opção
  recomendada é o **link/botão** para `/benchmarking/` (a pasta serve só os arquivos estáticos da ferramenta).
- Por tudo isso, o texto mostrado ao produtor fala só dos **números** e da **ferramenta**: não promete que a visita seja invisível
  para o site.

### Orientação à TI

**Não acrescente rastreadores, estatísticas de uso, pixels de anúncio, mapas de calor, chats ou fontes externas** (Google Analytics,
Tag Manager, Meta Pixel, Hotjar e semelhantes) **dentro da ferramenta** (a pasta `dist/` / `benchmarking/`) **nem na página que a
hospeda ou a incorpora, sem avisar o produtor**. Se algum for necessário, avise o desenvolvimento antes: o texto de privacidade
precisará ser reescrito (ele deixaria de ser verdadeiro), e a guarda `tests/privacidade.test.ts` e o `npm run verificar-dist` vão
barrar o acréscimo dentro da ferramenta. Alterar à mão o `index.html` ou os arquivos de `dist/` depois do `npm run build` escapa de
todas essas conferências.

- **Sem cookies.** Verificado no teste: `document.cookie` vazio e nenhum cookie no navegador.
- **Sem chamadas externas.** A fonte (Montserrat, variável, do Google Fonts, mas hospedada aqui dentro) e as imagens estão dentro do pacote. Não há Google Fonts, CDN nem API.
  A licença da fonte (SIL Open Font License 1.1, Copyright 2011 The Montserrat Project Authors) estão em `LICENCAS-FONTES.txt`, na raiz do `dist/`; o arquivo deve ser publicado junto com o resto.
  (É o único arquivo que cita endereços de sites, só como texto da licença; o `verificar-dist` o ignora pelo nome exato, e só na raiz.)
- Recarregar a página mantém os dados; fechar a aba faz o navegador descartá-los (mas reabrir a aba fechada ou restaurar a sessão pode trazê-los de volta). O botão **Limpar meus dados** (com confirmação) apaga tudo na hora; depois
  dele, o armazenamento fica com o estado vazio
  (`{"ufs":[],"depreciacao":null,"valores":{},"calcularAuto":false,"decisoes":{}}`).

## 9. Integridade dos dados (importante)

- **Somente o tópico 3.6** — as réguas e as tabelas por estado dos **indicadores técnicos e dos custos**, **exceto a mortalidade**
  (Tabela 38, que não está nesse tópico) — foi conferido, linha a linha, com o **relatório oficial** do Benchmarking Confina Brasil 2026. Essa conferência é automática: `npm run conferir-dados`
  compara `src/data/benchmarking-2026.json` com o texto oficial e deve responder `dados conferidos: 0 divergências`.
- **Todos os demais capítulos e a mortalidade** reproduzem a **releitura em gráficos** (arquivo HTML) enviada pelo cliente e **ainda não foram
  conferidos com o relatório**. Eles são conferidos apenas contra esse HTML: `npm run extrair-html -- --conferir` deve responder
  `extração conferida: 64 figuras em 11 capítulos, 44 cenários de texto, 0 diferenças`. O cliente vai trazer o restante dos dados
  para conferência.
- A página **não traz mais** esse aviso no rodapé (decisão do cliente: o rodapé ficou sem texto). O cartão da mortalidade (Tabela 38) continua trazendo, dentro dele, o aviso *"Dado do estudo do
  Confina Brasil ainda não conferido com o relatório oficial (fora do tópico 3.6)."* Quando o restante for conferido, atualize esta seção, o `README.md` e esse aviso do cartão.
- Algumas frases do HTML foram corrigidas (português, siglas como GMD/GMC/MS, "Em GO" no lugar de "No GO", e a retirada de itens que a
  ferramenta decidiu não reproduzir, como percentuais estimados e a "regra de bolso" do raio de reposição). A lista completa e o motivo
  de cada correção estão em `src/data/relatorio/correcoes-texto.ts`.

## 10. Como atualizar os dados depois

Os dados vivem em dois lugares (não edite os JSON à mão):

| O que mudou | Arquivo de origem | O que fazer |
| --- | --- | --- |
| Indicadores técnicos e custos (tópico 3.6) | `docs/fonte/topico-3.6-benchmarking-confina-brasil-2026.md` (texto oficial) e `src/data/benchmarking-2026.json` | Atualizar o JSON conforme o relatório e rodar `npm run conferir-dados`: deve dar `0 divergências`; cada diferença é listada. |
| Demais capítulos | `docs/fonte/confina-brasil-2026-em-graficos.html` (HTML do cliente) | Trocar o HTML e rodar `npm run extrair-html`: ele regenera `src/data/relatorio/figuras.json` e `tests/fixtures/html-textos.json`. Depois rode `npm test`: os testes comparam cada texto de conclusão com o que o HTML gera, e apontam o que mudou. |

Rodar `npm run extrair-html` sobre o HTML atual **não muda nada** (verificado: "sem mudanças" nos dois arquivos). Depois de qualquer
atualização, rode tudo e publique de novo (seções 3, 4 e 7):

```
npm test
npm run typecheck
npm run conferir-dados
npm run extrair-html -- --conferir
npm run build
npm run verificar-dist
```

Os textos de conclusão de cada figura estão escritos no código (`src/components/figuras/`); mudar um número no HTML pode exigir ajustar
a frase correspondente, e os testes avisam.

## 11. Problemas comuns

| Sintoma | Causa provável | O que fazer |
| --- | --- | --- |
| Página em branco abrindo o arquivo no computador | `file://` não funciona com este tipo de página (seção 4) | Use um servidor (`python3 -m http.server`) ou publique no site. |
| Página em branco no site; Console com erro 404 | Faltou enviar a pasta `assets/` ou o nome mudou | Reenvie `index.html` **e** `assets/` da mesma geração. |
| Página em branco; Console com erro de CORS / `origin 'null'` | `iframe` com atributo `sandbox` | Remova o `sandbox` (seção 5). |
| Página em branco; Console diz que o módulo foi bloqueado por tipo MIME | O servidor entrega `.js` com tipo errado **(não verificado; possível em servidores mal configurados)** | O tipo correto é `text/javascript`; peça ao suporte da hospedagem ou ajuste no `.htaccess`. |
| Aparece a versão antiga depois de atualizar | Cache do navegador, do plugin de cache ou da CDN | Limpe o cache; confirme que o `index.html` novo foi enviado (seção 7). |
| Letras trocadas por uma fonte comum | Arquivos `.woff2` não enviados | Confira em Rede (Network) se a fonte `montserrat-latin-wght-normal-….woff2` carrega (código 200). |
| Números sumiram ao recarregar | Navegador bloqueando armazenamento (modo privado/`iframe` com cookies de terceiros bloqueados) | Comportamento esperado; a ferramenta continua funcionando só na memória. |
| `npm run verificar-dist` falha | Alguém adicionou um endereço externo ou um caminho absoluto | A mensagem diz o arquivo e o endereço; remova a causa e gere de novo. |
| Uma figura mostra "Não foi possível desenhar este gráfico." | Erro isolado naquela figura; a página continua funcionando | Avise o desenvolvimento, informando o tema e a figura. |

## 12. O que NÃO está nesta ferramenta

- **Não há login nem cadastro.** Qualquer pessoa que acesse o endereço vê a página.
- **Não há servidor, banco de dados nem API** da ferramenta: nada do que o visitante digita é enviado por ela (veja a seção 8 sobre o que o site anfitrião pode registrar).
- **Não há ligação com a plataforma interna** da empresa (sem chaves, sem dados, sem back-end compartilhado). Ela pode ser publicada,
  atualizada ou retirada do ar sem afetar nenhum outro sistema.
- **Não há pontuação composta** (nenhum "score"): a ferramenta só mostra a posição de cada número digitado em cada indicador.
- **Os mapas** (Figuras 44, 46 e 53) e a conjuntura de mercado (tópico 2 do relatório) **não estão nesta versão**.
- **Só calcula indicadores se o produtor marcar a caixa** de cálculo automático, e só os das fórmulas R1 a R10 (arroba de 15 kg, a confirmar com a Scot); **não calcula custos nem o custo por @**, e o digitado nunca é apagado. Fora a caixa, as únicas contas são a diferença percentual contra a média e a “Diária total sugerida” (custo nutricional + custo operacional digitados, em R$/cab./dia, só com os dois válidos; informativa, não preenche nem altera a diária digitada e não entra na conferência).
- **Não diz em qual grupo do IEP o produtor está** (o relatório não publica os valores de corte), só a posição em relação às médias dos grupos.
- **A ferramenta não tem estatísticas de uso** nem rastreamento (e a TI não deve acrescentá-los sem avisar o produtor: seção 8).
- **Não está totalmente conferida contra o relatório oficial** (seção 9).
