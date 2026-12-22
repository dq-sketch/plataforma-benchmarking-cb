import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function listar(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    return statSync(caminho).isDirectory() ? listar(caminho) : [caminho];
  });
}

describe('valores visuais só em src/index.css', () => {
  const tsx = listar('src').filter((f) => f.endsWith('.tsx'));

  it('há arquivos .tsx para conferir', () => {
    expect(tsx.length).toBeGreaterThan(0);
  });

  it.each(tsx)('%s não tem hex, valor arbitrário em px nem nome de fonte', (arquivo) => {
    const texto = readFileSync(arquivo, 'utf8');
    expect(texto.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([]);
    expect(texto.match(/\[\d+(\.\d+)?px\]/g) ?? []).toEqual([]);
    expect(texto.match(/\b(Montserrat|Anton|Barlow|Bahnschrift)\b/g) ?? []).toEqual([]);
  });
});
