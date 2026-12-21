# Guia para a TI — Benchmarking Confina Brasil 2026 ("Onde estou?")

Este guia explica, passo a passo, como publicar a ferramenta no site confinabrasil.com (WordPress + Elementor, hospedado na
Hostinger). Os comandos e os testes descritos aqui foram executados de verdade, numa cópia limpa do projeto; o que **não** pôde
ser conferido (porque depende do servidor real da Hostinger) está marcado com **(não verificado)**.

## 1. O que é

Uma página única, que rola, com os resultados do Confina Brasil 2026 em 11 temas (64 figuras). No topo há uma barra com um botão
por tema. O pecuarista pode escolher estados para destacar e digitar os números da propriedade dele; a página mostra onde ele
fica em relação aos resultados do estudo.

- É um **site estático**: só arquivos (HTML, JavaScript, CSS, fontes e uma imagem). **Não há servidor, banco de dados, login nem API.**
- É **100% independente** de qualquer outra plataforma da empresa: não usa chaves, dados nem back-end compartilhados.
- Tudo o que o visitante digita **fica só no navegador dele** (veja a seção 8).

## 2. O que publicar

**Somente o conteúdo da pasta `dist/`**, que tem:

```
dist/
├── index.html
├── LICENCAS-FONTES.txt   (licenças das fontes Anton e Barlow; publique junto)
└── assets/        (JavaScript, CSS, 4 fontes em .woff2 + 4 em .woff, 1 imagem .webp — 11 arquivos)
```

Ao todo são 13 arquivos. Tamanho total: cerca de 571 KB (584.996 bytes; todos os KB deste guia são de 1.024 bytes). Numa primeira visita o navegador baixa 8 arquivos:
o `index.html`, 1 JavaScript (373 KB; cerca de 114 KB comprimido com gzip), 1 CSS (26 KB; cerca de 6 KB comprimido), 4 fontes `.woff2` (cerca de 84 KB no total) e a
imagem `.webp` do logotipo. O `LICENCAS-FONTES.txt` (10,4 KB) **não** é baixado pelo navegador: é só para constar no pacote. Não é preciso publicar mais nada: o código-fonte, a pasta `node_modules` e os documentos ficam de fora.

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
   requisição** (nomes de espaço XML `www.w3.org` e o texto de mensagem de erro do React em `react.dev/errors`).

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

- A página é **muito longa** (milhares de pixels de altura: cerca de 45 mil px em tela larga e 59 mil px em celular). Dentro do
  `iframe` ela rola **dentro da moldura**; por isso use uma altura grande (o teste usou 800 px de altura) e avise a equipe de design
  de que o `iframe` não "cresce" com o conteúdo. Em celulares, o link/botão costuma ser mais confortável.
- **Não use o atributo `sandbox`** no `iframe`. Testado: com `sandbox="allow-scripts"` (sem `allow-same-origin`) a página fica em
  branco, com erro de CORS no Console (`from origin 'null'`).
- Testado no Chromium, dentro de um `iframe`: a barra de temas e os botões funcionam, a rolagem acontece dentro da moldura,
  os números e os estados são guardados e nada aparece no Console, tanto com o `iframe` no mesmo endereço do site quanto em outro
  endereço (`localhost` contra `127.0.0.1`).
- Se o navegador **bloquear o armazenamento** dentro do `iframe` (por exemplo, configuração "bloquear cookies de terceiros"), a ferramenta
  continua abrindo e funcionando; só deixa de lembrar os números ao recarregar a página. Isso foi simulado (o acesso ao
  `sessionStorage` foi forçado a dar `SecurityError`), tanto na página direta quanto no `iframe`: nenhum erro no Console.
- Se o `iframe` aparecer em branco, abra `https://confinabrasil.com/benchmarking/` direto; se abrir, o problema está na
  incorporação (veja a seção 10).

## 6. O que verificar depois de publicar

Abra a página publicada, com as Ferramentas do Desenvolvedor do navegador (tecla F12):

1. A página abre, com o cabeçalho (logotipos), a barra de temas e o painel "Comece por você".
2. Digite alguns números (por exemplo, machos: ganho médio diário `1,75`) e escolha dois estados (por exemplo, Goiás e Tocantins). Os
   gráficos mostram o "Você" e os estados em destaque (vermelho).
3. Clique em cada botão da barra de temas: os 11 temas aparecem, com o título logo abaixo da barra.
4. Aba **Console**: nenhuma mensagem de erro (vermelha) nem aviso.
5. Aba **Rede (Network)**, recarregando a página: **todas** as requisições devem ser do seu próprio domínio
   (`confinabrasil.com/benchmarking/...`). Na primeira visita são 8: `index.html`, 1 `.js`, 1 `.css`, 4 fontes `.woff2` e 1 imagem `.webp`.
   Qualquer requisição para outro domínio indica que algo foi alterado nos arquivos.
