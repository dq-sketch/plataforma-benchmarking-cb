import { useId } from 'react';
import type { ContextoFigura } from '../lib/selecao';
import { CAPITULOS } from '../lib/capitulos';
import type { TemaInfo } from '../lib/temas';
import Capitulo from './Capitulo';
import Recolhivel from './Recolhivel';
import { figurasDoCapitulo } from './figuras/registro';

type Props = {
  tema: TemaInfo;
  aberto: boolean;
  aoAlternar: () => void;
  /** Estados em destaque e números do produtor, como as figuras os leem. */
  ctx: ContextoFigura;
};

const TITULOS = new Map(CAPITULOS.map((c) => [c.id, c.titulo]));

/**
 * Um dos grandes temas: título (que é o botão de abrir e fechar), descrição e, só quando aberto, os capítulos com as figuras.
 * Fechado, nada das figuras é desenhado. A seção sempre existe: é o destino da barra fixa e dos links diretos.
 */
export default function Tema({ tema, aberto, aoAlternar, ctx }: Props) {
  const base = useId();
  const idTitulo = `${base}-titulo`;
  const idRegiao = `${base}-regiao`;
  const figuras = tema.capitulos.reduce((soma, id) => soma + figurasDoCapitulo(id).length, 0);
  const nomes = tema.capitulos.map((id) => TITULOS.get(id) ?? id);

  return (
    <section id={tema.id} aria-labelledby={idTitulo} className="alvo-ancora mt-8 rounded-chip border border-linha p-4 sm:p-6">
      <h2 id={idTitulo} className="text-2xl leading-tight sm:text-4xl">
        <Recolhivel aberto={aberto} aoAlternar={aoAlternar} idRegiao={idRegiao}>
          {tema.titulo}
        </Recolhivel>
      </h2>
      <p className="mt-2 max-w-3xl text-lg">{tema.descricao}</p>
      <p className="mt-2 text-base">
        {figuras} {figuras === 1 ? 'figura' : 'figuras'} · capítulos: {nomes.join(', ')}
      </p>
      <div id={idRegiao} hidden={!aberto}>
        {aberto && (
          <>
            <ul aria-label={`Capítulos de ${tema.titulo}`} className="mt-4 flex flex-wrap gap-2">
              {tema.capitulos.map((id) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="inline-flex min-h-12 items-center rounded-chip border border-linha px-3 text-base font-bold text-texto hover:bg-fundo-2"
                  >
                    {TITULOS.get(id) ?? id}
                  </a>
                </li>
              ))}
            </ul>
            {tema.capitulos.map((id) => {
              const capitulo = CAPITULOS.find((c) => c.id === id);
              return capitulo ? <Capitulo key={id} capitulo={capitulo} ctx={ctx} /> : null;
            })}
          </>
        )}
      </div>
    </section>
  );
}
