import { useId, useRef, type ReactNode } from 'react';
import { CAMPOS, type GrupoCampo } from '../data/campos';
import type { Acao, Depreciacao, EstadoPagina } from '../state/pagina';
import BotoesEstados from './BotoesEstados';
import CampoNumero from './CampoNumero';
import { BOTAO_PRINCIPAL } from './estilos';
import LimparDados from './LimparDados';
import NotaDepreciacao from './NotaDepreciacao';
import OpcaoRadio from './OpcaoRadio';

type Props = {
  estado: EstadoPagina;
  despachar: (a: Acao) => void;
};

const DEPRECIACOES: { valor: Depreciacao; rotulo: string }[] = [
  { valor: 'sim', rotulo: 'Sim' },
  { valor: 'nao', rotulo: 'Não' },
  { valor: 'nao_sei', rotulo: 'Não sei' },
];

const GRADE = 'mt-4 grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3';

/** Painel "Comece por você": 1) estados em destaque; 2) os números do produtor (machos, fêmeas, custos, operação). */
export default function ComeceVoce({ estado, despachar }: Props) {
  const prefixo = useId();
  const titulo = useRef<HTMLHeadingElement>(null);

  function grupo(g: GrupoCampo, nome: string, ajuda: string, extra?: ReactNode) {
    const idNome = `${prefixo}-${g}`;
    return (
      <section aria-labelledby={idNome} className="mt-8 border-t-2 border-trilha pt-6">
        <h4 id={idNome} className="text-xl leading-tight font-bold">
          {nome}
        </h4>
        <p className="mt-1 text-sm">{ajuda}</p>
        <div className={GRADE}>
          {CAMPOS.filter((c) => c.grupo === g).map((c) => (
            <CampoNumero
              key={c.chave}
              campo={c}
              valor={Object.hasOwn(estado.valores, c.chave) ? estado.valores[c.chave] : ''}
              aoMudar={(texto) => despachar({ tipo: 'definirValor', chave: c.chave, texto })}
            />
          ))}
        </div>
        {extra}
      </section>
    );
  }

  return (
    <section id="comece" aria-labelledby={`${prefixo}-titulo`} className="area-clara alvo-ancora mt-8 rounded-chip p-4 sm:p-6">
      <h2 ref={titulo} id={`${prefixo}-titulo`} tabIndex={-1} className="text-3xl leading-tight outline-none sm:text-4xl">
        Comece por você
      </h2>
      <p className="mt-2 max-w-3xl">
        Escolha os estados que quer comparar e, se quiser, digite os seus números. Nada sai do seu aparelho.
      </p>

      <div role="group" aria-labelledby={`${prefixo}-estados`} className="mt-6">
        <h3 id={`${prefixo}-estados`} className="text-2xl leading-tight font-bold">
          1. Estados
        </h3>
        <p className="mt-1 mb-4 max-w-3xl">
          Escolha um ou mais. Eles ficam em destaque (em vermelho) nos gráficos por estado, e os textos de conclusão passam a
          falar deles. Pode escolher qualquer estado, não precisa ser o da sua propriedade.
        </p>
        <BotoesEstados ufs={estado.ufs} aoAlternar={(uf) => despachar({ tipo: 'alternarUf', uf })} />
        <p aria-live="polite" className="mt-3 text-sm font-bold">
          {estado.ufs.length > 0 ? `Estados em destaque: ${estado.ufs.join(', ')}` : 'Nenhum estado escolhido.'}
        </p>
      </div>

      <div className="mt-10">
        <h3 className="text-2xl leading-tight font-bold">2. Seus índices</h3>
        <p className="mt-1 max-w-3xl">
          Preencha só o que souber. Campo vazio não entra na comparação. Cada número aparece marcado como &quot;Você&quot; no
          gráfico correspondente.
        </p>

        {grupo('machos', 'Machos', 'Indicadores do lote de machos.')}
        {grupo(
          'femeas',
          'Fêmeas',
          'Indicadores do lote de fêmeas. Machos e fêmeas nunca são misturados: cada um é comparado só com o seu grupo.',
        )}
        {grupo(
          'custos',
          'Custos da operação',
          'Valem para toda a operação, sem separar machos e fêmeas.',
          <fieldset className="mt-6">
            <legend className="text-base font-bold">Seu custo operacional inclui depreciação?</legend>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              {DEPRECIACOES.map((d) => (
                <OpcaoRadio
                  key={d.valor}
                  nome={`${prefixo}-depreciacao`}
                  valor={d.valor}
                  rotulo={d.rotulo}
                  marcado={estado.depreciacao === d.valor}
                  aoMarcar={() => despachar({ tipo: 'definirDepreciacao', valor: d.valor })}
                />
              ))}
            </div>
            <NotaDepreciacao resposta={estado.depreciacao} />
          </fieldset>,
        )}
        {grupo('extras', 'Operação e outros', 'Dados gerais da sua operação (capacidade, giros, raio de reposição e outros). Aparecem marcados em alguns gráficos.')}
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3 border-t-2 border-trilha pt-6">
        <a href="#indices" className={BOTAO_PRINCIPAL}>
          Ver meus índices técnicos
        </a>
        <LimparDados
          aoConfirmar={() => {
            despachar({ tipo: 'limpar' });
            titulo.current?.focus();
          }}
        />
      </div>
    </section>
  );
}
