import { useId, type ReactNode } from 'react';
import { base2026, estatisticaDaAmostra } from '../../data/base';
import { indicadorPorId } from '../../data/indicadores';
import type { FiguraBruta } from '../../data/relatorio/tipos';
import type { Estatistica, Grupo, Indicador, IndicadorId } from '../../data/tipos';
import { textoDoRotulo } from '../../lib/graficos';
import type { ContextoFigura } from '../../lib/selecao';
import { FraseVoce } from '../FraseVoce';
import { Regua } from '../graficos/Regua';

/** O que a frase de posição precisa saber do indicador (unidade, casas da tolerância e sentido). */
export type Referencia = Pick<Indicador, 'unidade' | 'casas' | 'direcao'>;

/** Uma régua de uma figura: números da amostra, como o produtor a compara e, se houver, algo a mostrar logo abaixo. */
export interface ItemDaRegua {
  id: string;
  nome: string;
  unidade: string;
  /** Casas dos rótulos da régua: as do HTML do cliente (GMD e GMC com 2). A tolerância da frase usa as do indicador. */
  casas: number;
  estatistica: Estatistica;
  referencia: Referencia;
  /** Chave do campo do produtor ("machos.gmd", "custos.diaria", "extras.idade_entrada"). */
  campo: string;
  /** Texto a mais sob a frase de posição (por exemplo, a nota da depreciação no custo operacional). */
  extra?: (ctx: ContextoFigura) => ReactNode;
}

interface LinhaBruta {
  l: string;
  min: number;
  mean: number;
  med: number;
  max: number;
  u: string;
  d: number;
  k: string;
}

// Chave de `ranges` do HTML do cliente (`k`) → indicador da base oficial (tópico 3.6, conferida contra o relatório).
const ID_DA_CHAVE: Readonly<Record<string, IndicadorId>> = {
  pe: 'peso_entrada',
  ps: 'peso_saida',
  dias: 'dias_cocho',
  cms: 'cms',
  gmd: 'gmd',
  gmc: 'gmc',
  ca: 'ca',
  eb: 'eb',
  rc: 'rc',
  nutr: 'custo_nutricional',
  oper: 'custo_operacional',
  diaria: 'diaria',
  arroba: 'custo_arroba',
};

// Idade de machos: sem contrapartida em `base2026`; os números vêm do `figuras.json` (iguais à Tabela 18 do relatório,
// conferido em tests/capitulo-indices.test.tsx). Não há idade de fêmeas nesta página.
const IDADE: Readonly<Record<string, { id: string; campo: string }>> = {
  ie: { id: 'idade_entrada', campo: 'extras.idade_entrada' },
  is: { id: 'idade_saida', campo: 'extras.idade_saida' },
};
const REFERENCIA_DE_IDADE: Referencia = { unidade: 'meses', casas: 1, direcao: 'neutro' };

/**
 * Réguas de uma tabela do HTML (`ranges` do `figuras.json`) para um grupo. Os números da amostra vêm de `base2026`
 * (nunca do HTML), exceto idade, que só existe no HTML e no relatório. Nome, unidade e casas de exibição são os do HTML.
 */
export function itensDaTabela(figura: FiguraBruta, grupo: Grupo, chaves: readonly string[]): ItemDaRegua[] {
  const linhas = figura.chamadas.flatMap((c) => (c.motor === 'ranges' ? (c.args[0] as LinhaBruta[]) : []));
  return chaves.map((k) => {
    const r = linhas.find((x) => x.k === k);
    if (!r) throw new Error(`Régua "${k}" não existe em ${figura.capitulo}:${figura.fig}`);
    const nome = textoDoRotulo(r.l, ' ');
    const id = Object.hasOwn(ID_DA_CHAVE, k) ? ID_DA_CHAVE[k] : undefined;
    if (id) {
      const estatistica = estatisticaDaAmostra(base2026, grupo, id);
      if (!estatistica) throw new Error(`Sem amostra de ${id} para ${grupo}`);
      // A unidade é a do indicador (a mesma que a frase de posição usa); o HTML abrevia "kg MS/cab./dia" como "kg/cab./dia".
      const referencia = indicadorPorId(id);
      return { id, nome, unidade: referencia.unidade, casas: r.d, estatistica, referencia, campo: `${grupo}.${id}` };
    }
    const idade = Object.hasOwn(IDADE, k) ? IDADE[k] : undefined;
    if (!idade || grupo !== 'machos') throw new Error(`Régua "${k}" sem fonte para ${grupo}`);
    return {
      id: idade.id,
      nome,
      unidade: r.u,
      casas: r.d,
      estatistica: { min: r.min, media: r.mean, mediana: r.med, max: r.max, q1: null, q3: null, n: null },
      referencia: REFERENCIA_DE_IDADE,
      campo: idade.campo,
    };
  });
}

interface BlocoProps {
  titulo: string;
  itens: readonly ItemDaRegua[];
  ctx: ContextoFigura;
  /** Linha de fonte ou aviso no fim do bloco. */
  rodape?: ReactNode;
}

/**
 * Um bloco de réguas (Machos, Fêmeas ou Custos): título, e para cada indicador a régua com a frase de posição do
 * produtor logo abaixo (só quando ele digitou um número válido). Machos e fêmeas ficam sempre em blocos separados.
 */
export function BlocoReguas({ titulo, itens, ctx, rodape }: BlocoProps) {
  const idTitulo = useId();
  return (
    <section aria-labelledby={idTitulo} className="area-clara">
      <h4 id={idTitulo} className="mb-1 font-titulo text-xl leading-tight font-normal tracking-wide">
        {titulo}
      </h4>
      <div className="divide-y divide-trilha">
        {itens.map((item) => (
          <div key={item.id} data-indicador={item.id} className="py-1">
            <Regua nome={item.nome} unidade={item.unidade} casas={item.casas} estatistica={item.estatistica} voce={ctx.valor(item.campo)} />
            <FraseVoce indicador={item.referencia} valor={ctx.valor(item.campo)} estatistica={item.estatistica} />
            {item.extra?.(ctx)}
          </div>
        ))}
      </div>
      {rodape && <p className="mt-2 text-sm">{rodape}</p>}
    </section>
  );
}
