import { useId, useState, type ReactNode } from 'react';
import { campoPorChave } from '../data/campos';
import { decisaoVigente, resolverConferencia, type Conferencia } from '../lib/decisoes';
import { DESCRICAO_REGRA, type Calculado, type RegraId } from '../lib/derivados';
import { comUnidade, formatarNumero } from '../lib/formato';
import { lerNumero } from '../lib/numero';
import { ROTULO_ACEITO } from '../lib/origem';
import type { Acao, EstadoPagina } from '../state/pagina';
import { BOTAO_SECUNDARIO } from './estilos';
import Recolhivel from './Recolhivel';

type Props = {
  /** Chave do campo (`machos.gmd`, `femeas.eb`...). */
  chave: string;
  estado: EstadoPagina;
  despachar: (a: Acao) => void;
  /** Conferência já resolvida pelo painel (evita refazer a conta em cada campo); sem ela, é resolvida aqui. */
  conferencia?: Conferencia;
  /** O que a plataforma calculou em campo vazio (`derivadosDoEstado`); sem isto, só vale a conferência. */
  calculados?: Readonly<Record<string, Calculado>>;
};

const GRUPO_FALADO = { machos: 'machos', femeas: 'fêmeas' } as const;

/** Nota discreta sob o campo (gravidade `discreta`): sem acusar erro e sem pop-up. */
export const NOTA_DISCRETA = 'Os valores não fecham exatamente com o cálculo da plataforma. Veja como foi calculado.';

/** Diferença relativa informado/calculado − 1, em número inteiro de %, com U+2212 se negativa ("menos de 1%" quando arredonda a 0). */
export function textoDaDiferenca(diferenca: number): string {
  const inteiro = Math.round(Math.abs(diferenca) * 100 + 1e-9);
  if (inteiro === 0) return diferenca === 0 ? '0%' : 'menos de 1%';
  return `${diferenca < 0 ? '\u2212' : ''}${inteiro}%`;
}

function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="mt-2 first:mt-0">
      <dt className="font-bold">{rotulo}</dt>
      <dd className="mt-0.5 wrap-anywhere">{children}</dd>
    </div>
  );
}

/**
 * "Ver como foi calculado": memória de cálculo sob o campo, fechada por padrão, só quando existe um cálculo para ele
 * (campo vazio preenchido pela plataforma, conferência de GMD/CA/EB com valor digitado, ou decisão do produtor). Mostra o
 * que o produtor informou, o que a plataforma calculou, a fórmula, os dados usados, a diferença e a decisão, e deixa
 * "voltar ao valor informado". Nunca acusa erro. Com a diferença `discreta`, mostra também a nota de uma linha.
 */
export default function MemoriaCalculo({ chave, estado, despachar, conferencia, calculados = {} }: Props) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const campo = campoPorChave(chave);
  if (!campo || !estado.calcularAuto) return null;
  const conf = conferencia ?? resolverConferencia(estado);
  const div = conf.divergencias.find((d) => d.chave === chave) ?? null;
  const calc = Object.hasOwn(calculados, chave) ? calculados[chave] : null;
  const digitado = Object.hasOwn(estado.valores, chave) ? estado.valores[chave].trim() : '';
  // O calculado só vale para campo vazio; havendo texto digitado, quem fala é a conferência.
  const emCampoVazio = calc !== null && digitado === '';
  if (div === null && !emCampoVazio) return null;

  const decisao = div ? decisaoVigente(estado, chave, div.assinatura) : null;
  const grupo = GRUPO_FALADO[campo.grupo as keyof typeof GRUPO_FALADO];
  const unidade = campo.unidade;

  const textoCalculado = div
    ? `${div.aproximado ? '≈ ' : ''}${comUnidade(formatarNumero(div.calculadoExibicao, div.casasExibicao), unidade)}${div.aproximado ? ' (aproximado)' : ''}`
    : `${calc!.aproximado ? '≈ ' : ''}${comUnidade(formatarNumero(calc!.valor, calc!.casasExibicao), unidade)}${calc!.aproximado ? ' (aproximado)' : ''}`;
  const formula = div ? div.formula : DESCRICAO_REGRA[calc!.regra as RegraId];

  // Dados usados: o texto como foi digitado; o que não foi digitado veio do calculado (da plataforma ou aceito).
  const chavesUsadas = div ? div.entradas.map((e) => e.chave) : calc!.usou;
  const dadosUsados = chavesUsadas.map((k) => {
    const c = campoPorChave(k)!;
    const texto = Object.hasOwn(estado.valores, k) ? estado.valores[k].trim() : '';
    const usado = div?.entradas.find((e) => e.chave === k)?.valor ?? null;
    const proprio = Object.hasOwn(calculados, k) ? calculados[k] : null;
    let valor: string;
    if (texto !== '' && lerNumero(texto) !== null && (usado === null || lerNumero(texto) === usado)) {
      valor = comUnidade(texto, c.unidade);
    } else if (usado !== null) {
      // As casas que a incerteza sustenta (nunca mais precisão que os dados), não casas+1.
      const casas = Object.hasOwn(conf.aceitos, k) ? conf.aceitos[k].divergencia.casasExibicao : c.casas;
      valor = `${comUnidade(formatarNumero(usado, casas), c.unidade)} (${ROTULO_ACEITO})`;
    } else if (proprio !== null) {
      valor = `${comUnidade(formatarNumero(proprio.valor, proprio.casasExibicao), c.unidade)} (calculado pela plataforma)`;
    } else {
      valor = 'não informado';
    }
    return { chave: k, nome: c.nome, valor };
  });

  return (
    <div className="mt-2">
      {div?.gravidade === 'discreta' && decisao === null && (
        <p data-nota-discreta="" className="text-sm">
          {NOTA_DISCRETA}
        </p>
      )}
      <div className="mt-1 text-base">
        <Recolhivel aberto={aberto} aoAlternar={() => setAberto((a) => !a)} idRegiao={id} bordaSinal="border-fundo-2">
          <span className="text-sm font-bold">
            Ver como foi calculado
            <span className="sr-only">
              : {campo.nome}
              {grupo ? `, ${grupo}` : ''}
            </span>
          </span>
        </Recolhivel>
        <div id={id} hidden={!aberto}>
          {aberto && (
            <div data-memoria-calculo="" className="mt-1 rounded-chip border-2 border-trilha p-3 text-sm wrap-anywhere">
              <dl>
                <Linha rotulo="Informado por você">{digitado === '' ? 'não informado' : comUnidade(digitado, unidade)}</Linha>
                <Linha rotulo="Calculado pela plataforma">{textoCalculado}</Linha>
                <Linha rotulo="Fórmula">{formula}</Linha>
                <Linha rotulo="Dados usados">
                  <ul className="list-disc pl-5">
                    {dadosUsados.map((d) => (
                      <li key={d.chave}>
                        {d.nome}: {d.valor}
                      </li>
                    ))}
                  </ul>
                </Linha>
                {div && <Linha rotulo="Diferença">{`${textoDaDiferenca(div.diferenca)} (valor informado em relação ao calculado)`}</Linha>}
                {decisao && (
                  <Linha rotulo="Decisão">
                    {decisao.decisao === 'usar_calculado'
                      ? 'Você escolheu usar o valor calculado. O valor que você digitou continua guardado.'
                      : 'Você escolheu manter o valor informado.'}
                  </Linha>
                )}
              </dl>
              {decisao?.decisao === 'usar_calculado' && (
                <button type="button" className={`${BOTAO_SECUNDARIO} mt-3`} onClick={() => despachar({ tipo: 'desfazerDecisao', chave })}>
                  Voltar ao valor informado
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
