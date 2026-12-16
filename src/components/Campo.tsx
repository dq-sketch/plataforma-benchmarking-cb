import { useId } from 'react';
import type { Estatistica, Indicador } from '../data/tipos';
import { formatarEco } from '../lib/numero';
import { validarEntrada } from '../lib/validacao';
import { BORDA_CAMPO, BORDA_ERRO, CAMPO_CLARO } from './estilos';

type Props = {
  indicador: Indicador;
  // Só serve para o aviso de "fora do que foi observado"; os números da amostra não aparecem aqui.
  estatistica: Estatistica | null;
  valor: string;
  aoMudar: (texto: string) => void;
};

// Um só ponto e exatamente três dígitos depois ("1.250", sem zero à esquerda): lido como decimal (1,25),
// mas quem digita costuma querer dizer milhar (1250). Só para este formato o eco sugere como digitar.
const PONTO_E_TRES_DIGITOS = /^[1-9]\d{0,2}\.\d{3}$/;

export default function Campo({ indicador, estatistica, valor, aoMudar }: Props) {
  const id = useId();
  const idAjuda = `${id}-ajuda`;
  const idEco = `${id}-eco`;
  const idMensagem = `${id}-mensagem`;
  const resultado = validarEntrada(valor, indicador, estatistica);

  const invalido = resultado.estado === 'invalido';
  const aviso = resultado.estado === 'ok' ? resultado.aviso : null;
  const digitado = valor.trim();
  const dica = PONTO_E_TRES_DIGITOS.test(digitado)
    ? `. Para ${digitado}, digite ${digitado.replace('.', '')}.`
    : '';
  const eco = resultado.estado === 'ok' ? `Entendi: ${formatarEco(resultado.valor)}${dica}` : null;

  const descricao = [idAjuda, eco ? idEco : null, invalido || aviso ? idMensagem : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="flex h-full flex-col">
      <label htmlFor={id} className="block text-base font-bold">
        {indicador.nome} <span className="font-medium whitespace-nowrap">({indicador.unidade})</span>
      </label>
      <p id={idAjuda} className="mt-1 text-sm">
        {indicador.ajuda}
      </p>
      {/* Em colunas, o campo desce até o fim do bloco: os campos da mesma linha ficam alinhados.
          A área de mensagens (flow-root: a margem do texto não vaza para fora dela) tem altura reservada (eco + um aviso/erro de até 2 linhas no 2 colunas,
          só o eco no celular), para nada se mexer quando o texto aparece ou some. Mensagem maior que a
          reserva ainda cabe, mas aí a linha cresce (caso raro). */}
      <div className="mt-auto pt-2">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          enterKeyHint="next"
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          aria-invalid={invalido ? 'true' : undefined}
          aria-describedby={descricao}
          className={`${CAMPO_CLARO} ${invalido ? BORDA_ERRO : BORDA_CAMPO}`}
        />
        <div className="flow-root min-h-6 sm:min-h-22">
          {eco && (
            <p id={idEco} className="mt-1 text-sm">
              {eco}
            </p>
          )}
          {invalido && (
            <p id={idMensagem} role="alert" className="mt-1 text-sm font-bold text-erro">
              {resultado.motivo}
            </p>
          )}
          {aviso && (
            <p id={idMensagem} role="status" className="mt-1 border-l-4 border-cobre pl-2 text-sm font-medium">
              {aviso}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
