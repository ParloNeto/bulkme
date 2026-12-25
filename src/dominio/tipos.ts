import type { Dia } from './dias';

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
  /** Foto enviada pela pessoa. Tem prioridade sobre a ilustração automática. */
  fotoId?: string;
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

/** Uma divisão do plano (A, B, C…). A letra vem da ordem dentro do plano. */
export type Treino = {
  id: string;
  nome: string;
  ordem: number;
  itens: ItemTreino[];
  /** Ausente nos treinos de antes de existirem planos. */
  planoId?: string;
};

export type Plano = {
  id: string;
  nome: string;
  /** Id de um dos OBJETIVOS ou um texto livre. */
  objetivo: string;
  /** Primeiro e último dia do período, inclusive. Nulos enquanto não definidos. */
  inicio: Dia | null;
  fim: Dia | null;
  /** Id do treino de cada dia, de segunda a domingo. Nulo usa a distribuição padrão. */
  semana: (string | null)[] | null;
  /** Hora da última ativação. Nulo é rascunho. O maior é o plano ativo. */
  ativadoEm: number | null;
};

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

/** Uma execução. Copia plano e divisão para continuar legível se eles mudarem depois. */
export type Sessao = {
  id: string;
  planoId?: string;
  planoNome?: string;
  divisao?: string;
  /** O dia em que começou, no fuso de quem treinou. */
  dia?: Dia;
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
