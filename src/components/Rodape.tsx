/**
 * Rodapé da página: aviso de integridade dos dados e crédito do estudo.
 *
 * O aviso diz a verdade sobre a conferência: só o tópico 3.6 (indicadores técnicos e custos, menos a mortalidade, que não está nele) foi conferido linha a linha
 * com o relatório oficial (`npm run conferir-dados`); os demais temas reproduzem a releitura em gráficos do cliente
 * (`npm run extrair-html -- --conferir`). Quando o restante for conferido, trocar este texto (e o `GUIA-TI.md`).
 * O crédito é o parágrafo final do HTML do cliente, palavra por palavra (tests/rodape.test.tsx compara com o HTML).
 */
export const AVISO_DADOS =
  'Sobre os dados: os indicadores técnicos e os custos (tópico 3.6), exceto a mortalidade, foram conferidos com o ' +
  'relatório oficial do Benchmarking Confina Brasil 2026. Os demais temas e a mortalidade reproduzem a releitura em ' +
  'gráficos do estudo e ainda serão conferidos com o relatório.';

export default function Rodape() {
  return (
    <footer className="area-verde border-t-4 border-linha bg-fundo-3">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 pt-8 pb-24 text-base">
        <p data-testid="aviso-dados">{AVISO_DADOS}</p>
        <p data-testid="credito">
          Releitura visual dos resultados do <strong>Confina Brasil 2026</strong>, levantamento elaborado pela{' '}
          <strong>Scot Consultoria</strong>. Os créditos do estudo, dos dados e das análises originais são inteiramente
          deles.
        </p>
      </div>
    </footer>
  );
}
