import logoConfina from '../assets/confina-brasil.webp';
import logoScot from '../assets/scot-consultoria.webp';

export default function Cabecalho() {
  return (
    <header className="area-verde border-b-2 border-linha bg-fundo-3">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <img src={logoConfina} alt="Confina Brasil" width={201} height={54} className="h-10 w-auto sm:h-12" />
          <img src={logoScot} alt="Scot Consultoria" width={121} height={45} className="h-10 w-auto sm:h-12" />
        </div>
        <p className="font-titulo text-lg tracking-wide text-dourado uppercase sm:text-xl">
          Benchmarking Confina Brasil 2026
        </p>
      </div>
    </header>
  );
}
