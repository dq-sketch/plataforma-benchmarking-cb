import { describe, expect, it } from 'vitest';
import { CAPITULOS } from '../src/lib/capitulos';
import { TEMAS, temaDoAlvo, temaDoCapitulo } from '../src/lib/temas';

describe('temas', () => {
  it('são cinco, na ordem combinada', () => {
    expect(TEMAS.map((t) => t.id)).toEqual(['perfil', 'desempenho', 'cadeia', 'manejo-nutricao', 'gestao-pessoas']);
  });

  it('cada capítulo aparece em exatamente um tema', () => {
    for (const c of CAPITULOS) {
      expect(TEMAS.filter((t) => t.capitulos.includes(c.id))).toHaveLength(1);
    }
  });

  it('a união dos temas cobre CAPITULOS, sem sobra nem repetição', () => {
    const todos = TEMAS.flatMap((t) => [...t.capitulos]);
    expect(todos).toHaveLength(CAPITULOS.length);
    expect(new Set(todos)).toEqual(new Set(CAPITULOS.map((c) => c.id)));
  });

  it('a ordem dos capítulos dentro do tema segue a de CAPITULOS', () => {
    const pos = (id: string) => CAPITULOS.findIndex((c) => c.id === id);
    for (const t of TEMAS) {
      const posicoes = t.capitulos.map(pos);
      expect(posicoes).toEqual([...posicoes].sort((a, b) => a - b));
    }
    expect(TEMAS.find((t) => t.id === 'desempenho')?.capitulos).toEqual(['indices', 'iep', 'custos']);
  });

  it('títulos e descrições não são vazios e não citam n', () => {
    for (const t of TEMAS) {
      expect(t.titulo.trim()).not.toBe('');
      expect(t.descricao.trim()).not.toBe('');
      expect(t.descricao).not.toContain('n =');
    }
  });

  it('cada tema tem título curto (para o chip da barra), diferente de vazio e não mais longo que o título completo', () => {
    expect(TEMAS.map((t) => t.curto)).toEqual(['Perfil', 'Desempenho e custos', 'Reposição e venda', 'Nutrição e sanidade', 'Gestão e pessoas']);
    for (const t of TEMAS) {
      expect(t.curto.trim()).not.toBe('');
      expect(t.curto.length).toBeLessThanOrEqual(t.titulo.length);
    }
  });

  it('nenhum id de tema repete o id de um capítulo (os dois viram `id` de seção na mesma página)', () => {
    const capitulos = new Set(CAPITULOS.map((c) => c.id));
    for (const t of TEMAS) expect(capitulos.has(t.id), t.id).toBe(false);
  });

  it('temaDoCapitulo', () => {
    expect(temaDoCapitulo('infra')?.id).toBe('manejo-nutricao');
    expect(temaDoCapitulo('manejo')?.id).toBe('perfil');
    expect(temaDoCapitulo('xyz')).toBeNull();
    expect(temaDoCapitulo('desempenho')).toBeNull();
  });

  it('temaDoAlvo aceita tema, capítulo e âncora de figura', () => {
    expect(temaDoAlvo('desempenho')?.id).toBe('desempenho');
    expect(temaDoAlvo('iep')?.id).toBe('desempenho');
    expect(temaDoAlvo('fig-iep-2')?.id).toBe('desempenho');
    expect(temaDoAlvo('fig-pessoas-12')?.id).toBe('gestao-pessoas');
    expect(temaDoAlvo('gestao')?.id).toBe('gestao-pessoas'); // o capítulo "gestao" abre o tema "gestao-pessoas"
  });

  it('temaDoAlvo devolve null para alvos desconhecidos', () => {
    for (const a of ['comece', 'xyz', 'fig-xyz-1', '', 'fig-iep-0', 'fig-iep-', 'fig-iep-x', 'fig-iep-1-2', 'fig--1']) {
      expect(temaDoAlvo(a)).toBeNull();
    }
  });
});
