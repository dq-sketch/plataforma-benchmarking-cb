import { useId } from 'react';
import { DESTAQUES, type Destaque } from '../data/destaques';

/** Linha de fonte do cartão: a amostra vem da Tabela 1 (texto próprio); os demais citam a tabela e o levantamento. */
function textoDaFonte(d: Destaque): string {
  return d.origem === 'Tabela 1'
    ? `Fonte: ${d.origem} do relatório, amostra de 2026`
    : `Fonte: ${d.origem}, Benchmarking Confina Brasil 2026`;
}

/**
 * Cartões de destaque da página inicial: os números principais do levantamento, sempre visíveis (ficam fora dos temas).
 * Os valores vêm só de `DESTAQUES`; aqui não se digita nenhum número.
 */
export default function CartoesDestaque() {
  const idTitulo = useId();
  return (
    <section aria-labelledby={idTitulo} className="mt-8">
      <h2 id={idTitulo} className="text-2xl leading-tight sm:text-3xl">
        O levantamento em números
      </h2>
      <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DESTAQUES.map((d) => (
          <li key={d.id} className="area-verde rounded-chip border-b-4 border-linha p-4 sm:p-5">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-titulo text-5xl leading-none font-extrabold tracking-wide break-words">{d.valor}</span>
              {d.unidade && <span className="text-lg font-bold">{d.unidade}</span>}
            </p>
            <p className="mt-2 text-lg">{d.legenda}</p>
            <p className="mt-3 border-t border-linha pt-2 text-sm">{textoDaFonte(d)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
