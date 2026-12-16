import figurasJson from './figuras.json';
import { corrigirDados } from './correcoes-texto';
import type { DadosBrutos } from './tipos';

/**
 * Dados do HTML do cliente (`npm run extrair-html`) com a lista de correções de texto já aplicada
 * (`correcoes-texto.ts`). Não conferidos contra o relatório: só o tópico 3.6 foi. O `figuras.json` em si fica
 * idêntico à extração; só a cópia usada pelo aplicativo é corrigida.
 */
export const DADOS: DadosBrutos = corrigirDados(figurasJson as unknown as DadosBrutos);
