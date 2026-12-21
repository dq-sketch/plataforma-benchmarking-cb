const MAX_CASAS_EXIBIDAS = 6;

// Criar um `Intl.NumberFormat` custa caro e a página formata milhares de números: um formatador por quantidade de casas.
const FORMATADORES = new Map<number, Intl.NumberFormat>();

function formatadorDe(casas: number): Intl.NumberFormat {
  let f = FORMATADORES.get(casas);
  if (!f) {
    f = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
    FORMATADORES.set(casas, f);
  }
  return f;
}

/**
 * Número em português para exibição de resultados: vírgula decimal, casas fixas e ponto de milhar
 * (1234.5, 1 → "1.234,5"). Valor não finito vira "—" e "-0" nunca aparece.
 */
export function formatarNumero(valor: number, casas: number): string {
  if (!Number.isFinite(valor)) return '—';
  const texto = formatadorDe(casas).format(valor);
  // Valores que arredondam para zero (-0, -0,001) saem como "-0,0": tira o sinal.
  return /^-0(?:,0+)?$/.test(texto) ? texto.slice(1) : texto;
}

function casasDoValor(valor: number): number {
  const texto = String(valor);
  // Notação científica (ex.: 1e-7) só ocorre com muitas casas; limita no máximo exibido.
  if (texto.includes('e')) return MAX_CASAS_EXIBIDAS;
  const ponto = texto.indexOf('.');
  return ponto < 0 ? 0 : texto.length - ponto - 1;
}

/**
 * Casas para mostrar o valor que o produtor digitou: as do indicador, ou mais se ele digitou mais
 * (até 6), para nunca arredondar o que foi digitado.
 */
export function casasParaExibir(valor: number, casasDoIndicador: number): number {
  return Math.min(MAX_CASAS_EXIBIDAS, Math.max(casasDoIndicador, casasDoValor(valor)));
}

/** Número já formatado seguido da unidade: "%" cola no número ("57,0%"), as demais vêm depois de um espaço. */
export function comUnidade(numero: string, unidade: string): string {
  const u = unidade.trim();
  if (u === '') return numero;
  return u === '%' ? `${numero}%` : `${numero} ${u}`;
}
