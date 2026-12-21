> **O que é este arquivo.** Cópia durável do ledger de trabalho (`.superpowers/sdd/2026-12-21-paleta-percentual-calculo-iep/progress.md`, ignorado pelo git) da etapa "paleta, percentual, cálculo opcional, conferência e posição no IEP" (tarefas 1–13 do plano `docs/superpowers/plans/2026-12-21-paleta-percentual-calculo-iep.md`). Traz o pre-flight, as decisões do controlador (Rulings 1–17), os achados menores adiados (`minor (deferred)`) e o andamento de cada tarefa, no mesmo conteúdo do original. As decisões ainda abertas com o cliente estão em `CONTEXT.md`, seção 7.

# SDD ledger — plan: /home/user/plataforma-benchmarking-cb/docs/superpowers/plans/2026-12-21-paleta-percentual-calculo-iep.md
BASE da etapa: 980a2b2 (branch claude/hopeful-ride-egvgq1; HEAD anterior f80cdbc = prévia 1 publicada; nada empurrado desde c2d4f5c).
## Pre-flight
| Par / tarefa | Produz × consome | Achado |
|---|---|---|
| T1 × T2 | T1 cria --cor-ouro/--cor-voce-fundo; T2 usa chip dourado na FraseVoce | ordem T1→T2 resolve |
| T2 × T3 | T3 precisa marcar "(calculado)" no rótulo "Você"; FraseVoce (T2) não tem prop de origem | Ruling 1 |
| T2 × T4 | T4 consome descreverDiferenca (T2) | ordem resolve |
| T3 × T4 | T4 consome ctx.valor e ctx.origem (T3) | ordem resolve |
| T1 × T4 | PosicaoIEP usa tokens do Você (T1) | ordem resolve |
| T1..T5 cada | texto interno coerente? | T1: pares/contrastes definidos; T2: remove Selo e testes; T3: estado novo sem quebrar carregamento antigo; T4: data/iep.ts duplica números de iep.tsx → iep.tsx passa a importar (sem duplicar); T5 ok |
Ruling 1: T3 pode acrescentar a prop opcional `origem` em FraseVoce e nos rótulos "Você" dos gráficos (sufixo "(calculado)"); T2 não a cria — custo se errado: T3 mexe de novo em FraseVoce.
Ruling 2: o percentual é arredondado a inteiro; abaixo de 1% vira "menos de 1% acima/abaixo da média" — decisão do controlador (o cliente deu exemplos de 10%); custo se errado: trocar o texto em uma função.
Ruling 3: EB/GMC/CMS usam arroba de 15 kg (padrão do mercado; confere com Tabela 24); custo por @ e custos NÃO são calculados (fórmula não publicada); custo se errado: calculado de EB fica ~ errado se a arroba for outra — confirmar com a Scot.
Ruling 4: no IEP não se atribui grupo ao produtor (cortes não publicados); só ordem factual contra as médias dos grupos; custo se errado: o cliente queria enquadramento — dados não permitem.
Ruling 5: CLAUDE.md não é alterado nesta etapa (pergunta na entrega).
Task 1: BASE=980a2b2; implementer DONE_WITH_CONCERNS (5a7da31); em revisão. Concerns: README/GUIA/CONTEXT ainda citam creme/Linha A (T5); selo ainda aparece (T2); rótulo da régua 'você' minúsculo.
Task 1: complete (commits 980a2b2..5a7da31, review clean)
  minor (deferred): --cor-ouro-escuro sem uso (só testes); serie-4 a ~100,6 de distância do dourado (sem folga) e teste de cinza só compara Você×coral; rótulo "você" da régua com ~12px de padding não entra na estimativa de largura (lib/regua.ts) — olhar a 360 px; título de teste "sobre o creme" (tests/capitulos-final.test.tsx:459); README/GUIA-TI/CONTEXT citam creme/Linha A (T5).
