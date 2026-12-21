// Formas aceitas (depois de aparar espaços), com "-" opcional na frente:
//   380          inteiro
//   1,6  1.6     um só separador = decimal
//   1.234,5      ponto de milhar + vírgula decimal
//   1,234.5      vírgula de milhar + ponto decimal
// Tudo o mais (1,6,2  1.234.567  1e3  letras  R$) é ilegível.
const INTEIRO = /^-?\d+$/;
const UM_SEPARADOR = /^-?\d+[.,]\d+$/;
const MILHAR_PONTO = /^-?\d{1,3}(?:\.\d{3})+,\d+$/;
const MILHAR_VIRGULA = /^-?\d{1,3}(?:,\d{3})+\.\d+$/;

export function lerNumero(texto: string): number | null {
  const t = texto.trim();
  let normal: string;
  if (INTEIRO.test(t)) normal = t;
  else if (UM_SEPARADOR.test(t)) normal = t.replace(',', '.');
  else if (MILHAR_PONTO.test(t)) normal = t.replace(/\./g, '').replace(',', '.');
  else if (MILHAR_VIRGULA.test(t)) normal = t.replace(/,/g, '');
  else return null;
  const n = Number(normal);
  return Number.isFinite(n) ? n : null;
}

/**
 * Casas decimais escritas no texto, pelas mesmas formas que `lerNumero` aceita: "380" = 0, "1,16" = 2, "1.250" = 3 (um só
 * separador é decimal, como em `lerNumero`), "1.234,5" = 1. Zero final conta ("1,50" = 2): foi assim que o produtor
 * escreveu. Texto ilegível = 0.
 */
export function casasDecimais(texto: string): number {
  const t = texto.trim();
  if (INTEIRO.test(t)) return 0;
  const m = /^-?\d+[.,](\d+)$/.exec(t) ?? /^-?\d{1,3}(?:\.\d{3})+,(\d+)$/.exec(t) ?? /^-?\d{1,3}(?:,\d{3})+\.(\d+)$/.exec(t);
  return m ? m[1].length : 0;
}

const FORMATO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 6, useGrouping: false });

/** Eco do campo: vírgula decimal, sem separador de milhar (ex.: 1234,5). Os resultados usam `formatarNumero` de formato.ts. */
export function formatarEco(n: number): string {
  return FORMATO.format(n);
}
