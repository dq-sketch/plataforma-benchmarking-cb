import { LINK_BENCHMARKING_COMPLETO } from '../data/links';

const NOME = 'Acessar benchmarking completo (abre em nova aba)';

type Props = {
  /** `flutuante`: pílula fixa no canto inferior esquerdo, sempre à mão. `rodape`: a versão maior, centralizada na faixa verde do fim da página. */
  variante: 'flutuante' | 'rodape';
  /** Escondido (fade + deslocamento curto): fica com `visibility: hidden` no CSS e `inert`/`tabIndex -1` aqui, fora do Tab e da leitura de tela. */
  escondido: boolean;
};

/**
 * Link para o relatório completo do Benchmarking Confina Brasil 2026 (nova aba). Existem DUAS versões na página, e só uma fica à vista
 * por vez: o flutuante acompanha a navegação e dá lugar à versão do rodapé quando o rodapé entra na janela (decisão em `App`, por
 * `useRodapeNaJanela`). Posição, cores, transição e anel de foco: `.botao-benchmarking*` em src/index.css. O nome acessível começa
 * pelo texto visível e diz que abre em nova aba.
 */
export default function BotaoBenchmarkingCompleto({ variante, escondido }: Props) {
  return (
    <a
      href={LINK_BENCHMARKING_COMPLETO}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={NOME}
      className={`botao-benchmarking botao-benchmarking-${variante} font-bold`}
      {...(escondido ? { 'data-escondido': 'true', 'aria-hidden': true, inert: true, tabIndex: -1 } : {})}
    >
      <span>Acessar benchmarking completo</span>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 17 17 7M8 7h9v9" />
      </svg>
    </a>
  );
}
