// Declaração mínima do jsdom (o pacote não traz tipos e não vamos acrescentar @types só para um script).
declare module 'jsdom' {
  export class VirtualConsole {
    on(evento: string, ouvinte: (...args: any[]) => void): this;
  }
  export function requestInterceptor(
    fn: (pedido: { url: string }, contexto: { element?: unknown }) => Promise<Response | undefined> | Response | undefined,
  ): unknown;
  export class JSDOM {
    constructor(html?: string, opcoes?: Record<string, unknown>);
    window: any;
  }
}