Task 2: BASE=5a7da31; dispatching implementer.
Task 2: implementer DONE_WITH_CONCERNS (b1b4b5c); em revisão. Concerns minor: separador '·' sozinho no fim de linha a 360 px; foraDoIntervalo devolvido sem uso na UI.
Task 2: complete (commits 5a7da31..b1b4b5c, review clean)
  minor (deferred): separadores "·" da FraseVoce sem aria-hidden e "·" órfão no fim de linha a 360 px; Referencia (reguas.tsx) ainda inclui 'direcao' (dead surface); foraDoIntervalo devolvido sem consumidor em produção; descreverDiferenca não barra média < 0 (irreal); teste "mesma frase" em frase-voce passa por construção (cobertura real em comparacao.test); chip do percentual saiu branco com contorno (não dourado) — cliente confirma na prévia; CONTEXT.md:28 cita diferencaPercentual (T5).
Task 3: BASE=b1b4b5c; dispatching implementer.
Task 3: implementer DONE_WITH_CONCERNS (b85e059, c14024f, 31968fc); em revisão. Decisões do implementador: calculado exibido arredondado às casas (cadeia interna sem arredondar); campo com texto inválido conta como ocupado (parâmetro reservadas).
Task 3: review: 1 Important (I1: comparação usa calculado arredondado às casas do indicador; erro até ±3–5 pp) + minors. Fix round 1/5 dispatched (BASE do fix = 31968fc).
Ruling 6: valor calculado guardado/exibido/comparado com casas+1 (meio para longe do zero, folga 1e-9) — precisão é prioridade 1 do cliente; custo se errado: o número calculado mostra uma casa a mais que o relatório; cliente confirma na prévia.
  minor (deferred): rótulo da caixa quebra no meio da palavra a 200%/360 px; barras genéricas cortariam "Você (calculado)" (inalcançável hoje); nota calculada não é região viva; fim de linha "·" etc. (T2).
Task 3: fix round 1/5 (3 addressed, 0 open — I1 casas+1, M1 espaços, M3 meio exato; commits 31968fc..64da12d)
Task 3: complete (commits b1b4b5c..64da12d, review clean)
Task 4: BASE=64da12d; dispatching implementer.

Rodada 2 (mensagem do cliente "Quero avançar com as funcionalidades…"): plano ampliado, commit 2e9316a; Tarefas 5–12 novas, antiga 5 virou 13. Rulings 7–11 no plano (conferência só com a caixa ligada; 3 alvos fixos GMD/CA/EB sem ciclo; tolerâncias em 3 faixas com incerteza propagada e LIMIAR_RELEVANCIA 2%; decisões por assinatura; privacidade só com o que a arquitetura sustenta).
Pre-flight rodada 2:
| Par | Produz × consome | Achado |
|---|---|---|
| T5 × T3 | T5 revisa o Ruling 6 (casas+1 → incerteza propagada) em derivados.ts/selecao.ts | mesma área; ordem T5 logo após T4 |
| T6 × T5 | T6 usa casasDigitadas/incerteza de T5 | T5 antes de T6 |
| T7 × T6 | T7 consome Divergencia/assinaturaDe de T6 | T6 antes de T7 |
| T8 × T7 | T8 mostra decisões (T7) | ordem resolve |
| T9 × T7,T8 | T9 usa decisões, MemoriaCalculo | ordem resolve |
| T10 × T9 | ambas editam ComeceVoce.tsx | sequencial, sem paralelo |
| T12 × todas | T12 reescreve fundos/tokens em muitos componentes; precisa vir depois das telas novas para cobrir o diálogo e o botão | T12 por último antes de T13 |
Ruling 7–11: ver plano.
Task 4: implementer DONE_WITH_CONCERNS (e8fc196, 3d59251). Review: spec aprovado com ressalvas, qualidade aprovada; 0 Critical, 2 Important (I-1 tolerância IEP aberta × semiaberta do projeto; I-2 CLAUDE.md desatualizado → cliente) + 5 minors.
Ruling 12: o IEP usa a MESMA regra do projeto ([ref−0,5u, ref+0,5u), igual a comparacao.ts), para a tela não se contradizer (FraseVoce "Igual à média" × ordem "Entre"); consequência: no GMC (1 casa) os intervalos dos três grupos são contíguos e "Entre" nunca ocorre — todo GMC cai em "Igual à média do grupo …" (coerente com a precisão de 1 casa do relatório); EB e custo por @ continuam com "Entre". Custo se errado: trocar a regra em uma função; cliente confirma na prévia.
Task 4: fix round 1/5 dispatched (I-1 via Ruling 12; M-2 parênteses duplos). FIX_BASE=3d59251.
  minor (deferred): M-1 dois rótulos "média" na mesma régua (amostra e grupo médio; formas e aria-label distinguem); M-3 rótulo quebrado fica em left:0 e perde alinhamento com o marcador (letra 200%); M-4 regex PROIBIDO do teste veta "≈"/"aproxima" na Tabela 24 → relaxar na Tarefa 5; M-5 COR_DO_CUSTO (text-erro/text-verde) nos custos dos grupos é preexistente, tom de julgamento só por cor (revisar na Tarefa 12/final); I-2 CLAUDE.md desatualizado (IEP, cálculo, paleta, nº de arquivos) → pergunta ao cliente.
