import { formatarNumero } from '../../lib/formato';
import type { FiguraDef } from '../../lib/selecao';
import { definirFigura } from './definir';
import { desenharChamadas, notaExplicaAsterisco } from './desenhar';
import { Subtitulo } from './pecas';
import type { CSSProperties } from 'react';

// Capítulo do IEP (Tabelas 24 a 28), como publicado. Nada aqui lê números do produtor: o HTML do cliente o enquadrava num
// grupo de eficiência com percentuais estimados ("você estaria no grupo…"), e isso não é reproduzido (decisão do cliente).
// As figuras 24 e 25 têm `meKeys` gmc e eb no `figuras.json` justamente por causa disso; aqui elas ignoram esses campos.

/** Aviso que ocupa o lugar do cálculo do IEP do produtor (a caixa "Seu IEP estimado" do HTML). */
export const NOTA_IEP_DO_PRODUTOR = 'A posição do seu confinamento nos grupos do IEP não é calculada aqui.';

/** Os três grupos de eficiência da Tabela 24: GMC (kg/dia), eficiência biológica (kg MS/@) e custo por @ produzida (R$). */
const GRUPOS_DE_EFICIENCIA = [
  { nome: 'baixa', gmc: 1.0, eb: 156.5, custo: 234.86, cor: 'text-erro' },
  { nome: 'média', gmc: 1.1, eb: 143.0, custo: 203.68, cor: '' },
  { nome: 'alta', gmc: 1.2, eb: 136.2, custo: 183.39, cor: 'text-verde' },
] as const;

