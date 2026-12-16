import { base2026 } from '../data/base';
import { formatarNumero } from '../lib/formato';
import type { EstadoFormulario } from '../state/formulario';

type Props = { resposta: EstadoFormulario['depreciacao'] };

// Médias do custo operacional de quem inclui / não inclui depreciação (relatório-fonte, seção 3.6.2.3:
// R$ 2,35 contra R$ 1,82), lidas do JSON, que é conferido contra o relatório.
const { inclui: MEDIA_INCLUI, naoInclui: MEDIA_NAO_INCLUI } = base2026.depreciacao;

const reais = (valor: number) => `R$ ${formatarNumero(valor, 2)}`;

/** Mostra as duas médias; a que corresponde à resposta do produtor fica em negrito. Sem resposta, nenhuma. */
export default function NotaDepreciacao({ resposta }: Props) {
  const inclui = reais(MEDIA_INCLUI);
  const naoInclui = reais(MEDIA_NAO_INCLUI);
  return (
    <p className="mt-3 text-sm">
      Média de quem inclui depreciação: {resposta === 'sim' ? <strong>{inclui}</strong> : inclui} · de quem não
      inclui: {resposta === 'nao' ? <strong>{naoInclui}</strong> : naoInclui}
    </p>
  );
}
