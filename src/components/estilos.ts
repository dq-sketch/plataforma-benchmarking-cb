// Classes compartilhadas pelas telas (só nomes do tema; nenhum valor visual aqui).

const BOTAO_BASE =
  'inline-flex min-h-12 min-w-12 cursor-pointer items-center justify-center rounded-chip px-6 text-base font-bold disabled:cursor-not-allowed';

const COR_PRINCIPAL = 'bg-verde text-texto disabled:bg-transparent disabled:border-2 disabled:border-dashed disabled:border-fundo-2 disabled:text-fundo-2';
const COR_SECUNDARIO = 'border-2 border-fundo-2 text-texto-escuro hover:bg-fundo-2 hover:text-texto';

/** Botão principal dentro de uma área clara. */
export const BOTAO_PRINCIPAL = `${BOTAO_BASE} ${COR_PRINCIPAL}`;

/** Botão secundário dentro de uma área clara. */
export const BOTAO_SECUNDARIO = `${BOTAO_BASE} ${COR_SECUNDARIO}`;

// Botões compactos do rodapé do aviso de divergências: mesma altura mínima de toque, letra e margens menores, dois por linha em
// telas estreitas (o rodapé fica sempre à vista e não pode ocupar a janela inteira).
const BOTAO_COMPACTO =
  'inline-flex min-h-12 min-w-12 flex-1 basis-32 cursor-pointer items-center justify-center rounded-chip px-2 text-center text-sm font-bold disabled:cursor-not-allowed';
export const ACAO_PRINCIPAL = `${BOTAO_COMPACTO} ${COR_PRINCIPAL}`;
export const ACAO_SECUNDARIA = `${BOTAO_COMPACTO} ${COR_SECUNDARIO}`;

/** Campo de texto ou lista dentro de uma área clara. A cor da borda vem de quem usa (normal ou erro). */
export const CAMPO_CLARO =
  'block min-h-12 w-full rounded-chip border-2 bg-grafico px-3 text-base text-texto-escuro';

export const BORDA_CAMPO = 'border-fundo-2';
export const BORDA_ERRO = 'border-erro';