function GruposDeEficiencia() {
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,5.5rem),1fr))] gap-2" data-grupos-iep="">
        {GRUPOS_DE_EFICIENCIA.map((g) => (
          <div key={g.nome} className="flex flex-col gap-1.5 rounded-chip border-2 border-trilha p-2.5">
            <h4 className="text-base leading-tight font-bold">{`Eficiência ${g.nome}`}</h4>
            <div>
              <span className="font-titulo text-3xl whitespace-nowrap">{formatarNumero(g.gmc, 1)}</span>
              <small className="block text-sm leading-tight">GMC, kg/dia</small>
            </div>
            <div>
              <span className="font-titulo text-3xl whitespace-nowrap">{formatarNumero(g.eb, 1)}</span>
              <small className="block text-sm leading-tight">EB, kg MS/@</small>
            </div>
            <div>
              <span className={`font-titulo text-3xl whitespace-nowrap ${g.cor}`}>{formatarNumero(g.custo, 2)}</span>
              <small className="block text-sm leading-tight">R$ por @ produzida</small>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 rounded-chip border-2 border-dashed border-trilha p-3 text-base" data-nota-iep="">
        {NOTA_IEP_DO_PRODUTOR}
      </p>
    </>
  );
}

const TABELA_24 = definirFigura({
  capitulo: 'iep',
  fig: 'Tabela 24',
  conclusao: () => (
    <>
      O IEP soma, com <strong>peso igual</strong>, duas perguntas: quão rápido o animal faz carcaça (<strong>GMC</strong>) e quanto
      alimento gasta por arroba (<strong>eficiência biológica</strong>). Cada propriedade recebe um percentil de 0 a 100 em cada
      indicador e o índice é a média. O grupo de alta eficiência produz a arroba por <strong>R$ 183,39</strong>, contra{' '}
      <strong>R$ 234,86</strong> no de baixa: o grupo de baixa eficiência paga <strong>28,1% a mais</strong>.
    </>
  ),
  grafico: () => <GruposDeEficiencia />,
});

const TABELA_25 = definirFigura({
  capitulo: 'iep',
  fig: 'Tabela 25',
  conclusao: () => (
    <>
      <strong>80%</strong> das propriedades de alta eficiência estão no terço de <strong>menor custo</strong> por arroba e{' '}
      <strong>nenhuma</strong> está no de maior custo. No grupo de baixa eficiência, 60% estão no terço mais caro. Entre os
      indicadores, o <strong>GMC</strong> é o que mais se relaciona com custo: quanto maior o ganho de carcaça, mais barata a
      arroba.
    </>
  ),
  // Sem `grafico` próprio de propósito: o HTML destacava a linha do grupo do produtor (IEP estimado); aqui as linhas não
  // dependem de número digitado, então o mapeador genérico basta (o `hl` do JSON vem sempre vazio).
});

const TABELAS_26_E_27 = definirFigura({
  capitulo: 'iep',
  fig: 'Tabelas 26 e 27',
  conclusao: () => (
    <>
      O custo da dieta por dia é praticamente o mesmo em todas as faixas (R$ 12,30 a 12,81). O que muda é quanto dessa dieta vira
      carcaça: a arroba sai <strong>R$ 30 mais barata</strong> no melhor terço de eficiência biológica e{' '}
      <strong>R$ 47 mais barata</strong> no melhor terço de GMC. Correlação entre custo da dieta e EB ou GMC: praticamente{' '}
      <strong>zero</strong> (−0,03 e 0,03). Compare dietas pelo <strong>custo por arroba</strong>, nunca pelo custo diário.
    </>
  ),
  grafico: (ctx, bruta) =>
    desenharChamadas(bruta.chamadas, ctx, { semNota: notaExplicaAsterisco(bruta.nota) }, [
      <Subtitulo>Por terço de eficiência biológica</Subtitulo>,
      <Subtitulo>Por terço de GMC</Subtitulo>,
    ]),
});

/** Matriz da Tabela 28: cada linha (terço de eficiência biológica) soma 100% entre os terços de GMC. */
const LINHAS_DA_MATRIZ = [
  { rotulo: 'EB no melhor terço', valores: [5.3, 31.6, 63.2] },
  { rotulo: 'EB intermediária', valores: [36.8, 36.8, 26.3] },
  { rotulo: 'EB no pior terço', valores: [60, 30, 10] },
] as const;
const COLUNAS_DA_MATRIZ = ['GMC terço inferior', 'GMC intermediário', 'GMC terço superior'] as const;

/** Força da cor da célula (0 a 100%): mais escura quanto maior o percentual. */
export const forcaDaCelula = (v: number) => Math.min(100, Math.round(v * 1.5));
/** A partir daqui o texto da célula é branco (abaixo, escuro); os dois pares passam de 4,5:1 nos valores da tabela. */
export const FORCA_COM_TEXTO_CLARO = 70;

function MatrizDeEficiencia() {
  return (
    <table className="matriz-iep" aria-label="Percentual de cada linha por posição no GMC">
      <thead>
        <tr>
          <td />
          {COLUNAS_DA_MATRIZ.map((c) => (
            <th key={c} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {LINHAS_DA_MATRIZ.map((l) => (
          <tr key={l.rotulo}>
            <th scope="row">{l.rotulo}</th>
            {l.valores.map((v, i) => (
              <td
                key={i}
                className="celula-matriz"
                data-forte={forcaDaCelula(v) > FORCA_COM_TEXTO_CLARO ? '' : undefined}
                style={{ '--forca': `${forcaDaCelula(v)}%` } as CSSProperties}
              >
                {`${formatarNumero(v, 1)}%`}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const TABELA_28 = definirFigura({
  capitulo: 'iep',
  fig: 'Tabela 28',
  conclusao: () => (
    <>
      Ser bom em um não garante ser bom no outro: só <strong>53,4%</strong> ocupam a mesma posição nos dois. Entre os de melhor
      eficiência biológica, 63,2% também estão no topo de GMC. A leitura é em duas etapas.{' '}
      <strong>Bom GMC com eficiência ruim</strong>: olhe consumo e dieta. <strong>Boa eficiência com GMC baixo</strong>: olhe
      reposição, genética e tempo de cocho.
    </>
  ),
  grafico: () => <MatrizDeEficiencia />,
});

/** Capítulo "Índice de Eficiência Produtiva" do HTML do cliente (Tabelas 24, 25, 26 e 27, 28), como publicado. */
export const FIGURAS_IEP: FiguraDef[] = [TABELA_24, TABELA_25, TABELAS_26_E_27, TABELA_28];
