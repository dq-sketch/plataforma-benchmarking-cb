/**
 * Texto de privacidade mostrado ao produtor. Cada frase foi conferida contra a auditoria técnica da Tarefa 10 (o relatório da
 * tarefa e a guarda tests/privacidade.test.ts, que falha se o código passar a poder enviar ou rastrear algo):
 * - "ficam só no seu aparelho": o estado vive na memória da página e em `sessionStorage` (state/pagina.ts); nenhum código envia dados;
 * - "não são enviados à Scot nem a ninguém, e a Scot não tem como consultá-los": não há nenhuma chamada de rede, formulário,
 *   cookie nem rastreador, e nenhum dado digitado vai para o endereço da página; sem servidor próprio, não há onde a Scot consultá-los;
 * - "não pede nome, e-mail nem login": os únicos campos são os números dos indicadores, a busca interna e botões;
 * - "ficam só nesta aba, que os descarta ao fechá-la": `sessionStorage` é por aba e nada é guardado fora dela. A frase não promete
 *   que sumam para sempre: reabrir a aba fechada ou restaurar a sessão do navegador pode trazê-los de volta (GUIA-TI.md, seção 8).
 * Fora do alcance da ferramenta (por isso não é prometido aqui): registros de acesso e rastreadores do site que hospeda a página e do
 * navegador (GUIA-TI.md, seção 8). Não acrescente termos de segurança que a arquitetura não sustente: a guarda
 * automática barra os mais comuns.
 */
export const TEXTO_PRIVACIDADE =
  'Seus números ficam só no seu aparelho. Eles não são enviados à Scot nem a ninguém, e a Scot não tem como consultá-los. ' +
  'A ferramenta não pede nome, e-mail nem login. Ficam só nesta aba do navegador, que os descarta ao fechá-la. Para apagá-los agora, use Limpar meus dados.';

/** Versão curta, junto ao botão "Limpar meus dados". */
export const TEXTO_PRIVACIDADE_CURTO =
  'Seus números ficam só no seu aparelho. Para apagá-los agora, use Limpar meus dados.';

type Props = { curto?: boolean };

export default function AvisoPrivacidade({ curto = false }: Props) {
  if (curto) {
    return (
      <p data-testid="aviso-privacidade-curto" className="basis-full max-w-3xl text-base">
        {TEXTO_PRIVACIDADE_CURTO}
      </p>
    );
  }
  return (
    <p data-testid="aviso-privacidade" className="mt-3 max-w-3xl border-l-4 border-ouro-escuro pl-3 text-base font-bold">
      {TEXTO_PRIVACIDADE}
    </p>
  );
}
