import { useId, useState } from 'react';
import { campoPorChave } from '../data/campos';
import { LIMIAR_RELEVANCIA } from '../lib/consistencia';
import { ARROBA_KG, DESCRICAO_REGRA, ID_DO_CAMPO, REGRAS } from '../lib/derivados';
import Recolhivel from './Recolhivel';

const LIMIAR_EM_PERCENTUAL = Math.round(LIMIAR_RELEVANCIA * 100);

/** O que a plataforma não calcula e por quê (o relatório não publica o que seria preciso). */
const NAO_CALCULADOS: readonly { o_que: string; porque: string }[] = [
  {
    o_que: 'Ganho de carcaça (GMC) a partir dos pesos',
    porque: 'o rendimento de carcaça usado para passar do peso vivo à carcaça é critério de cada gestão, e o relatório não o publica.',
  },
  {
    o_que: 'Rendimento de carcaça',
    porque: 'não há peso de carcaça entre os números que você digita, então não há com o que calcular.',
  },
  {
    o_que: 'Custos (nutricional, operacional e diária)',
    porque: 'o que cada fazenda inclui em cada custo é diferente, e o relatório não publica a lista de itens.',
  },
  {
    o_que: 'Custo por @ produzida',
    porque: 'o relatório não publica a fórmula nem os dados necessários para chegar a ele.',
  },
];

/**
 * "Como a plataforma calcula": bloco que abre e fecha (fechado por padrão) dentro do painel da caixa de cálculo. Em
 * português simples: as fórmulas (arroba de 15 kg), o que não é calculado e por quê, o que é "aproximado", a regra de
 * precisão e as tolerâncias da conferência. Só desenha o conteúdo aberto.
 */
export default function MetodologiaCalculos() {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  return (
    <div className="mt-3">
      <Recolhivel aberto={aberto} aoAlternar={() => setAberto((a) => !a)} idRegiao={id} bordaSinal="border-fundo-2">
        <span className="text-base font-bold">Como a plataforma calcula</span>
      </Recolhivel>
      <div id={id} hidden={!aberto}>
        {aberto && (
          <div data-metodologia-calculos="" className="mt-2 max-w-3xl rounded-chip border-2 border-trilha p-4 text-base wrap-anywhere">
            <p className="font-bold">O que a plataforma calcula</p>
            <p className="mt-1">
              Só com a caixa marcada, só em campo vazio e só quando todos os números da fórmula existem: os que você digitou e,
              se faltar algum, os que a própria plataforma já calculou (um cálculo pode usar outro, como a conversão alimentar a
              partir do ganho médio diário calculado). A arroba usada é de {ARROBA_KG} kg de carcaça. O que você digitou nunca
              é apagado; só é substituído no benchmarking se você escolher usar o valor calculado.
            </p>
            <ul className="mt-2 list-disc pl-5">
              {REGRAS.map((r) => (
                <li key={r.id}>
                  <span className="font-bold">{campoPorChave(`machos.${ID_DO_CAMPO[r.saida]}`)?.nome}</span>: {DESCRICAO_REGRA[r.id]}.
                </li>
              ))}
            </ul>

            <p className="mt-4 font-bold">O que a plataforma não calcula</p>
            <ul className="mt-1 list-disc pl-5">
              {NAO_CALCULADOS.map((n) => (
                <li key={n.o_que}>
                  <span className="font-bold">{n.o_que}</span>: {n.porque}
                </li>
              ))}
            </ul>

            <p className="mt-4 font-bold">O que é “aproximado” e quantas casas o resultado mostra</p>
            <p className="mt-1">
              Cada número que você digita vale, no máximo, meia unidade da última casa que você escreveu (380 kg vale 380 mais ou
              menos 0,5 kg; 1,6 vale 1,6 mais ou menos 0,05). Esse arredondamento se acumula na conta. A plataforma não mostra mais
              casas do que os números digitados permitem. Quando o resultado fica menos exato do que a casa que o relatório usa
              para aquele indicador, ele aparece com “≈” e a palavra “aproximado”.
            </p>

            <p className="mt-4 font-bold">Como os números são conferidos</p>
            <p className="mt-1">
              Com a caixa marcada, a plataforma também confere se o ganho médio diário, a conversão alimentar e a eficiência
              biológica que você digitou fecham com os outros números que você digitou. Isso não diz que há erro: cada gestão mede
              de um jeito.
            </p>
            <ul className="mt-1 list-disc pl-5">
              <li>Diferença que o arredondamento dos números digitados explica: nenhum aviso.</li>
              <li>Diferença maior, mas de até {LIMIAR_EM_PERCENTUAL}% do valor calculado: uma nota discreta sob o campo.</li>
              <li>Diferença acima de {LIMIAR_EM_PERCENTUAL}%: entra no aviso único, para você decidir o que fazer.</li>
            </ul>
            <p className="mt-2">
              O limite de {LIMIAR_EM_PERCENTUAL}% é o adotado pela plataforma para avisar; diferenças menores costumam vir de
              pesagem, período de apuração e arredondamentos. Você sempre pode ver, em “Ver como foi calculado” sob o campo, a fórmula e os números usados.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
