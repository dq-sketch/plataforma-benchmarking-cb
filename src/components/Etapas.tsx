export type Etapa = 1 | 2 | 3 | 4 | 5;

const ROTULOS: Record<Etapa, string> = {
  1: '1. Categorias',
  2: '2. Indicadores',
  3: '3. Resultados',
  4: '4. Amostra geral',
  5: '5. Estados',
};

const ETAPAS: Etapa[] = [1, 2, 3, 4, 5];

type Props = {
  etapa: Etapa;
  etapaMaxima: Etapa;
  aoIr: (etapa: Etapa) => void;
};

export default function Etapas({ etapa, etapaMaxima, aoIr }: Props) {
  return (
    <nav aria-label="Etapas" className="bg-fundo-2">
      <ol className="mx-auto flex max-w-5xl gap-1 px-2 py-2 sm:gap-2 sm:px-4">
        {ETAPAS.map((n) => {
          const atual = n === etapa;
          const bloqueada = n > etapaMaxima;
          const aparencia = atual
            ? 'grow bg-dourado font-bold text-texto-escuro'
            : bloqueada
              ? 'border border-dashed border-bege text-bege'
              : 'border border-dourado text-texto hover:bg-fundo-3';
          return (
            <li key={n} className={atual ? 'flex grow' : 'flex sm:grow'}>
              <button
                type="button"
                aria-current={atual ? 'step' : undefined}
                aria-disabled={bloqueada ? 'true' : undefined}
                onClick={() => {
                  if (!bloqueada) aoIr(n);
                }}
                className={`flex min-h-12 min-w-12 grow items-center justify-center rounded-chip px-2 text-sm font-medium sm:px-4 sm:text-base ${aparencia} ${bloqueada ? 'cursor-not-allowed' : 'cursor-pointer'}`}
              >
                {/* No celular só a etapa atual mostra o texto; as outras mostram o número. O nome acessível é sempre o rótulo completo. */}
                {!atual && (
                  <span aria-hidden="true" className="sm:hidden">
                    {n}
                  </span>
                )}
                <span className={atual ? undefined : 'sr-only sm:not-sr-only'}>{ROTULOS[n]}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