Task 4: fix round 1/5 (2 addressed, 0 open; commit 3d59251..98a1b43); re-review escopada em andamento. Task 5: BASE=98a1b43; dispatching implementer (metodologia enxuta pedida pelo cliente: só testes + revisão curta Critical/Important; auditoria profunda no fim).
Task 4: complete (commits 64da12d..98a1b43, review clean; re-review escopada: I-1 e M-2 ADDRESSED, sem novos Critical/Important)
Task 5: implementer interrompido (stopped) após o commit 2cb1c0f (camada de cálculo); falta a parte de tela (≈/aproximado) e relatório; aguardando decisão do cliente para retomar.
Task 5: implementer DONE (2cb1c0f, d2b316f, 2bf9dd2, 0b5ed18); 54 arquivos / 3161 testes verdes; em revisão curta. minors do implementador: GMD tem 1 casa em campos.ts (brief dizia 2); largura heurística dos rótulos da régua; docs (GUIA/README/metodologia) ainda citam casas+1 → T8/T13; Fig. 129 não recebe 'aproximado' (conta da figura).
Task 5: complete (commits 98a1b43..0b5ed18, review clean; sem Critical/Important)
  minor (deferred): parâmetro _valor não usado em casasDeExibicao e título de teste "no máximo uma casa a mais" (cosmético); heurística de largura de rótulo da régua (×1,1 + 3 car.); textos de comparação (titulo "pelo menos metade…") não ganham "≈" com Você aproximado (decidir na revisão final); README/GUIA-TI/metodologia ainda dizem "casas+1" e a regra dos 15 kg precisa aparecer ao produtor (T8/T13); EB 10,43÷GMC 1,06 dá 0 casas (a fórmula manda, brief previa 1); GMD tem 1 casa em campos.ts.
Task 6: BASE=0b5ed18; dispatching implementer.
Task 6: implementer DONE (1ec8a50; 3193 testes verdes); em revisão curta. Concerns: calculadoExibicao 1,48 × calculado 1,4815 (tela usa o certo); incerteza exposta não inclui meia unidade do alvo; calculado aceito em campo vazio fica fora da conferência (T7 decide); LIMIAR 2% pendente do cliente.
Task 6: complete (commit 0b5ed18..1ec8a50, review clean; sem Critical/Important)
  minor (deferred): incerteza da entrada no CA, quando o GMD foi aceito como calculado, vem das casas do texto digitado (erro pequeno e conservador); relatório diz 32 testes (revisor não reexecutou).
