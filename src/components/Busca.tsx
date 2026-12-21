import { useId, useMemo, useState } from 'react';
import { buscar, montarIndice, type EntradaBusca } from '../lib/busca';
import { BORDA_CAMPO, CAMPO_CLARO } from './estilos';

type Props = {
  /** Chamado com o id do alvo quando a pessoa escolhe um resultado (o link `#alvo` leva até ele). */
  aoEscolher: (alvo: string) => void;
};

/** Id da seção da busca: o botão "Buscar" da barra leva o foco até ela. */
export const ID_BUSCA = 'busca';

/** Quantos resultados aparecem de uma vez. */
const LIMITE = 12;

function aviso(consulta: string, total: number): string {
  if (consulta.trim() === '') return '';
  if (total === 0) return `Nenhum resultado para “${consulta.trim()}”.`;
  if (total === 1) return '1 resultado';
  if (total <= LIMITE) return `${total} resultados`;
  return `Mostrando ${LIMITE} de ${total} resultados. Digite mais palavras para refinar.`;
}

/** "tema › capítulo" (sem repetir o título do próprio resultado; um tema se identifica só como "Tema"). */
function caminho(e: EntradaBusca): string {
  return [e.tema, e.capitulo].filter((p) => p !== '' && p !== e.titulo).join(' › ') || 'Tema';
}

/**
 * Busca interna: acha temas, capítulos e figuras pelo título e pelo texto, mesmo dentro de temas fechados.
 * Cada resultado é um link `#alvo`; quem abre o tema e rola até o alvo é o gancho do endereço da página.
 */
export default function Busca({ aoEscolher }: Props) {
  const idCampo = useId();
  const idAjuda = `${idCampo}-ajuda`;
  const idAviso = `${idCampo}-aviso`;
  const [consulta, setConsulta] = useState('');
  const indice = useMemo(() => montarIndice(), []);
  const todos = useMemo(() => buscar(indice, consulta, Number.MAX_SAFE_INTEGER), [indice, consulta]);
  const mostrados = todos.slice(0, LIMITE);

  return (
    <section
      id={ID_BUSCA}
      role="search"
      aria-label="Busca interna"
      className="area-clara alvo-ancora mt-8 rounded-chip border border-trilha p-4 sm:p-5"
    >
      <label htmlFor={idCampo} className="block text-lg font-bold">
        Buscar nos resultados
      </label>
      <p id={idAjuda} className="mt-1 text-sm">
        Digite uma palavra, como “silagem”, “sanidade” ou “GMC”. O tema com o resultado abre sozinho.
      </p>
      <input
        id={idCampo}
        type="search"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        value={consulta}
        onChange={(e) => setConsulta(e.target.value)}
        aria-describedby={`${idAjuda} ${idAviso}`}
        className={`${CAMPO_CLARO} ${BORDA_CAMPO} mt-3`}
      />
      <p id={idAviso} aria-live="polite" className="mt-2 text-base font-bold">
        {aviso(consulta, todos.length)}
      </p>
      {mostrados.length > 0 && (
        <ul className="mt-2 border-t border-trilha">
          {mostrados.map((e) => (
            <li key={e.alvo} className="border-b border-trilha">
              <a
                href={`#${e.alvo}`}
                onClick={() => aoEscolher(e.alvo)}
                className="block min-h-12 rounded-chip px-2 py-2 hover:bg-trilha"
              >
                <span className="block text-sm">
                  {caminho(e)}
                </span>
                <span className="block text-lg leading-snug font-bold">{e.rotulo ? `${e.rotulo}: ${e.titulo}` : e.titulo}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
