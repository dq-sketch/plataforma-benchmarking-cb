import { UFS } from '../data/indicadores';

type Props = {
  /** Siglas dos estados em destaque. */
  ufs: readonly string[];
  aoAlternar: (uf: string) => void;
};

/** Os 17 estados como botões de liga/desliga (seleção múltipla). A sigla é o que se vê; o nome completo vai em `title` e `aria-label`. */
export default function BotoesEstados({ ufs, aoAlternar }: Props) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-9">
      {UFS.map((u) => (
        <button
          key={u.sigla}
          type="button"
          title={u.nome}
          aria-label={`${u.nome} (${u.sigla})`}
          aria-pressed={ufs.includes(u.sigla)}
          onClick={() => aoAlternar(u.sigla)}
          className="min-h-12 min-w-12 cursor-pointer rounded-chip border-2 border-fundo-2 text-base font-bold text-texto-escuro hover:bg-trilha aria-pressed:border-destaque-estado aria-pressed:bg-destaque-estado aria-pressed:text-rotulo-claro"
        >
          {u.sigla}
        </button>
      ))}
    </div>
  );
}