Ruling 13: a assinatura da divergência passa a incluir também o valor EFETIVO de cada entrada (não só o texto digitado), para que aceitar o GMD calculado invalide decisões antigas sobre o CA; implementada na Tarefa 7 (ajuste mínimo em consistencia.ts). Custo se errado: decisão do CA pode reaparecer após mudar o GMD (comportamento seguro).
Task 7: BASE=1ec8a50; dispatching implementer.
Task 7: implementer DONE (70dbee2, 153475d; 56 arquivos/3226 verdes); em revisão curta. Para T8/T9: origem 'aceito' precisa de rótulo na tela (hoje origem==='calculado' não o trata); derivadosDoEstado ainda lê só os textos digitados (CA automático usa o GMD digitado, não o aceito); criarDecisao guarda calculadoExibicao (arredondado).
Task 7: complete (commits 1ec8a50..153475d, review clean; sem Critical/Important)
  minor (deferred): derivadosDoEstado lê só textos digitados (CA automático em campo vazio usa o GMD digitado, não o aceito); decidirVarias descarta item inválido em silêncio (nenhuma tela usa ainda); reducer decidir copia propriedades extras (sanear remove ao carregar); criarDecisao guarda calculadoExibicao (arredondado).
Ruling 14: derivadosDoEstado continua usando só textos digitados (não os aceitos) — evita cadeia de preenchimento automático dependente de decisões; custo se errado: CA automático em campo vazio usa o GMD digitado em vez do aceito (caso raro: GMD digitado divergente + CA vazio).
Task 8: BASE=153475d; dispatching implementer.
Task 8: implementer DONE (daf35b6, 1e389c6, c6967c7; 58 arquivos/3252 verdes); em revisão curta. Concerns: metodologia cita aviso único (existe só após T9); rótulo longo 'Você (calculado, aproximado, aceito por você)' quebra em 2 linhas — lw de figuras não revisto uma a uma; memória mostra só casas sustentadas (1,48), diferença inteira em % (cliente exemplificou 8,1% no pop-up — perguntar).
Task 8: complete (commits 153475d..c6967c7, review clean; sem Critical/Important)
  minor → levados à T9 (mesmos arquivos): MemoriaCalculo.tsx:357 "Dados usados" do GMD/CA aceito usa casas+1 em vez de casasExibicao (precisão a mais); MetodologiaCalculos.tsx:472/ComeceVoce.tsx:120 "nunca é trocado" colide com "usar o calculado"; :472 "só quando todos os números foram digitados" não vale para cadeias; :512 2% como "variação normal" sem ressalva de parâmetro pendente.
  minor (deferred): rótulo longo do Você aceito+aproximado e lw próprio de figuras não revistos; Ruling 14.
Task 9: BASE=c6967c7; dispatching implementer.
Task 9: implementer DONE_WITH_CONCERNS (4118fde, 2ccc444, f1fd778; 59 arquivos/3282 verdes); em revisão curta. Concerns: % inteiro (cliente exemplificou 8,1%) → pergunta; decidir em cadeia aplicado em ordem; rodapé ocupa ~75% da janela a 360px/200% (corpo rola); sem inert no fundo; faixa 'Depois de revisar' na última linha do painel (repetir perto do topo na revisão final); useAbrirPeloEndereco ignora defaultPrevented.
Task 9: review: 0 Critical, 2 Important (I1 foco preso/Esc falham depois de clique em área não focável do diálogo; I2 "Utilizar todos" na cadeia GMD→CA grava CA calculado sobre o GMD calculado, diferente do que o bloco mostrava). Fix round 1/5 dispatched (FIX_BASE=f1fd778).
Ruling 15: I2 — manter a aplicação em ordem (coerente: o CA aceito é conferido contra o GMD em uso) e TORNAR VISÍVEL em texto: no bloco do CA, quando o GMD também está pendente, nota "Este cálculo muda se você usar o GMD calculado"; e linha junto às ações gerais. Custo se errado: cliente pode preferir CA calculado sobre o GMD informado; trocar a ordem de aplicação é simples.
  minor (deferred): bloco velho se alvo some da conferência (fallback ?? s; raro); html.aviso-aberto overflow:hidden causa deslocamento de layout e não impede rolagem do fundo no iOS; faixa "Depois de revisar" longe dos campos (repetir perto do topo); diferença inteira (8% × 8,1% do exemplo) → pergunta.
Task 9: fix round 1/5 (2 addressed, 0 open — I1 foco preso/Esc via keydown no document; I2 nota de cadeia (Ruling 15); commits f1fd778..81e8821)
Task 9: complete (commits c6967c7..81e8821, review clean)
  minor (deferred): temCadeia olha CA já decidido (nota continua verdadeira).
