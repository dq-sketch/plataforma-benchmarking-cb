import { useId, useState } from 'react';
import type { CampoDef } from '../data/campos';
import { formatarEco } from '../lib/numero';
import { entradaEmAndamento, validarEntrada } from '../lib/validacao';
import { BORDA_CAMPO, BORDA_ERRO, CAMPO_CLARO } from './estilos';

type Props = {
  campo: CampoDef;
  /** Texto como digitado (vazio = nada digitado). */
  valor: string;
  aoMudar: (texto: string) => void;
};

// Um só ponto e exatamente três dígitos depois ("1.250", sem zero à esquerda): lido como decimal (1,25),
// mas quem digita costuma querer dizer milhar (1250). Só para este formato o eco sugere como digitar.
const PONTO_E_TRES_DIGITOS = /^[1-9]\d{0,2}\.\d{3}$/;

// Machos e fêmeas têm campos com o mesmo nome: o nome falado ganha o grupo (invisível na tela, que já tem o título do grupo).
const GRUPO_FALADO: Partial<Record<CampoDef['grupo'], string>> = { machos: 'machos', femeas: 'fêmeas' };

/** Campo numérico do produtor: rótulo, unidade, ajuda, eco "Entendi: …" e a dica do 1.250. Nunca avisa de faixa. */
export default function CampoNumero({ campo, valor, aoMudar }: Props) {
  const id = useId();
  const idAjuda = `${id}-ajuda`;
  const idEco = `${id}-eco`;
  const idMensagem = `${id}-mensagem`;
  const [emFoco, setEmFoco] = useState(false);
  const resultado = validarEntrada(valor, campo.id);
  // Com o campo em foco, "1,", "0" ou "-" ainda podem virar número: o aviso espera o produtor sair do campo
  // (ou digitar algo que não tem mais como ficar válido, como letras).
  const invalido = resultado.estado === 'invalido' && !(emFoco && entradaEmAndamento(valor));
  const digitado = valor.trim();
  const dica = PONTO_E_TRES_DIGITOS.test(digitado)
    ? `. Para ${digitado}, digite ${digitado.replace('.', '')}.`
    : '';
  const eco = resultado.estado === 'ok' ? `Entendi: ${formatarEco(resultado.valor)}${dica}` : null;
  const grupo = GRUPO_FALADO[campo.grupo];

  const descricao = [campo.ajuda ? idAjuda : null, eco ? idEco : null, invalido ? idMensagem : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="flex h-full flex-col">
      <label htmlFor={id} className="block text-base font-bold">
        {campo.nome} <span className="font-medium whitespace-nowrap">({campo.unidade})</span>
        {grupo && <span className="sr-only">, {grupo}</span>}
      </label>
      {campo.ajuda && (
        <p id={idAjuda} className="mt-1 text-sm">
          {campo.ajuda}
        </p>
      )}
      {/* Em colunas, o campo desce até o fim do bloco: os da mesma linha ficam alinhados. A área de mensagens tem altura
          reservada (eco com a dica, ou uma mensagem de até 2 linhas), para nada se mexer quando o texto aparece ou some. */}
      <div className="mt-auto pt-2">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          enterKeyHint="next"
          value={valor}
          // Texto só com espaços vale como vazio: aparar antes de guardar (espaço não faz parte de nenhum número válido).
          onChange={(e) => aoMudar(e.target.value.trim())}
          onFocus={() => setEmFoco(true)}
          onBlur={() => setEmFoco(false)}
          aria-invalid={invalido ? 'true' : undefined}
          aria-describedby={descricao || undefined}
          className={`${CAMPO_CLARO} ${invalido ? BORDA_ERRO : BORDA_CAMPO}`}
        />
        <div data-mensagem className="flow-root min-h-11">
          {eco && (
            <p id={idEco} className="mt-1 text-sm">
              {eco}
            </p>
          )}
          {invalido && resultado.estado === 'invalido' && (
            <p id={idMensagem} role="alert" className="mt-1 text-sm font-bold text-erro">
              {resultado.motivo}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
