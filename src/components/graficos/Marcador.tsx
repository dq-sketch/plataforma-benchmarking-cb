import type { FormaMarcador } from '../../lib/graficos';

/** Classes de preenchimento e de traço das 5 cores de série (nomes completos para o Tailwind encontrar). */
const PREENCHIMENTO = ['fill-serie-0', 'fill-serie-1', 'fill-serie-2', 'fill-serie-3', 'fill-serie-4'] as const;
const TRACO = ['stroke-serie-0', 'stroke-serie-1', 'stroke-serie-2', 'stroke-serie-3', 'stroke-serie-4'] as const;
/** Cor do texto impresso em cima de cada série (pares com >= 4,5:1 conferidos em tests/contraste.test.ts). */
const TEXTO_SOBRE = [
  'text-sobre-serie-0',
  'text-sobre-serie-1',
  'text-sobre-serie-2',
  'text-sobre-serie-3',
  'text-sobre-serie-4',
] as const;

const indiceValido = (i: number) => (Number.isInteger(i) && i >= 0 && i < 5 ? i : 0);
export const preenchimentoDaSerie = (i: number): string => PREENCHIMENTO[indiceValido(i)];
export const tracoDaSerie = (i: number): string => TRACO[indiceValido(i)];
export const textoSobreSerie = (i: number): string => TEXTO_SOBRE[indiceValido(i)];

/** Raio de referência do marcador (unidades do SVG). */
const R = 4.5;

/**
 * Marcador de ponto numa série (círculo, quadrado, triângulos ou losango), centrado em (cx, cy). O contorno é da cor do
 * fundo da área clara, para separar o marcador da linha.
 */
export function Marcador({ forma, cx, cy, serie }: { forma: FormaMarcador; cx: number; cy: number; serie: number }) {
  const classe = `${preenchimentoDaSerie(serie)} stroke-grafico`;
  const comum = { className: classe, strokeWidth: 2, 'data-marcador': '', 'data-cy': cy.toFixed(2) } as const;
  const f = (n: number) => n.toFixed(2);
  switch (forma) {
    case 'quadrado':
      return <rect {...comum} x={f(cx - R)} y={f(cy - R)} width={2 * R} height={2 * R} />;
    case 'triangulo':
      return <polygon {...comum} points={`${f(cx)},${f(cy - R - 1)} ${f(cx + R + 1)},${f(cy + R)} ${f(cx - R - 1)},${f(cy + R)}`} />;
    case 'triangulo-invertido':
      return <polygon {...comum} points={`${f(cx)},${f(cy + R + 1)} ${f(cx + R + 1)},${f(cy - R)} ${f(cx - R - 1)},${f(cy - R)}`} />;
    case 'losango':
      return <polygon {...comum} points={`${f(cx)},${f(cy - R - 1.5)} ${f(cx + R + 1.5)},${f(cy)} ${f(cx)},${f(cy + R + 1.5)} ${f(cx - R - 1.5)},${f(cy)}`} />;
    default:
      return <circle {...comum} cx={f(cx)} cy={f(cy)} r={R} />;
  }
}