Task 10: BASE=81e8821; dispatching implementer.
Task 10: implementer DONE (03bbd88, 3088bd5; 60 arquivos/3327 verdes; build+verificar-dist ok); em revisão curta. Auditoria: nenhuma rede/cookie/localStorage/analytics; só sessionStorage. Texto: 'a Scot não tem como consultá-los' (não 'anônima'). Concerns: 'ao fechar a aba somem' vs reabrir aba fechada; iframe no mesmo domínio; verificar-dist não pega fetch ao próprio servidor (guarda do npm test cobre); título 'Quero comparar…' quebra no meio da palavra a 200%/360px (pré-existente); caixas de marcar/rádios 40px (pré-existente); CLAUDE.md desatualizado (60 arquivos/3327 testes).
Task 10: review: 0 Critical, 1 Important (frase "Ao fechar esta aba, eles somem" pode ser falsa: o navegador restaura sessionStorage ao reabrir aba fechada/restaurar sessão; GUIA-TI já admite). Fix round 1/5 dispatched (FIX_BASE=3088bd5).
Ruling 16: redação final da privacidade troca "somem ao fechar" por "ficam só nesta aba do navegador, que os descarta ao fechá-la; para apagar agora, use Limpar meus dados" (+ "em computador compartilhado, use Limpar meus dados antes de sair"); custo se errado: texto menos enxuto.
  minor (deferred): padrões \baction\s*= e \bpixel\b na guarda podem dar falso positivo; guarda não pega window['fetch']/window['sessionStorage']; expect(gravaLocal) fraco no teste prático (localStorage.length===0 é a verificação real); título "Quero comparar…" quebra no meio da palavra a 200%/360px; caixas de marcar/rádios nativos de 40px (pré-existente); iframe no mesmo domínio expõe sessionStorage (GUIA recomenda link/botão).
Task 10: fix round 1/5 (1 addressed, 0 open — texto sem "somem ao fechar"; commit 3088bd5..0b60a26). Re-revisão dispensada: correção só de texto, conferida por grep (nenhum "eles somem" em src/GUIA/README) e testes verdes (60/3327) — decisão do controlador por economia pedida pelo cliente.
Task 10: complete (commits 81e8821..0b60a26)
  minor (deferred): texto longo da privacidade a 360px/200% ocupa ~1150px de altura em negrito (tirar o negrito se pesado); CLAUDE.md desatualizado (60 arquivos/3327 testes).
Task 11: BASE=0b60a26; dispatching implementer.
Task 11: implementer DONE (348567a, c596fe4; 61 arquivos/3360 verdes; build+verificar-dist+capturas ok). Botão dourado com texto preto, anel duplo, foco ao h1, rodapé pb-24, some com o aviso aberto.
Ruling 17: a revisão independente curta da Tarefa 11 é feita JUNTO com a da Tarefa 12 (a T12 muda tokens/fundos que o botão usa; evita revisar duas vezes). Custo se errado: um achado da T11 só aparece após a T12.
  minor (deferred): com letra 200% a 360px o botão cobre parte de "Ver meus índices técnicos" parado na borda inferior (some ao rolar); anel de foco duplo verificado só por CSS/testes, não por captura com Tab.