6. Recarregue a página: os números e os estados continuam lá. Clique em **Limpar meus dados** e depois em **Sim, apagar**: tudo
   volta a ficar vazio.

Foi exatamente isso que um teste automatizado fez (Chromium + Playwright) com o `dist/` servido de uma subpasta: 0 erros no
Console, 8 requisições distintas, todas para o próprio servidor, 11 temas percorridos, 64 figuras presentes, estado guardado e
restaurado, limpeza funcionando.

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

- **Sem cookies.** Verificado no teste: `document.cookie` vazio e nenhum cookie no navegador.
- **Sem estatísticas, sem rastreadores, sem anúncios.**
- **Sem chamadas externas.** As fontes (Anton e Barlow) e as imagens estão dentro do pacote. Não há Google Fonts, CDN nem API.
  As licenças das fontes (SIL Open Font License 1.1) estão em `LICENCAS-FONTES.txt`, na raiz do `dist/`; o arquivo deve ser publicado junto com o resto.
  (É o único arquivo que cita endereços de sites, só como texto da licença; o `verificar-dist` o ignora pelo nome exato, e só na raiz.)
  `npm run verificar-dist` e a aba Rede (seção 6) confirmam isso.
- **Os números que o visitante digita e os estados que ele escolhe nunca saem do navegador.** Ficam na memória da página e no
  `sessionStorage` do navegador (chave `confina-benchmarking-2026-pagina`), que é **apagado quando a aba é fechada**. Recarregar a
  página mantém os dados; fechar a aba apaga. Não é usado `localStorage` (verificado: vazio).
- O botão **Limpar meus dados** (com confirmação) apaga tudo na hora; depois dele, o armazenamento fica com o estado vazio
  (`{"ufs":[],"depreciacao":null,"valores":{}}`).

## 9. Aviso de integridade dos dados (importante)

- **Somente o tópico 3.6** — as réguas e as tabelas por estado dos **indicadores técnicos e dos custos**, **exceto a mortalidade**
  (Tabela 38, que não está nesse tópico) — foi conferido, linha a linha, com o **relatório oficial** do Benchmarking Confina Brasil 2026. Essa conferência é automática: `npm run conferir-dados`
  compara `src/data/benchmarking-2026.json` com o texto oficial e deve responder `dados conferidos: 0 divergências`.
- **Todos os demais capítulos e a mortalidade** reproduzem a **releitura em gráficos** (arquivo HTML) enviada pelo cliente e **ainda não foram
  conferidos com o relatório**. Eles são conferidos apenas contra esse HTML: `npm run extrair-html -- --conferir` deve responder
  `extração conferida: 64 figuras em 11 capítulos, 44 cenários de texto, 0 diferenças`. O cliente vai trazer o restante dos dados
  para conferência.
- A própria página diz isso no rodapé: *"Sobre os dados: os indicadores técnicos e os custos (tópico 3.6), exceto a mortalidade, foram conferidos com o
  relatório oficial do Benchmarking Confina Brasil 2026. Os demais temas e a mortalidade reproduzem a releitura em gráficos do estudo
  e ainda serão conferidos com o relatório."* O cartão da mortalidade (Tabela 38) traz, dentro dele, o aviso *"Dado do estudo do
  Confina Brasil ainda não conferido com o relatório oficial (fora do tópico 3.6)."* Quando o restante for conferido, esse texto (arquivo `src/components/Rodape.tsx`) e esta seção devem ser atualizados.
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
| Letras trocadas por uma fonte comum | Arquivos `.woff2` não enviados | Confira em Rede (Network) se as 4 fontes carregam (código 200). |
| Números sumiram ao recarregar | Navegador bloqueando armazenamento (modo privado/`iframe` com cookies de terceiros bloqueados) | Comportamento esperado; a ferramenta continua funcionando só na memória. |
| `npm run verificar-dist` falha | Alguém adicionou um endereço externo ou um caminho absoluto | A mensagem diz o arquivo e o endereço; remova a causa e gere de novo. |
| Uma figura mostra "Não foi possível desenhar este gráfico." | Erro isolado naquela figura; a página continua funcionando | Avise o desenvolvimento, informando o tema e a figura. |

## 12. O que NÃO está nesta ferramenta

- **Não há login nem cadastro.** Qualquer pessoa que acesse o endereço vê a página.
- **Não há servidor, banco de dados nem API**: nada do que o visitante digita é enviado, gravado ou contado.
- **Não há ligação com a plataforma interna** da empresa (sem chaves, sem dados, sem back-end compartilhado). Ela pode ser publicada,
  atualizada ou retirada do ar sem afetar nenhum outro sistema.
- **Não calcula indicadores** do produtor: ele digita os valores; a única conta feita é a diferença percentual contra a média.
- **Não há estatísticas de uso** nem rastreamento.
- **Não está totalmente conferida contra o relatório oficial** (seção 9).
