import { CARTAO, TITULO_ETAPA } from './estilos';

// Provisório: removido quando as etapas 3, 4 e 5 forem entregues.
export default function EmConstrucao() {
  return (
    <section className={CARTAO}>
      <h2 tabIndex={-1} className={TITULO_ETAPA}>
        Em construção
      </h2>
      <p className="mt-3">Esta etapa será liberada na próxima versão.</p>
    </section>
  );
}
