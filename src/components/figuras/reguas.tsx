import { useId, type ReactNode } from 'react';
import { base2026, estatisticaDaAmostra } from '../../data/base';
import { indicadorPorId } from '../../data/indicadores';
import type { FiguraBruta } from '../../data/relatorio/tipos';
import type { Estatistica, Grupo, Indicador, IndicadorId } from '../../data/tipos';
import { textoDoRotulo } from '../../lib/graficos';
import { procedenciaDoVoce } from '../../lib/origem';
import type { ContextoFigura } from '../../lib/selecao';
import { FraseVoce } from '../FraseVoce';
import { Regua } from '../graficos/Regua';

/** O que a frase de posição precisa saber do indicador (unidade, casas da tolerância e sentido). */
export type Referencia = Pick<Indicador, 'unidade' | 'casas' | 'direcao'>;

/** Uma régua de uma figura: números da amostra, como o produtor a compara e, se houver, algo a mostrar logo abaixo. */
export interface ItemDaRegua {
  id: string;
  nome: string;
  estatistica: Estatistica;
  /** Unidade, casas (rótulos da régua, frase e tolerância: as do relatório) e sentido do indicador. */
  referencia: Referencia;
  /** Chave do campo do produtor ("machos.gmd", "custos.diaria"). */
  campo: string;
  /** Nota de interpretação do indicador (`Indicador.nota`: dias de cocho, eficiência biológica, diária), sob a frase de posição. */
  nota?: string | null;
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

/**
 * Réguas de uma tabela do HTML (`ranges` do `figuras.json`) para um grupo. Os números da amostra vêm de `base2026`
 * (nunca do HTML). O nome é o do HTML; unidade e casas são as do indicador (as mesmas do relatório e da frase de posição).
 */
export function itensDaTabela(figura: FiguraBruta, grupo: Grupo, chaves: readonly string[]): ItemDaRegua[] {
  const linhas = figura.chamadas.flatMap((c) => (c.motor === 'ranges' ? (c.args[0] as LinhaBruta[]) : []));
  return chaves.map((k) => {
    const r = linhas.find((x) => x.k === k);
    if (!r) throw new Error(`Régua "${k}" não existe em ${figura.capitulo}:${figura.fig}`);
    const id = Object.hasOwn(ID_DA_CHAVE, k) ? ID_DA_CHAVE[k] : undefined;
    if (!id) throw new Error(`Régua "${k}" não tem indicador na base`);
    const estatistica = estatisticaDaAmostra(base2026, grupo, id);
    if (!estatistica) throw new Error(`Sem amostra de ${id} para ${grupo}`);
    const referencia = indicadorPorId(id);
    return { id, nome: textoDoRotulo(r.l, ' '), estatistica, referencia, campo: `${grupo}.${id}`, nota: referencia.nota };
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
      <h5 id={idTitulo} className="mb-1 font-titulo text-xl leading-tight font-extrabold tracking-wide">
        {titulo}
      </h5>
      <div className="divide-y divide-trilha">
        {itens.map((item) => (
          <div key={item.id} data-indicador={item.id} className="py-1">
            <Regua
              nome={item.nome}
              unidade={item.referencia.unidade}
              casas={item.referencia.casas}
              estatistica={item.estatistica}
              voce={ctx.valor(item.campo)}
              {...procedenciaDoVoce(ctx, item.campo)}
            />
            <FraseVoce
              indicador={item.referencia}
              valor={ctx.valor(item.campo)}
              estatistica={item.estatistica}
              {...procedenciaDoVoce(ctx, item.campo)}
            />
            {item.nota && (
              <p className="mt-1 text-sm" data-nota-indicador={item.id}>
                {item.nota}
              </p>
            )}
            {item.extra?.(ctx)}
          </div>
        ))}
      </div>
      {rodape && <p className="mt-2 text-sm">{rodape}</p>}
    </section>
  );
}
