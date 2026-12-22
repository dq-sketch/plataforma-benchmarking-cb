import { diariaTotalSugerida } from '../lib/diariaTotal';
import { comUnidade, casasParaExibir, formatarNumero } from '../lib/formato';

type Props = {
  /** Texto digitado do custo nutricional (vazio = nada digitado). */
  nutricional: string;
  /** Texto digitado do custo operacional. */
  operacional: string;
};

const UNIDADE = 'R$/cab./dia';

/**
 * "Diária total sugerida": soma informativa dos dois custos que o produtor digitou. Só aparece com os DOIS válidos (nunca
 * uma soma parcial) e não preenche nem altera nenhum campo. Não é região viva (anunciaria cada total
 * intermediário a cada tecla): o texto fica no lugar certo da leitura por navegação; vazio, o contêiner não ocupa espaço.
 */
export default function DiariaTotalSugerida({ nutricional, operacional }: Props) {
  const total = diariaTotalSugerida(nutricional, operacional);
  return (
    <div data-diaria-total-regiao="">
      {total !== null && (
        <div data-diaria-total="" className="mt-6 max-w-3xl border-l-4 border-dashed border-ouro-escuro pl-2">
          <p className="text-base font-bold">
            Diária total sugerida: {comUnidade(formatarNumero(total, casasParaExibir(total, 2)), UNIDADE)}
          </p>
          <p className="mt-1 text-sm font-medium">
            Calculado pela plataforma. Soma do custo nutricional e do custo operacional que você informou.
          </p>
        </div>
      )}
    </div>
  );
}
