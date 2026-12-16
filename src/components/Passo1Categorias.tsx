import { useId } from 'react';
import { UFS } from '../data/indicadores';
import type { Acao, EstadoFormulario } from '../state/formulario';
import { BORDA_CAMPO, BOTAO_PRINCIPAL, CAMPO_CLARO, CARTAO, TITULO_ETAPA } from './estilos';
import OpcaoRadio from './OpcaoRadio';

type Props = {
  estado: EstadoFormulario;
  despachar: (a: Acao) => void;
};

type Escolha = 'machos' | 'femeas' | 'ambas';

const OPCOES: { valor: Escolha; rotulo: string; machos: boolean; femeas: boolean }[] = [
  { valor: 'machos', rotulo: 'Machos', machos: true, femeas: false },
  { valor: 'femeas', rotulo: 'Fêmeas', machos: false, femeas: true },
  { valor: 'ambas', rotulo: 'Ambas', machos: true, femeas: true },
];

export default function Passo1Categorias({ estado, despachar }: Props) {
  const idUf = useId();
  const idAjudaUf = useId();
  const { machos, femeas } = estado.categorias;
  const temCategoria = machos || femeas;

  return (
    <section className={CARTAO}>
      <h2 tabIndex={-1} className={TITULO_ETAPA}>
        Quais animais você quer comparar?
      </h2>
      <p className="mt-3">Machos e fêmeas são comparados separadamente, nunca misturados.</p>

      <fieldset className="mt-6">
        <legend className="text-lg font-bold">Categoria dos animais</legend>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          {OPCOES.map((o) => (
            <OpcaoRadio
              key={o.valor}
              nome="categoria"
              valor={o.valor}
              rotulo={o.rotulo}
              marcado={o.machos === machos && o.femeas === femeas}
              aoMarcar={() => despachar({ tipo: 'definirCategorias', machos: o.machos, femeas: o.femeas })}
            />
          ))}
        </div>
      </fieldset>

      <div className="mt-6">
        <label htmlFor={idUf} className="block text-lg font-bold">
          Estado da propriedade
        </label>
        <select
          id={idUf}
          aria-describedby={idAjudaUf}
          value={estado.uf ?? ''}
          onChange={(e) => despachar({ tipo: 'definirUf', uf: e.target.value === '' ? null : e.target.value })}
          className={`${CAMPO_CLARO} ${BORDA_CAMPO} mt-2 sm:max-w-sm`}
        >
          <option value="">Não informar</option>
          {UFS.map((u) => (
            <option key={u.sigla} value={u.sigla}>
              {u.sigla} — {u.nome}
            </option>
          ))}
          <option value="OUTRO">Outro estado</option>
        </select>
        <p id={idAjudaUf} className="mt-2 text-sm">
          Usamos o estado só para mostrar a comparação com os estados.
        </p>
      </div>

      <p className="mt-6 text-sm">Os dados ficam só neste aparelho.</p>

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          disabled={!temCategoria}
          onClick={() => despachar({ tipo: 'irParaEtapa', etapa: 2 })}
          className={BOTAO_PRINCIPAL}
        >
          Continuar
        </button>
        {!temCategoria && <p className="text-sm">Escolha uma categoria para continuar.</p>}
      </div>
    </section>
  );
}
