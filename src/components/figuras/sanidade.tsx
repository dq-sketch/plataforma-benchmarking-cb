import type { FiguraDef } from '../../lib/selecao';
import { definirFigura } from './definir';

// Nenhuma figura deste capítulo lê números do produtor (`meKeys` vazio): a mortalidade por estado está em "Índices técnicos".

const FIGURA_91 = definirFigura({
  capitulo: 'sanidade',
  fig: 'Figura 91',
  conclusao: () => (
    <>
      Apesar de 85% terem identificação eletrônica, só <strong>43,4%</strong> fazem rastreabilidade individual. Há chip no animal
      sem o dado virar rastreio.
    </>
  ),
});

const FIGURA_94 = definirFigura({
  capitulo: 'sanidade',
  fig: 'Figura 94',
  conclusao: () => (
    <>
      <strong>Todos</strong> adotam protocolo de entrada. Vermifugação (95,6%), vacina contra clostridioses (88,6%) e respiratória
      (86,8%) formam o pacote básico.
    </>
  ),
});

const FIGURA_95 = definirFigura({
  capitulo: 'sanidade',
  fig: 'Figura 95',
  conclusao: () => (
    <>
      Mais da metade (<strong>53,4%</strong>) gasta <strong>acima de R$ 15</strong> por cabeça no protocolo de entrada; 92% gastam
      mais de R$ 10.
    </>
  ),
});

const FIGURA_97 = definirFigura({
  capitulo: 'sanidade',
  fig: 'Figura 97',
  conclusao: () => (
    <>
      <strong>Doença respiratória</strong> (51,4%) e <strong>casco</strong> (39,6%) concentram a morbidade. Casco é problema de
      piso e drenagem, o que conversa com a infraestrutura mais adiante.
    </>
  ),
});

const FIGURA_100 = definirFigura({
  capitulo: 'sanidade',
  fig: 'Figura 100',
  conclusao: () => (
    <>
      <strong>Respiratórias</strong> lideram também as mortes (43,8%). Em segundo vem a <strong>fratura</strong> (25,7%), uma causa
      de manejo e instalação, portanto evitável.
    </>
  ),
});

const FIGURA_103 = definirFigura({
  capitulo: 'sanidade',
  fig: 'Figura 103',
  conclusao: () => (
    <>
      <strong>82,3%</strong> já treinam a equipe em bem-estar. Dos que não treinam, a maioria (12,9% do total) não pretende
      começar.
    </>
  ),
});

/** Capítulo "Sanidade e bem-estar" do HTML do cliente (figuras 91, 94, 95, 97, 100 e 103), na ordem em que aparecem lá. */
export const FIGURAS_SANIDADE: FiguraDef[] = [FIGURA_91, FIGURA_94, FIGURA_95, FIGURA_97, FIGURA_100, FIGURA_103];
