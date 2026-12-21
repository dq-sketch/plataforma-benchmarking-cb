import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { figurasDoCapitulo } from '../src/components/figuras/registro';
import { criarContexto } from '../src/lib/selecao';
import { COMPLETOS, dados, dadosCorrigidos, doHtml, estadoDoCenario, textoCorrido, textosDe } from './ajuda-figuras';

/** Capítulos desta tarefa (os quatro últimos do HTML do cliente) e as figuras de cada um, na ordem do HTML. */
const ORDEM_SANIDADE = ['Figura 91', 'Figura 94', 'Figura 95', 'Figura 97', 'Figura 100', 'Figura 103'];
const CAPITULOS: Record<string, string[]> = { sanidade: ORDEM_SANIDADE };

const figura = (capitulo: string, nome: string) => {
  const f = figurasDoCapitulo(capitulo).find((x) => x.fig === nome);
  if (!f) throw new Error(`figura ausente: ${capitulo}:${nome}`);
  return f;
};
const bruta = (capitulo: string, nome: string) => dadosCorrigidos.figuras.find((x) => x.capitulo === capitulo && x.fig === nome)!;

describe('capítulos finais: registro', () => {
  for (const [capitulo, ordem] of Object.entries(CAPITULOS)) {
    it(`${capitulo}: figuras na ordem do HTML, com título e nota do figuras.json (corrigidos)`, () => {
      const lista = figurasDoCapitulo(capitulo);
      expect(lista.map((f) => f.fig)).toEqual(ordem);
      for (const f of lista) {
        expect(f.capitulo).toBe(capitulo);
        expect(f.titulo).toBe(bruta(capitulo, f.fig).titulo);
        expect(f.nota).toBe(bruta(capitulo, f.fig).nota ?? undefined);
        expect(`${f.titulo} ${f.nota ?? ''}`).not.toMatch(/confira|erro de digita|estimad|regra de bolso/i);
      }
    });
  }
});

describe('Sanidade: paridade com o HTML (4 seleções x números do produtor vazios e preenchidos)', () => {
  it('nenhuma figura do capítulo lê o número do produtor (meKeys vazio): a mortalidade fica em Índices técnicos', () => {
    for (const nome of ORDEM_SANIDADE) expect(dados.figuras.find((x) => x.capitulo === 'sanidade' && x.fig === nome)?.meKeys).toEqual([]);
    expect(dados.figuras.find((x) => x.capitulo === 'indices' && x.fig === 'Tabela 38')?.meKeys).toEqual(['mort']);
  });

  for (const c of COMPLETOS) {
    describe(c.id, () => {
      const ctx = criarContexto(estadoDoCenario(c), dados.D);
      for (const nome of ORDEM_SANIDADE) {
        const alvo = c.cartoes[`sanidade:${nome}`];
        it(`sanidade:${nome}: conclusão igual ao texto do HTML`, () => {
          expect(textoCorrido(figura('sanidade', nome).conclusao(ctx))).toBe(doHtml(alvo.tk));
        });
        it(`sanidade:${nome}: rótulos e valores do gráfico iguais aos do HTML`, () => {
          expect(textosDe(figura('sanidade', nome).grafico(ctx))).toBe(doHtml(alvo.grafico.join(' ')));
        });
      }
    });
  }

  it('nenhuma chamada `custom` no capítulo; o desenho do capítulo é todo do mapeador genérico', () => {
    for (const nome of ORDEM_SANIDADE) {
      expect(bruta('sanidade', nome).chamadas.map((c) => c.motor), nome).not.toContain('custom');
      expect(figura('sanidade', nome).graficoProprio, nome).toBe(false);
    }
  });

  it('a rosca da Figura 103 mostra as três fatias', () => {
    const { container } = render(<>{figura('sanidade', 'Figura 103').grafico(criarContexto(estadoDoCenario(COMPLETOS[0]), dados.D))}</>);
    expect(container.querySelectorAll('[data-arco]')).toHaveLength(3);
  });
});
