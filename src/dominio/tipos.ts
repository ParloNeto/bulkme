export type Unidade = 'reps' | 'segundos';

/** Uma série como a pessoa digita. Quando o exercício conta por lado, `kg` é o peso de um lado. */
export type Serie = { kg: number; reps: number; aquecimento: boolean };
export type SerieFeita = Serie & { feita: boolean };

export type Ajuste = { nome: string; valor: string };

/** Como a carga digitada vira peso total. */
export type ModoCarga = { porLado: boolean; barraKg: number };

export type Exercicio = ModoCarga & {
  id: string;
  nome: string;
  grupo: string;
  tipo: string;
  unidade: Unidade;
  ajustes: Ajuste[];
  descricao: string;
};

export type ItemTreino = {
  id: string;
  exercicioId: string;
  descansoS: number;
  /** Faixa de repetições em texto, por exemplo "8 a 12". */
  meta: string;
  /** Alterna as séries com o item seguinte e só descansa no fim da rodada. */
  combinado: boolean;
  series: Serie[];
};

export type Treino = { id: string; nome: string; ordem: number; itens: ItemTreino[] };

/** O modo de carga fica copiado na sessão para que mudar a barra hoje não altere o passado. */
export type ItemSessao = ModoCarga & {
  itemId: string;
  exercicioId: string;
  nome: string;
  grupo: string;
  unidade: Unidade;
  descansoS: number;
  meta: string;
  combinado: boolean;
  series: SerieFeita[];
};

export type Sessao = {
  id: string;
  treinoId: string;
  treinoNome: string;
  inicio: number;
  fim: number;
  itens: ItemSessao[];
};

export type Descanso = { fim: number; totalMs: number };

export type TreinoAtivo = Omit<Sessao, 'fim'> & {
  /** Preenchido quando a pessoa toca em Finalizar e ainda não salvou. */
  fim: number | null;
  atual: number;
  descanso: Descanso | null;
};
