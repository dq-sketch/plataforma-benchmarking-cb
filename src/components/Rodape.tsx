/**
 * Rodapé da página: faixa verde sem texto. O aviso de integridade dos dados e o crédito do estudo foram removidos a pedido do
 * cliente (sem texto substituto). A faixa continua existindo, com o espaço inferior para o botão "Topo" não cobrir nada,
 * e é nela que entra o botão "Acessar benchmarking completo".
 */
export default function Rodape() {
  return (
    <footer className="area-verde border-t-4 border-linha bg-fundo-3">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 pt-8 pb-24 text-base" />
    </footer>
  );
}