Task 12: BASE=c596fe4; dispatching implementer.
Task 12: implementer DONE (dd34e71, 8163cd3; 62 arquivos/3384 verdes; build+verificar-dist+capturas ok). Fundo da página #F4F7F5; verde só em estrutura. Concerns: pesado empilhar 6 cartões verdes + 5 cabeças de tema a 360px (alternativa: cartões brancos com topo verde); rodapé do diálogo a 200%; --cor-fundo-3 fora da paleta; README/GUIA/CLAUDE podem citar 'fundo verde'; sem captura automática do diálogo. Revisão curta conjunta T11+T12 em andamento (BASE 0b60a26).
Task 11: complete (commits 0b60a26..c596fe4, review clean — revisão conjunta com T12)
Task 12: complete (commits c596fe4..8163cd3, review clean; sem Critical/Important)
  minor (deferred): 360px abertura pesada (6 cartões verdes ≈ 2 telas + 5 cabeças de tema verdes; alternativa: cartões brancos com topo verde → pergunta ao cliente); texto de paridade do HTML do cliente diz "losango preto" mas o Você é losango dourado com contorno preto (figuras.json); hover do botão de topo (#C1802A) quase igual ao normal; README/CLAUDE.md dizem "fundo verde"/creme; --cor-fundo-3 fora da paleta do cliente.
Task 13: BASE=8163cd3; documentação, verificação completa, revisão final do ramo, prévia.
Final: BASE da etapa = f80cdbc; HEAD=982573f; verificação completa verde (typecheck; 62 arquivos/3384 testes; conferir-dados 0; extrair-html 0 diferenças; build+verificar-dist ok). Revisão final do ramo (opus) dispatching.
Revisão final (opus): veredito "Pronto com correções"; 0 Critical, 1 Important (I-1: divergência nova que surge de uma decisão tomada dentro do aviso não aparece no aviso aberto — reproduzido: PE300 PS500 D100 GMD1,5 CMS12 CA8; "Usar o valor calculado" no GMD → rodapé desabilitado/"Fechar", depois 2º aviso com o CA; "Utilizar todos" idem), 2 minors a corrigir agora (M-A Tabela 20 diz "losango preto" → correção nomeada em correcoes-texto.ts com motivo; M-B Ruling 12 → frase "Igual à média do grupo…" pode ser lida como enquadramento), demais 12 validações do cliente passaram. Onda única de correções dispatched (FIX_BASE=982573f).
Ruling 18: M-B — trocar a frase do IEP "Igual à média do grupo de eficiência X (v)" por "Mesmo valor da média publicada do grupo de eficiência X (v)" e levar a Ruling 12 como pergunta ao cliente; custo se errado: redação.
Ruling 19: M-A — a correção de "losango preto" entra como entrada nomeada, com motivo, na lista única correcoes-texto.ts (mecanismo previsto no CLAUDE.md), e os testes de paridade aplicam a mesma lista ao gabarito; não é alteração de dados.
  deferred (esperar, vão ao relatório): Ruling 14; CLAUDE.md desatualizado; botões individuais clicáveis sem efeito quando o bloco deixa de ser relevante; "Decidir depois" reabre a cada clique em "Ver meus índices técnicos"; fundo do diálogo sem inert; overflow iOS; faixa "Depois de revisar" longe dos campos; 360px/200%; hover do botão de topo; tokens sem uso; separadores "·" sem aria-hidden; foraDoIntervalo/direcao sem uso; padrões amplos da guarda; decidirVarias descarta item inválido em silêncio. Não verificado pelo revisor: diálogo a 360px/200% e leitor de tela real.
Onda final: re-revisão escopada — M-A e M-B ADDRESSED; I-1 parcialmente (blocos novos entram no mesmo aviso, sem 2º diálogo, rodapé ativo, "Manter" não reabre, índices só seguem ao resolver); novo Important I-1b: o bloco que NASCEU depois de uma decisão (CA depois do GMD) some do diálogo quando o produtor decide sobre ele (chaves recalculadas a cada render, sem acumular); GMD fica com "Você escolheu…", CA some sem a escolha em texto. Sem perda de dado, sem loop; decisão fica registrada e visível na memória de cálculo.
Ruling 20: I-1b estacionado (a skill não permite 2ª onda; é incoerência de experiência, não de dados) — correção prevista: useRef<Set> acumulando as chaves já vistas em AvisoDivergencias.tsx + teste que confira blocos() = ['machos.gmd','machos.ca'] após decidir o CA; vai ao cliente como pendência conhecida com a correção pronta para pedir. Custo se errado: o produtor vê o bloco da conversão alimentar desaparecer ao decidi-lo.
  minor (deferred): CONTEXT.md linha ~96 ainda diz que a paridade "ainda diz losango preto" (obsoleto com M-A).
Estado: HEAD=024ecc4; verificação final verde (62 arquivos/3390). Próximo: publicar prévia privada nova (sem push).
