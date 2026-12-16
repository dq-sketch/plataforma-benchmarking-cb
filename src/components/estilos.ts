// Classes compartilhadas pelas telas (só nomes do tema; nenhum valor visual aqui).

const BOTAO_BASE =
  'inline-flex min-h-12 min-w-12 cursor-pointer items-center justify-center rounded-chip px-6 text-base font-bold disabled:cursor-not-allowed';

/** Botão principal dentro de uma área clara. */
export const BOTAO_PRINCIPAL = `${BOTAO_BASE} bg-verde text-texto disabled:bg-transparent disabled:border-2 disabled:border-dashed disabled:border-fundo-2 disabled:text-fundo-2`;

/** Botão secundário dentro de uma área clara. */
export const BOTAO_SECUNDARIO = `${BOTAO_BASE} border-2 border-fundo-2 text-texto-escuro hover:bg-fundo-2 hover:text-texto`;

/** Campo de texto ou lista dentro de uma área clara. A cor da borda vem de quem usa (normal ou erro). */
export const CAMPO_CLARO =
  'block min-h-12 w-full rounded-chip border-2 bg-grafico px-3 text-base text-texto-escuro';

export const BORDA_CAMPO = 'border-fundo-2';
export const BORDA_ERRO = 'border-erro';
