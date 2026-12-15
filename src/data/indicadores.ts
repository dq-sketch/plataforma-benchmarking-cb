import type { Indicador, IndicadorId } from './tipos';

const CRITERIO = 'Use o mesmo critério que você usa na gestão da operação.';

export const INDICADORES: Indicador[] = [
  {
    id: 'peso_entrada',
    nome: 'Peso de entrada',
    unidade: 'kg',
    casas: 1,
    direcao: 'neutro',
    grupo: 'zootecnico',
    ajuda: 'Peso vivo médio dos animais na entrada no confinamento.',
    nota: null,
  },
  {
    id: 'peso_saida',
    nome: 'Peso de saída',
    unidade: 'kg',
    casas: 1,
    direcao: 'neutro',
    grupo: 'zootecnico',
    ajuda: 'Peso vivo médio dos animais na saída do confinamento.',
    nota: null,
  },
  {
    id: 'dias_cocho',
    nome: 'Dias de cocho',
    unidade: 'dias',
    casas: 1,
    direcao: 'neutro',
    grupo: 'zootecnico',
    ajuda: 'Tempo médio que os animais permaneceram no confinamento.',
    nota: 'Não é classificado como melhor ou pior.',
  },
  {
    id: 'cms',
    nome: 'Consumo de matéria seca',
    unidade: 'kg MS/cab./dia',
    casas: 1,
    direcao: 'neutro',
    grupo: 'zootecnico',
    ajuda: 'Quilos de matéria seca consumidos por animal por dia.',
    nota: null,
  },
  {
    id: 'gmd',
    nome: 'Ganho médio diário (GMD)',
    unidade: 'kg/cab./dia',
    casas: 1,
    direcao: 'maior',
    grupo: 'zootecnico',
    ajuda: 'Quilos de peso vivo ganhos por animal por dia.',
    nota: null,
  },
  {
    id: 'gmc',
    nome: 'Ganho de carcaça médio (GMC)',
    unidade: 'kg/cab./dia',
    casas: 1,
    direcao: 'maior',
    grupo: 'zootecnico',
    ajuda: `Quilos de carcaça ganhos por animal por dia. ${CRITERIO}`,
    nota: null,
  },
  {
    id: 'rc',
    nome: 'Rendimento de carcaça',
    unidade: '%',
    casas: 1,
    direcao: 'maior',
    grupo: 'zootecnico',
    ajuda: 'Porcentagem do peso vivo que se transforma em carcaça.',
    nota: null,
  },
  {
    id: 'ca',
    nome: 'Conversão alimentar',
    unidade: 'kg MS/kg PV',
    casas: 1,
    direcao: 'menor',
    grupo: 'zootecnico',
    ajuda: 'Quilos de matéria seca consumidos para cada quilo de peso vivo ganho. Menor é melhor.',
    nota: null,
  },
  {
    id: 'eb',
    nome: 'Eficiência biológica',
    unidade: 'kg MS/@',
    casas: 1,
    direcao: 'menor',
    grupo: 'zootecnico',
    ajuda: `Quilos de matéria seca consumidos para produzir uma arroba de carcaça. Menor é melhor. ${CRITERIO}`,
    nota: 'Depende do peso, dos dias de cocho, da categoria e da genética; compare com a sua realidade.',
  },
  {
    id: 'custo_nutricional',
    nome: 'Custo nutricional',
    unidade: 'R$/cab./dia',
    casas: 2,
    direcao: 'menor',
    grupo: 'custo',
    ajuda: 'Custo diário da alimentação (dieta) por animal.',
    nota: null,
  },
  {
    id: 'custo_operacional',
    nome: 'Custo operacional',
    unidade: 'R$/cab./dia',
    casas: 2,
    direcao: 'menor',
    grupo: 'custo',
    ajuda: 'Custo diário da operação por animal, além da alimentação.',
    nota: null,
  },
  {
    id: 'diaria',
    nome: 'Diária',
    unidade: 'R$/cab./dia',
    casas: 2,
    direcao: 'menor',
    grupo: 'custo',
    ajuda: 'Custo total por animal por dia de confinamento, como declarado pela propriedade.',
    nota: 'Interprete junto com o desempenho: menor diária nem sempre é melhor.',
  },
  {
    id: 'custo_arroba',
    nome: 'Custo por @ produzida',
    unidade: 'R$/@',
    casas: 2,
    direcao: 'menor',
    grupo: 'custo',
    ajuda: 'Custo para produzir cada arroba, considerando os custos nutricional e operacional.',
    nota: null,
  },
];

export function indicadorPorId(id: IndicadorId): Indicador {
  const indicador = INDICADORES.find((i) => i.id === id);
  if (!indicador) throw new Error(`Indicador desconhecido: ${id}`);
  return indicador;
}

export const INDICADORES_ZOOTECNICOS: Indicador[] = INDICADORES.filter(
  (i) => i.grupo === 'zootecnico',
);

export const INDICADORES_CUSTOS: Indicador[] = INDICADORES.filter((i) => i.grupo === 'custo');

export const UFS: { sigla: string; nome: string }[] = [
  { sigla: 'AC', nome: 'Acre' },
  { sigla: 'BA', nome: 'Bahia' },
  { sigla: 'ES', nome: 'Espírito Santo' },
  { sigla: 'GO', nome: 'Goiás' },
  { sigla: 'MA', nome: 'Maranhão' },
  { sigla: 'MG', nome: 'Minas Gerais' },
  { sigla: 'MS', nome: 'Mato Grosso do Sul' },
  { sigla: 'MT', nome: 'Mato Grosso' },
  { sigla: 'PA', nome: 'Pará' },
  { sigla: 'PI', nome: 'Piauí' },
  { sigla: 'PR', nome: 'Paraná' },
  { sigla: 'RJ', nome: 'Rio de Janeiro' },
  { sigla: 'RO', nome: 'Rondônia' },
  { sigla: 'RS', nome: 'Rio Grande do Sul' },
  { sigla: 'SC', nome: 'Santa Catarina' },
  { sigla: 'SP', nome: 'São Paulo' },
  { sigla: 'TO', nome: 'Tocantins' },
];
