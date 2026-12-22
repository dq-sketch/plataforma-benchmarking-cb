/**
 * Os ÚNICOS endereços externos da página (decisão do cliente). Só entram como `href` de link (`<a target="_blank" rel="noopener noreferrer">`);
 * nenhuma chamada de rede. `scripts/verificar-dist.mjs` e `tests/privacidade.test.ts` liberam estes três e mais nada.
 */
export const LINK_SCOT = 'https://www.scotconsultoria.com.br/';
export const LINK_CONFINA = 'https://confinabrasil.com/';
export const LINK_BENCHMARKING_COMPLETO = 'https://materiais.confinabrasil.com/baixar-benchmarking-cb-2026';

/** Os três, na ordem acima (os guardas conferem contra esta lista). */
export const LINKS_EXTERNOS = [LINK_SCOT, LINK_CONFINA, LINK_BENCHMARKING_COMPLETO] as const;
