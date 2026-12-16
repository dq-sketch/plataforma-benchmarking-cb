import { Component, type ReactNode } from 'react';
import type { ContextoFigura, FiguraDef } from '../../lib/selecao';
import { CartaoFigura } from '../CartaoFigura';

export const AVISO_FIGURA_QUEBRADA = 'Não foi possível desenhar este gráfico.';

interface LimiteProps {
  figura: FiguraDef;
  ctx: ContextoFigura;
  children: ReactNode;
}

/** Fronteira de erro por figura: uma figura que quebra mostra o aviso do HTML e não derruba a página. */
class LimiteDeErro extends Component<LimiteProps, { erro: boolean }> {
  state = { erro: false };

  static getDerivedStateFromError() {
    return { erro: true };
  }

  componentDidUpdate(anterior: LimiteProps) {
    // Dados novos (estado escolhido, número digitado) dão outra chance de desenhar.
    if (this.state.erro && (anterior.ctx !== this.props.ctx || anterior.figura !== this.props.figura)) {
      this.setState({ erro: false });
    }
  }

  render() {
    if (!this.state.erro) return this.props.children;
    const { figura } = this.props;
    return (
      <CartaoFigura fig={figura.fig} titulo={figura.titulo} conclusao={null} nota={figura.nota}>
        <p className="text-sm">{AVISO_FIGURA_QUEBRADA}</p>
      </CartaoFigura>
    );
  }
}

/** Conclusão e gráfico são montados aqui dentro (e não no pai) para o erro de qualquer um dos dois cair na fronteira. */
function Conteudo({ figura, ctx }: { figura: FiguraDef; ctx: ContextoFigura }) {
  const conclusao = figura.conclusao(ctx);
  const grafico = figura.grafico(ctx);
  return (
    <CartaoFigura fig={figura.fig} titulo={figura.titulo} conclusao={conclusao} nota={figura.nota}>
      {grafico}
    </CartaoFigura>
  );
}

/** Desenha uma figura do relatório (cartão com título, conclusão, gráfico, nota e fonte) para o contexto da página. */
export function Renderizador({ figura, ctx }: { figura: FiguraDef; ctx: ContextoFigura }) {
  return (
    <LimiteDeErro figura={figura} ctx={ctx}>
      <Conteudo figura={figura} ctx={ctx} />
    </LimiteDeErro>
  );
}
