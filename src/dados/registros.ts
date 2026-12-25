/** Tudo que sincroniza é um registro. Vence a versão com `atualizadoEm` maior. */
export type TipoRegistro = 'plano' | 'treino' | 'sessao' | 'exercicio';

export type Registro = {
  tipo: TipoRegistro;
  id: string;
  dados: unknown;
  /** Relógio do aparelho que fez a mudança, em ms. */
  atualizadoEm: number;
  excluido: boolean;
};

export type Registros = Record<string, Registro>;

export const chaveDe = (r: Pick<Registro, 'tipo' | 'id'>) => `${r.tipo}:${r.id}`;

/** Mescla o que veio do servidor. Devolve só o que mudou localmente. */
export function mesclar(locais: Registros, recebidos: Registro[]): Registro[] {
  const mudou = new Map<string, Registro>();
  for (const r of recebidos) {
    const k = chaveDe(r);
    const local = mudou.get(k) ?? locais[k];
    if (!local || r.atualizadoEm > local.atualizadoEm) mudou.set(k, r);
  }
  return [...mudou.values()];
}

/** Garante que uma nova edição vença a anterior, mesmo se o relógio do aparelho atrasar. */
export const proximaMarca = (anterior: Registro | undefined, agora: number) =>
  anterior ? Math.max(agora, anterior.atualizadoEm + 1) : agora;
