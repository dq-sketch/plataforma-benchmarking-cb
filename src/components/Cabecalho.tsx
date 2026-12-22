import logoConfina from '../assets/confina-brasil.webp';
import logoScot from '../assets/scot-consultoria.webp';
import { LINK_CONFINA, LINK_SCOT } from '../data/links';

/** Cada logo é um link para o site da instituição, em nova aba; o nome acessível (`aria-label`) começa pelo `alt` da logo e diz o destino. */
const CLASSE_LINK = 'inline-flex min-h-11 items-center';

export default function Cabecalho() {
  return (
    <header className="area-verde border-b-2 border-linha bg-fundo-3">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <a href={LINK_CONFINA} aria-label="Confina Brasil (abre o site em nova aba)" target="_blank" rel="noopener noreferrer" className={CLASSE_LINK}>
            <img src={logoConfina} alt="Confina Brasil" width={201} height={54} className="h-10 w-auto sm:h-12" />
          </a>
          <a href={LINK_SCOT} aria-label="Scot Consultoria (abre o site em nova aba)" target="_blank" rel="noopener noreferrer" className={CLASSE_LINK}>
            <img src={logoScot} alt="Scot Consultoria" width={121} height={45} className="h-10 w-auto sm:h-12" />
          </a>
        </div>
        <p className="titulo-cabecalho font-titulo font-extrabold tracking-wide text-dourado uppercase sm:text-xl">
          Benchmarking Confina Brasil 2026
        </p>
      </div>
    </header>
  );
}
