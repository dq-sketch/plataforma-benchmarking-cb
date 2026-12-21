# SDD ledger — plan: /home/user/plataforma-benchmarking-cb/docs/superpowers/plans/2026-12-21-rodada-correcoes-finais.md

Branch: claude/hopeful-ride-egvgq1 (ferramenta-benchmarking preservada). Sem push.
Spec: CLAUDE.md + docs/superpowers/specs/2026-12-16-revisao-1-pagina-unica.md

## Pré-voo (conflitos entre tarefas)
| Tarefas | Arquivo/interface compartilhado | Achado |
|---|---|---|
| B3 × B5 | verificar-dist.mjs / dist | B3 adiciona arquivo .txt ao dist; B5 endurece verificador. Rodar B3 antes: verificador atual deve aceitar o .txt (URLs da OFL não são "http://" externas? checar). Ruling 1: se a licença contiver URL http(s) e o verificador reprovar, o implementador de B3 reporta; não afrouxar o verificador. |
| B3 × B6b | GUIA-TI.md | B3 mexe em §2; B6b na versão do Node. Sem sobreposição de linhas. |
| B5 × B6b | verificar-dist.test.ts | ambos editam; B5 antes, B6b depois (skipIf). |
| B6c × B6d | desenhar.tsx | B6c remove desenharChamada, B6d troca regra do eixo; ordem B6c→B6d. |
| B6d × B6e | nenhum | ok |
Cada tarefa é coerente consigo mesma. Ruling 2: plano agrupa B6(a–h) em B6a–B6e. Ruling 3: Esc cancela etc. seguem o texto do CONTEXT.md §5.
Ordem: B3, B5, B6a, B6b, B6c, B6d, B6e. Modelo implementadores: sonnet; revisores: sonnet.

Ruling 4 (B3): a licença OFL integral contém 3 URLs (texto de copyright que a OFL manda manter); verificar-dist reprovava. Decisão: exceção estreita no verificador SÓ para o arquivo exato `LICENCAS-FONTES.txt` (URLs lá são texto, não carregam nada); qualquer outro arquivo ou outro .txt com URL externa continua reprovando; teste prova as duas coisas. Custo se errada: reverter a exceção e reescrever o arquivo. B5 depois endurece o resto do verificador sem remover a exceção.
Task B3: complete (commits 8f8a819..495fac6, review clean)
minor (deferred): GUIA-TI.md:28-30 unidades de KB misturadas (base 1000 e 1024); §8 parêntese sobre URLs poderia ser mais curto. Tratar na verificação final/README-GUIA.
Task B5: complete (commits 495fac6..f8c32db, review clean)
minor (deferred): verificar-dist.mjs:87-92 ignora porta/search/hash do endereço w3.org (risco desprezível); sem teste automático de ausência do polyfill no dist.
Task B6a: complete (commits f8c32db..b7d4685, review clean)
minor (deferred): Esc só cancela com foco dentro do grupo de confirmação (clicar fora/Tab para fora deixa a pergunta aberta, sem apagar nada); listener global descartado por escopo.
Task B6b: complete (commits b7d4685..45c6742, review clean)
minor (deferred): README.md:11 cita Node 22/jsdom 22.22.2 mas não o intervalo `engines` completo; alinhar com GUIA-TI na verificação final.
Task B6c: complete (commits 45c6742..b3fdfe0, review clean)
minor (deferred): scripts/extrair-html.mts:202 mantém `eslint-disable-line` morto (fora da lista do brief).
Ruling 5 (B6d): `tests/desenhar-estrutura.test.tsx` e `tests/barras.test.tsx` calculam `* 1.04` como oráculo independente do valor esperado; trocá-los pelo helper os tornaria tautológicos. Decisão: os testes continuam com o literal (provam que o número não mudou); só se acrescenta teste unitário do helper. Também há a forma sem produtor (`por-estado.tsx:133`, `Math.max(...)*1.04`): o helper cobre as duas formas, resultado numérico idêntico. Custo se errada: trocar o literal dos testes depois.
Task B6d: complete (commits b3fdfe0..6caa010, review clean)
minor (deferred): ordem de imports não alfabética em desenhar.tsx e graficos-lib.test.ts; teste de valor inválido sem -Infinity (cosmético).
Task B6e: complete (commits 6caa010..f982ae5, review clean)
minor (deferred): banner do desenho de 2026-12-15 repete "(etapa 4)/(etapa 5)" sem sentido fora do desenho antigo (estilo).
Revisão final (628ca90..f982ae5): Pronto com correções; 0 Critical/Important. Onda única de correções (só documentação): GUIA-TI KB padronizado; GUIA-TI §3 Node ("22.22.2 ou mais novo" contradiz engines); README:11 com o intervalo engines; README "Integridade dos dados" com o aviso literal do rodapé (CLAUDE.md pede os três textos coerentes).
Ruling 6: minors 4 e 5 da revisão final (casas 12,30/12,50 e barras R$/@ com 1 casa nas Tabelas 26/27) NÃO são alterados: dependem de decisão do cliente (CONTEXT §7, Ruling 13 anterior). Vão na lista de perguntas. Custo se errada: nenhum dado muda; cliente decide.
Ruling 7: minors restantes (Esc global, porta w3.org, eslint-disable-line morto em extrair-html, ordem de imports, -Infinity, banner "(etapa 4)/(etapa 5)") ficam adiados; sem impacto na entrega.
