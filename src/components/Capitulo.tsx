import { memo, useId } from 'react';
import type { ContextoFigura } from '../lib/selecao';
import type { CapituloInfo } from '../lib/capitulos';
import { figurasDoCapitulo } from './figuras/registro';
import { Renderizador } from './figuras/Renderizador';

type Props = {
  capitulo: CapituloInfo;
  /** Estados em destaque e números do produtor, como as figuras os leem. */
  ctx: ContextoFigura;
};

/**
 * Um capítulo (h3, dentro de um tema): título, abertura e os cartões de figura.
 * Vai em `memo`: enquanto o produtor digita, o `App` renderiza de novo a cada tecla (passada urgente), mas `capitulo` (constante
 * do módulo) e `ctx` (só muda quando o valor adiado muda) continuam os mesmos, então os capítulos não são refeitos nessa passada.
 */
function CapituloBase({ capitulo, ctx }: Props) {
  const idTitulo = useId();
  const figuras = figurasDoCapitulo(capitulo.id);
  return (
    <section id={capitulo.id} aria-labelledby={idTitulo} className="alvo-ancora mt-10">
      <h3 id={idTitulo} className="border-l-8 border-fundo pl-3 font-titulo text-3xl leading-tight font-extrabold tracking-wide break-words sm:text-4xl">
        {capitulo.titulo}
      </h3>
      <p className="mt-2 max-w-3xl text-lg">{capitulo.abertura}</p>
      <div className="mt-6 flex flex-col gap-6">
        {figuras.map((f, i) => (
          <div key={f.fig} id={`fig-${capitulo.id}-${i + 1}`} className="alvo-ancora">
            <Renderizador figura={f} ctx={ctx} />
          </div>
        ))}
      </div>
    </section>
  );
}

export default memo(CapituloBase);
