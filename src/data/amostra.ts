// Tabela 1 do relatório (p. 16): propriedades pesquisadas por estado, in loco e remotamente.
// Copiado de docs/fonte/amostra-tabela-1.md; "-" no relatório = 0. Nada aqui é estimado.
export interface LinhaAmostra {
  uf: string;
  inLoco: number;
  remoto: number;
  total: number;
}

const porEstado: readonly LinhaAmostra[] = [
  { uf: 'AC', inLoco: 3, remoto: 0, total: 3 },
  { uf: 'BA', inLoco: 13, remoto: 2, total: 15 },
  { uf: 'ES', inLoco: 4, remoto: 1, total: 5 },
  { uf: 'GO', inLoco: 8, remoto: 4, total: 12 },
  { uf: 'MA', inLoco: 5, remoto: 1, total: 6 },
  { uf: 'MG', inLoco: 9, remoto: 4, total: 13 },
  { uf: 'MS', inLoco: 8, remoto: 1, total: 9 },
  { uf: 'MT', inLoco: 17, remoto: 1, total: 18 },
  { uf: 'PA', inLoco: 10, remoto: 7, total: 17 },
  { uf: 'PI', inLoco: 3, remoto: 0, total: 3 },
  { uf: 'PR', inLoco: 10, remoto: 0, total: 10 },
  { uf: 'RJ', inLoco: 0, remoto: 2, total: 2 },
  { uf: 'RO', inLoco: 13, remoto: 0, total: 13 },
  { uf: 'RS', inLoco: 0, remoto: 5, total: 5 },
  { uf: 'SC', inLoco: 0, remoto: 2, total: 2 },
  { uf: 'SP', inLoco: 20, remoto: 0, total: 20 },
  { uf: 'TO', inLoco: 5, remoto: 2, total: 7 },
];

export const AMOSTRA_2026 = {
  propriedades: 160,
  estados: 17,
  inLoco: 128,
  remoto: 32,
  porEstado,
} as const;
