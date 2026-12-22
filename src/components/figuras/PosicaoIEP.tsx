import { useId } from 'react';
import { base2026, estatisticaDaAmostra } from '../../data/base';
import { GRUPOS_IEP } from '../../data/iep';
import { indicadorPorId } from '../../data/indicadores';
import type { Grupo } from '../../data/tipos';
import { marcasDoIndicador, posicionarNosGruposIep, type IndicadorIep } from '../../lib/posicaoIep';
import { procedenciaDoVoce, type Origem } from '../../lib/origem';
import type { MarcaExtra } from '../../lib/regua';
import type { ContextoFigura } from '../../lib/selecao';
import { FraseVoce } from '../FraseVoce';
import { Regua } from '../graficos/Regua';

/** Aviso que acompanha a posição do produtor: o relatório não publica os cortes dos grupos, então não se diz em qual grupo ele está. */
export const NOTA_IEP_DO_PRODUTOR =
  'O relatório não publica os valores de corte dos grupos do IEP; por isso não dizemos em qual grupo o seu confinamento está.';

/** De onde veio o número do "Você" neste bloco, em texto (nunca só cor). */
function textoDeOrigem(origem: Origem, aproximado: boolean): string {
  const aprox = aproximado ? ' (aproximado)' : '';
  if (origem === 'aceito') return `Valor calculado pela plataforma${aprox} e aceito por você no lugar do que você digitou.`;
  if (origem === 'calculado') return `Valor calculado pela plataforma${aprox} com os seus outros números.`;
  return 'Valor digitado por você.';
}

/** Os três indicadores do IEP: o IEP usa só os machos (GMC e EB); o custo por @ tem uma base única para todos os animais. */
const INDICADORES: readonly { id: IndicadorIep; grupo: Grupo }[] = [
  { id: 'gmc', grupo: 'machos' },
  { id: 'eb', grupo: 'machos' },
  { id: 'custo_arroba', grupo: 'custos' },
];

/**
 * Bloco "Onde o seu valor fica em relação ao IEP" (Tabela 24): para GMC, eficiência biológica e custo por @ produzida,
 * a régua da amostra (mín–máx, mediana, média) com as médias dos três grupos do IEP e, se o produtor tem um número válido,
 * o "Você", a diferença percentual contra a média e a frase de ordem entre as médias dos grupos. Só usa o que o relatório
 * publica: nunca diz em qual grupo o produtor está e não calcula percentil. Fêmeas não entram (o IEP é dos machos).
 */
export function PosicaoIEP({ ctx }: { ctx: ContextoFigura }) {
  const idTitulo = useId();
  const itens = INDICADORES.map(({ id, grupo }) => {
    const indicador = indicadorPorId(id);
    const campo = `${grupo}.${id}`;
    return { id, indicador, campo, estatistica: estatisticaDaAmostra(base2026, grupo, id), valor: ctx.valor(campo), ...procedenciaDoVoce(ctx, campo) };
  });
  const algumValor = itens.some((i) => i.valor !== null);
  return (
    <section aria-labelledby={idTitulo} className="area-clara mt-4" data-posicao-iep="">
      <h5 id={idTitulo} className="font-titulo text-xl leading-tight font-extrabold tracking-wide">
        Onde o seu valor fica em relação ao IEP
      </h5>
      <p className="mt-1 text-base">
        O IEP considera só os machos: aqui entram o GMC e a eficiência biológica dos machos e o custo por @ produzida (um só para todos
        os animais). Os números das fêmeas não entram. Na régua, os quadrados “baixa”, “média” e “alta” são as médias dos grupos de eficiência da tabela acima; o círculo é a média da amostra.
      </p>
      {!algumValor && (
        <p className="mt-1 text-base">Digite seus números em “Comece por você” para ver onde eles ficam em relação às médias dos grupos.</p>
      )}
      <div className="divide-y divide-trilha">
        {itens.map(({ id, indicador, estatistica, valor, origem, aproximado, casasVoce }) => {
          if (!estatistica) return null;
          const posicao = valor !== null ? posicionarNosGruposIep(valor, id) : null;
          const marcas: MarcaExtra[] = marcasDoIndicador(id).map((m) => ({
            chave: `grupo-${m.id}`,
            rotulo: m.curto,
            descricao: `Média do grupo de ${GRUPOS_IEP.find((g) => g.id === m.id)?.nome ?? m.id}`,
            valor: m.valor,
          }));
          return (
            <div key={id} data-indicador-iep={id} className="py-1">
              <Regua
                nome={`${indicador.nome}, ${indicador.unidade}`}
                unidade={indicador.unidade}
                casas={indicador.casas}
                estatistica={estatistica}
                voce={valor}
                origem={origem}
                aproximado={aproximado}
                casasVoce={casasVoce}
                marcasExtras={marcas}
                comoTitulo
              />
              <FraseVoce indicador={indicador} valor={valor} estatistica={estatistica} origem={origem} aproximado={aproximado} casasVoce={casasVoce} />
              {posicao && (
                <>
                  <p className="mt-1 text-sm">{textoDeOrigem(origem, aproximado)}</p>
                  <p className="mt-1 text-base font-bold" data-ordem-iep="">
                    {posicao.ordem}
                  </p>
                </>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-3 rounded-chip border-2 border-dashed border-trilha p-3 text-base" data-nota-iep="">
        {NOTA_IEP_DO_PRODUTOR}
      </p>
    </section>
  );
}
