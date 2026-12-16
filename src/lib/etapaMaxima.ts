import { contagem, type Etapa, type EstadoFormulario } from '../state/formulario';

/**
 * Última etapa que o produtor pode abrir:
 * 1 sem categoria marcada; 2 com categoria e nenhum indicador válido; 5 com ao menos um.
 * `contagem` só olha as categorias marcadas, então valores de uma categoria desmarcada não contam.
 */
export function etapaMaximaDe(estado: EstadoFormulario): Etapa {
  if (!estado.categorias.machos && !estado.categorias.femeas) return 1;
  return contagem(estado).preenchidos >= 1 ? 5 : 2;
}
