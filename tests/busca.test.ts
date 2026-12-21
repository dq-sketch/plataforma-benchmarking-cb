import { describe, expect, it } from 'vitest';
import { figurasDoCapitulo } from '../src/components/figuras/registro';
import { DADOS } from '../src/data/relatorio/dados';
import { buscar, montarIndice, normalizar, type EntradaBusca } from '../src/lib/busca';
import { CAPITULOS } from '../src/lib/capitulos';
import { TEMAS, temaDoAlvo } from '../src/lib/temas';

const indice = montarIndice();
const alvos = (r: readonly EntradaBusca[]) => r.map((e) => e.alvo);

describe('normalizar', () => {
  it('minúsculas, sem acentos, sem espaços sobrando', () => {
    expect(normalizar('  Nutrição ')).toBe('nutricao');
    expect(normalizar('Ração   de  CÃO\n')).toBe('racao de cao');
    expect(normalizar('')).toBe('');
  });
});

describe('montarIndice', () => {
  const totalFiguras = CAPITULOS.reduce((soma, c) => soma + figurasDoCapitulo(c.id).length, 0);

  it('tem uma entrada para cada tema (5), capítulo (11) e figura (64 do registro), sem alvo repetido', () => {
    expect(TEMAS).toHaveLength(5);
    expect(CAPITULOS).toHaveLength(11);
    expect(totalFiguras).toBe(64);
    expect(indice).toHaveLength(5 + 11 + 64);
    expect(new Set(alvos(indice)).size).toBe(indice.length);
    for (const t of TEMAS) expect(alvos(indice)).toContain(t.id);
    for (const c of CAPITULOS) expect(alvos(indice)).toContain(c.id);
  });

  it('as figuras usam a âncora fig-<capítulo>-<n> na ordem do registro, com o título e o rótulo do registro', () => {
    for (const c of CAPITULOS) {
      figurasDoCapitulo(c.id).forEach((f, i) => {
        const e = indice.find((x) => x.alvo === `fig-${c.id}-${i + 1}`);
        expect(e, `fig-${c.id}-${i + 1}`).toBeDefined();
        expect(e?.titulo).toBe(f.titulo);
        expect(e?.rotulo).toBe(f.fig);
        expect(e?.capitulo).toBe(c.titulo);
        expect(e?.tema).toBe(temaDoAlvo(c.id)?.titulo);
      });
    }
  });

  it('todo alvo resolve para um tema', () => {
    for (const e of indice) expect(temaDoAlvo(e.alvo), e.alvo).not.toBeNull();
  });

  it('o texto da figura reúne rótulo, título, nota, capítulo e as strings das chamadas e de meKeys do figuras.json', () => {
    for (const c of CAPITULOS) {
      for (const [i, f] of figurasDoCapitulo(c.id).entries()) {
        const e = indice.find((x) => x.alvo === `fig-${c.id}-${i + 1}`) as EntradaBusca;
        const texto = normalizar(e.texto);
        expect(texto).toContain(normalizar(f.fig));
        expect(texto).toContain(normalizar(f.titulo));
        if (f.nota) expect(texto).toContain(normalizar(f.nota));
        expect(texto).toContain(normalizar(c.titulo));
        expect(texto).toContain(normalizar(c.abertura));
        const bruta = DADOS.figuras.find((b) => b.capitulo === c.id && b.fig === f.fig);
        expect(bruta, `${c.id}:${f.fig}`).toBeDefined();
        const rotulosDasChamadas = (bruta?.chamadas ?? []).flatMap((ch) => JSON.stringify(ch.args).match(/"l":"([^"]+)"/g) ?? []);
        // Rótulos com HTML escrito à mão (<br>, <small>) são lidos sem as marcas: fora desta conferência literal.
        // (Tabela 18: as linhas de idade saíram da ferramenta e a busca não as lê; ver o teste próprio abaixo.)
        const semIdade = (x: string) => !(c.id === 'indices' && f.fig === 'Tabela 18' && /^"l":"Idade de /.test(x));
        for (const r of rotulosDasChamadas.filter((x) => !/[<&\\]/.test(x) && semIdade(x))) expect(texto).toContain(normalizar(r.slice(5, -1)));
      }
    }
  });

  it('não deixa marcas HTML no texto das figuras com HTML escrito à mão', () => {
    for (const e of indice) expect(e.texto, e.alvo).not.toMatch(/<[a-z/][^>]*>/i);
  });

  it('a Tabela 18 só é achada pelo que o cartão mostra (pesos); as idades que saíram da ferramenta não entram', () => {
    const t18 = indice.find((e) => e.alvo === 'fig-indices-1') as EntradaBusca;
    expect(t18.rotulo).toBe('Tabela 18');
    expect(normalizar(t18.texto)).toContain('peso de entrada');
    expect(normalizar(t18.texto)).toContain('peso de saida');
    expect(normalizar(t18.texto)).not.toContain('idade de');
    expect(normalizar(t18.texto)).not.toContain('meses');
    for (const q of ['idade de entrada', 'idade de saída', 'meses']) {
      expect(alvos(buscar(indice, q, 1000)).filter((a) => a.startsWith('fig-indices-')), q).not.toContain('fig-indices-1');
    }
    expect(alvos(buscar(indice, 'idade de entrada', 1000)).filter((a) => a.startsWith('fig-indices-'))).toEqual([]);
    expect(alvos(buscar(indice, 'idade de saída', 1000)).filter((a) => a.startsWith('fig-indices-'))).toEqual([]);
  });

  it('os dois "Tabela por estado" (índices e infraestrutura) são entradas distintas, cada uma no seu capítulo', () => {
    const tabelas = indice.filter((e) => e.rotulo === 'Tabela por estado');
    expect(tabelas.map((e) => e.alvo.split('-')[1]).sort()).toEqual(['indices', 'infra']);
  });

  it('é montado uma vez (mesma lista em chamadas seguidas)', () => {
    expect(montarIndice()).toBe(indice);
  });
});

describe('buscar', () => {
  it('"sanidade" acha o capítulo e as figuras de sanidade', () => {
    const r = buscar(indice, 'sanidade', 100);
    expect(alvos(r)).toContain('sanidade');
    expect(r.some((e) => e.alvo.startsWith('fig-sanidade-'))).toBe(true);
  });

  it('cada termo vale como começo de palavra: "idade" não acha "sanidade", "mortalidade" nem "qualidade"; "nutri" acha "nutrição"', () => {
    for (const e of buscar(indice, 'idade', 1000)) expect(normalizar(`${e.titulo} ${e.texto}`)).toMatch(/(^|[^a-z0-9])idade/);
    expect(alvos(buscar(indice, 'nutri', 1000))).toContain('nutricao');
    expect(alvos(buscar(indice, 'bem estar', 1000))).toContain('sanidade'); // "bem-estar" é lido como duas palavras
  });

  it('maiúsculas e acentos não mudam o resultado', () => {
    expect(alvos(buscar(indice, 'NUTRICAO', 100))).toEqual(alvos(buscar(indice, 'nutrição', 100)));
    expect(buscar(indice, 'nutricao').length).toBeGreaterThan(0);
  });

  it.each(['boitel', 'silagem', 'GMD'])('"%s" devolve pelo menos uma entrada existente', (termo) => {
    const r = buscar(indice, termo, 100);
    expect(r.length).toBeGreaterThan(0);
    for (const e of r) expect(indice).toContain(e);
  });

  it('com dois termos, os dois precisam aparecer (em qualquer ordem)', () => {
    const um = buscar(indice, 'sanidade', 1000);
    const dois = buscar(indice, 'sanidade vacina', 1000);
    expect(dois.length).toBeLessThan(um.length);
    for (const e of dois) {
      const t = normalizar(`${e.titulo} ${e.texto}`);
      expect(t).toContain('sanidade');
      expect(t).toContain('vacina');
    }
    expect(alvos(buscar(indice, 'vacina sanidade', 1000))).toEqual(alvos(dois));
  });

  it.each(['', '   ', 'zzzz'])('consulta %j devolve lista vazia', (q) => {
    expect(buscar(indice, q)).toEqual([]);
  });

  it('título casa antes de texto', () => {
    const exemplo = [
      { alvo: 'a', tema: 't', capitulo: 'c', rotulo: '', titulo: 'Outro assunto', texto: 'fala de silagem aqui' },
      { alvo: 'b', tema: 't', capitulo: 'c', rotulo: '', titulo: 'Silagem no cocho', texto: 'nada' },
    ];
    expect(alvos(buscar(exemplo, 'silagem'))).toEqual(['b', 'a']);
  });

  it('o limite padrão é 12 e pode ser mudado', () => {
    expect(buscar(indice, 'a', 1000).length).toBeGreaterThan(12);
    expect(buscar(indice, 'a')).toHaveLength(12);
    expect(buscar(indice, 'a', 3)).toHaveLength(3);
  });

  it('um termo de tema aponta para o tema; um de capítulo, para o capítulo', () => {
    expect(alvos(buscar(indice, 'proteção de preços'))).toContain('cadeia');
    expect(alvos(buscar(indice, 'reposição', 100))).toContain('reposicao');
  });
});
