import { ID_RODAPE } from '../lib/useRolagem';
import BotaoBenchmarkingCompleto from './BotaoBenchmarkingCompleto';

/**
 * Rodapé da página: faixa verde só com o botão "Acessar benchmarking completo". O aviso de integridade dos dados e o crédito do
 * estudo foram removidos a pedido do cliente (sem texto substituto). `noRodape` (vem de `useRodapeNaJanela`, em `App`) diz se
 * alguma parte do rodapé está na janela: é quando este botão aparece e o flutuante some. O espaço inferior (`pb-24`) mantém o
 * botão "Voltar ao topo" longe do botão.
 */
export default function Rodape({ noRodape = false }: { noRodape?: boolean }) {
  return (
    <footer id={ID_RODAPE} className="area-verde border-t-4 border-linha bg-fundo-3">
      <div className="mx-auto flex max-w-5xl justify-center px-4 pt-8 pb-24">
        <BotaoBenchmarkingCompleto variante="rodape" escondido={!noRodape} />
      </div>
    </footer>
  );
}
