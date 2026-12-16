/**
 * Formato bruto dos dados do HTML do cliente (`docs/fonte/confina-brasil-2026-em-graficos.html`),
 * gerado por `npm run extrair-html` em `figuras.json`. Estes capítulos NÃO foram conferidos contra o
 * relatório (só o tópico 3.6 foi); aqui eles são idênticos ao HTML do cliente.
 */

/** Motor de gráfico do HTML que desenhou a figura; `custom` = HTML montado à mão (sem motor). */
export type Motor = 'bars' | 'groups' | 'stack' | 'line' | 'donut' | 'ranges' | 'spans' | 'custom';

export interface ChamadaMotor {
  motor: Motor;
  /**
   * Argumentos exatos da chamada, em JSON. Para `custom`, `args[0]` é o trecho de HTML escrito à mão
   * (um cabeçalho entre dois gráficos, botões de seleção, o gráfico inteiro de um cartão sem motor).
   * Funções viram o seu resultado: `below` das séries de `line` vira a lista de booleanos por ponto.
   */
  args: unknown[];
}

export interface FiguraBruta {
  /** Id do capítulo no HTML: indices, iep, custos, manejo, reposicao, venda, gestao, nutricao, sanidade, infra, pessoas. */
  capitulo: string;
  /** Rótulo da figura/tabela no HTML, por exemplo "Figura 34" ou "Tabela por estado". */
  fig: string;
  titulo: string;
  nota: string | null;
  /** Chamadas ao motor, na ordem, com o estado do HTML vazio (nenhum estado, nenhum número do produtor). */
  chamadas: ChamadaMotor[];
  /**
   * Chaves de `FIELDS` do HTML (`cap`, `giros`, `raio`, `eb`, ...) que o cartão lê dos números do produtor,
   * na ordem dos campos do HTML. Lista vazia = o cartão não depende dos números do produtor.
   * Sempre preenchida pelo script de extração.
   */
  meKeys?: string[];
}

export interface CapituloBruto {
  id: string;
  titulo: string;
  abertura: string;
}

export interface DadosBrutos {
  capitulos: CapituloBruto[];
  figuras: FiguraBruta[];
  /** Tabelas `D.*` do HTML: giros, raio, vias, frig, recria, auto, custo, vol, adit, sil, mort, lot, st, geral. */
  D: Record<string, unknown>;
}
