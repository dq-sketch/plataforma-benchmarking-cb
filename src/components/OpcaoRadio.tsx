type Props = {
  nome: string;
  valor: string;
  rotulo: string;
  marcado: boolean;
  aoMarcar: () => void;
};

/** Opção de escolha única como cartão grande para o toque; a opção marcada fica verde. */
export default function OpcaoRadio({ nome, valor, rotulo, marcado, aoMarcar }: Props) {
  return (
    <label className="flex min-h-12 grow cursor-pointer items-center gap-3 rounded-chip border-2 border-fundo-2 px-4 text-base font-medium has-checked:bg-verde has-checked:text-texto">
      <input
        type="radio"
        name={nome}
        value={valor}
        checked={marcado}
        onChange={aoMarcar}
        className="size-5 shrink-0 accent-dourado"
      />
      {rotulo}
    </label>
  );
}
