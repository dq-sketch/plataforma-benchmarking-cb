export type Direcao = 'maior' | 'menor' | 'neutro';
export type Grupo = 'machos' | 'femeas' | 'custos';
export type Categoria = 'machos' | 'femeas';

export type IndicadorId =
  | 'peso_entrada'
  | 'peso_saida'
  | 'dias_cocho'
  | 'cms'
  | 'gmd'
  | 'gmc'
  | 'rc'
  | 'ca'
  | 'eb'
  | 'custo_nutricional'
  | 'custo_operacional'
  | 'diaria'
  | 'custo_arroba';

export interface Indicador {
  id: IndicadorId;
  nome: string;
  unidade: string;
  casas: number;
  direcao: Direcao;
  grupo: 'zootecnico' | 'custo';
  ajuda: string;
  nota: string | null;
}

export interface Estatistica {
  min: number | null;
  media: number | null;
  mediana: number | null;
  max: number | null;
  q1: number | null;
  q3: number | null;
  n: number | null;
}

export interface ValorEstado {
  valor: number | null;
  amostraReduzida: boolean;
}

export interface BaseReferencia {
  edicao: string;
  amostra: {
    machos: Partial<Record<IndicadorId, Estatistica>>;
    femeas: Partial<Record<IndicadorId, Estatistica>>;
    unica: Partial<Record<IndicadorId, Estatistica>>;
  };
  estados: Record<Grupo, Record<string, Partial<Record<IndicadorId, ValorEstado>>>>;
  mediaGeralEstados: Record<Grupo, Partial<Record<IndicadorId, number>>>;
  depreciacao: { inclui: number; naoInclui: number };
}
