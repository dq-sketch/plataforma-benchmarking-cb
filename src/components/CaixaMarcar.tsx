import { useId } from 'react';

type Props = {
  rotulo: string;
  /** Texto de apoio, ligado à caixa para o leitor de tela. */
  ajuda: string;
  marcado: boolean;
  aoMudar: (marcado: boolean) => void;
};

/** Caixa de seleção como cartão grande para o toque (como `OpcaoRadio`); marcada, o cartão fica verde. */
export default function CaixaMarcar({ rotulo, ajuda, marcado, aoMudar }: Props) {
  const idAjuda = useId();
  return (
    <div>
      <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-chip border-2 border-fundo-2 px-4 py-2 text-base font-medium has-checked:bg-verde has-checked:text-texto">
        <input
          type="checkbox"
          checked={marcado}
          onChange={(e) => aoMudar(e.target.checked)}
          aria-describedby={idAjuda}
          className="size-5 shrink-0 accent-dourado"
        />
        {rotulo}
      </label>
      <p id={idAjuda} className="mt-1 text-sm">
        {ajuda}
      </p>
    </div>
  );
}
