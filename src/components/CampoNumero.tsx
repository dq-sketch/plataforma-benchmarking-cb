import { useId, useState, type ReactNode } from 'react';
import type { CampoDef } from '../data/campos';
import type { Calculado } from '../lib/derivados';
import { comUnidade, formatarNumero } from '../lib/formato';
import { formatarEco } from '../lib/numero';
import { ROTULO_ACEITO } from '../lib/origem';
import { entradaEmAndamento, validarEntrada } from '../lib/validacao';
import { BORDA_CAMPO, BORDA_ERRO, CAMPO_CLARO } from './estilos';

type Props = {
  campo: CampoDef;
  /** Texto como digitado (vazio = nada digitado). */
  valor: string;
  aoMudar: (texto: string) => void;
  /** Valor que a plataforma calculou para este campo vazio (só com a caixa de cálculo automático marcada). */
  calculado?: Calculado;
  /** A caixa de cálculo automático está marcada: o campo digitado diz "Digitado por você" (só para leitor de tela). */
  distinguirOrigem?: boolean;
  /** O produtor escolheu usar o valor calculado no lugar do digitado (decisão vigente): o campo diz isso em texto. */
  aceito?: { valor: number; casasExibicao: number; aproximado: boolean };
  /** Memória de cálculo (`MemoriaCalculo`), desenhada sob as mensagens do campo. */
  memoria?: ReactNode;
  /** O produtor pediu para revisar este campo (aviso de divergências): diz "Confira este campo" em texto, sem depender de cor. */
  confira?: boolean;
};

// Um só ponto e exatamente três dígitos depois ("1.250", sem zero à esquerda): lido como decimal (1,25),
// mas quem digita costuma querer dizer milhar (1250). Só para este formato o eco sugere como digitar.
const PONTO_E_TRES_DIGITOS = /^[1-9]\d{0,2}\.\d{3}$/;

// Machos e fêmeas têm campos com o mesmo nome: o nome falado ganha o grupo (invisível na tela, que já tem o título do grupo).
const GRUPO_FALADO: Partial<Record<CampoDef['grupo'], string>> = { machos: 'machos', femeas: 'fêmeas' };

/** Campo numérico do produtor: rótulo, unidade, ajuda, eco "Entendi: …" e a dica do 1.250. Nunca avisa de faixa. */
export default function CampoNumero({ campo, valor, aoMudar, calculado, distinguirOrigem = false, aceito, memoria, confira = false }: Props) {
  const id = useId();
  const idAjuda = `${id}-ajuda`;
  const idEco = `${id}-eco`;
  const idMensagem = `${id}-mensagem`;
  const idCalculado = `${id}-calculado`;
  const idOrigem = `${id}-origem`;
  const idAceito = `${id}-aceito`;
  const idConfira = `${id}-confira`;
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
  // O calculado só vale para campo vazio: o que foi digitado (mesmo inválido) nunca é trocado nem coberto.
  // A fórmula e os dados usados ficam só na memória de cálculo ("Ver como foi calculado"), não repetidos aqui.
  const textoCalculado =
    calculado && valor.trim() === ''
      ? `Calculado pela plataforma${calculado.aproximado ? ' (aproximado)' : ''}: ${calculado.aproximado ? '≈ ' : ''}${comUnidade(formatarNumero(calculado.valor, calculado.casasExibicao), campo.unidade)}`
      : null;
  // Decisão "usar o calculado": o valor em uso é o calculado; o digitado fica guardado e continua no campo.
  const textoAceito =
    aceito && resultado.estado === 'ok'
      ? `Valor em uso: ${ROTULO_ACEITO}${aceito.aproximado ? ' (aproximado)' : ''}: ${aceito.aproximado ? '≈ ' : ''}${comUnidade(formatarNumero(aceito.valor, aceito.casasExibicao), campo.unidade)}. O que você digitou continua guardado.`
      : null;
  const digitadoPorVoce =
    distinguirOrigem && resultado.estado === 'ok' && GRUPO_FALADO[campo.grupo] !== undefined && textoAceito === null;

  const descricao = [
    campo.ajuda ? idAjuda : null,
    eco ? idEco : null,
    digitadoPorVoce ? idOrigem : null,
    textoCalculado ? idCalculado : null,
    textoAceito ? idAceito : null,
    confira ? idConfira : null,
    invalido ? idMensagem : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    // Subgrade de 4 linhas (rótulo, ajuda, caixa, mensagens): numa fileira da grade do painel, cada linha tem a altura do
    // maior do conjunto, então as caixas ficam alinhadas e o que aparece abaixo delas (eco, calculado, aceito, confira,
    // erro, memória de cálculo) só cresce para baixo, sem empurrar as caixas vizinhas. Sem suporte a subgrade, as 4 partes
    // simplesmente empilham (cada uma tem a sua linha explícita).
    <div data-campo-item="" className="grid grid-rows-subgrid row-span-4">
      <label htmlFor={id} className="row-start-1 block text-base font-bold">
        {campo.nome} <span className="font-medium whitespace-nowrap">({campo.unidade})</span>
        {grupo && <span className="sr-only">, {grupo}</span>}
      </label>
      {campo.ajuda && (
        <p id={idAjuda} className="row-start-2 mt-1 text-sm">
          {campo.ajuda}
        </p>
      )}
      <div className="row-start-3 pt-2">
        <input
          id={id}
          data-campo={campo.chave}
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
      </div>
      {/* Última linha: mensagens e memória de cálculo. O respiro até a fileira de baixo é daqui (a grade não tem espaçamento
          entre linhas, pois cada campo ocupa 4 delas), e a altura mínima do eco evita que a página salte ao digitar. */}
      <div className="row-start-4 pb-6">
        <div data-mensagem className="flow-root min-h-11">
          {eco && (
            <p id={idEco} className="mt-1 text-sm">
              {eco}
            </p>
          )}
          {digitadoPorVoce && (
            <p id={idOrigem} className="sr-only">
              Digitado por você
            </p>
          )}
          {textoCalculado && (
            <p id={idCalculado} className="mt-1 border-l-4 border-dashed border-ouro-escuro pl-2 text-sm font-medium">
              {textoCalculado}
            </p>
          )}
          {textoAceito && (
            <p id={idAceito} className="mt-1 border-l-4 border-dashed border-ouro-escuro pl-2 text-sm font-medium">
              {textoAceito}
            </p>
          )}
          {confira && (
            <p id={idConfira} data-confira="" className="mt-1 border-l-4 border-ouro-escuro pl-2 text-sm font-bold">
              Confira este campo
            </p>
          )}
          {invalido && resultado.estado === 'invalido' && (
            <p id={idMensagem} role="alert" className="mt-1 text-sm font-bold text-erro">
              {resultado.motivo}
            </p>
          )}
        </div>
        {memoria}
      </div>
    </div>
  );
}
