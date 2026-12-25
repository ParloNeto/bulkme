import type { Registro } from './registros';

export type Pagina = { registros: Registro[]; ultimaMarca: string | null };

/** O servidor, visto pela sincronização. Separado para poder ser testado sem rede. */
export type Nuvem = {
  enviar(registros: Registro[]): Promise<void>;
  receber(desde: string | null, pular: number, limite: number): Promise<Pagina>;
};

export type Cofre = {
  pendentes(): Registro[];
  confirmar(enviados: Registro[]): void;
  aplicar(recebidos: Registro[]): void;
  marca(): string | null;
  salvarMarca(marca: string): void;
};

const LOTE = 200;
/** Relê um pouco do passado: outro aparelho pode ter gravado durante a última leitura. */
const FOLGA_MS = 60_000;

export async function sincronizar(cofre: Cofre, nuvem: Nuvem): Promise<void> {
  const pendentes = cofre.pendentes();
  for (let i = 0; i < pendentes.length; i += LOTE) {
    const lote = pendentes.slice(i, i + LOTE);
    await nuvem.enviar(lote);
    cofre.confirmar(lote);
  }

  const marca = cofre.marca();
  const desde = marca ? new Date(Date.parse(marca) - FOLGA_MS).toISOString() : null;
  let ultima = marca;
  for (let pular = 0; ; pular += LOTE) {
    const pagina = await nuvem.receber(desde, pular, LOTE);
    cofre.aplicar(pagina.registros);
    if (pagina.ultimaMarca && (!ultima || Date.parse(pagina.ultimaMarca) > Date.parse(ultima))) ultima = pagina.ultimaMarca;
    if (pagina.registros.length < LOTE) break;
  }
  if (ultima && ultima !== marca) cofre.salvarMarca(ultima);
}
