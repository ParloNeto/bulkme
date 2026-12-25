import { DIAS_DA_SEMANA, diaDe, diasEntre, indiceNaSemana, semanaDe, somarDias, type Dia } from './dias';
import type { Plano, Sessao, Treino } from './tipos';
import { proximoTreino } from './treino';

/** Para acrescentar um objetivo, basta incluir aqui. O id fica gravado nos planos e não deve mudar. */
export const OBJETIVOS = [
  { id: 'hipertrofia', texto: 'Hipertrofia' },
  { id: 'perda-de-gordura', texto: 'Perda de gordura' },
  { id: 'resistencia', texto: 'Resistência muscular' },
  { id: 'forca', texto: 'Ganho de força' },
  { id: 'condicionamento', texto: 'Condicionamento físico' },
] as const;

/** Um objetivo fora da lista é o próprio texto que a pessoa escreveu. */
export const nomeDoObjetivo = (objetivo: string): string => OBJETIVOS.find((o) => o.id === objetivo)?.texto ?? objetivo;

export const MAXIMO_DE_DIVISOES = 7;
export const letraDaDivisao = (i: number) => String.fromCharCode(65 + (i % 26));

// ---------- a quem pertence ----------

/** Treinos de antes de existirem planos não têm `planoId` e ficam todos neste. */
export const PLANO_INICIAL = 'inicial';
export const planoDoTreino = (t: Treino) => t.planoId ?? PLANO_INICIAL;

export const treinosDoPlano = (treinos: Treino[], planoId: string) => treinos.filter((t) => planoDoTreino(t) === planoId);

export function planoDaSessao(s: Sessao, treinos: Treino[]): string {
  if (s.planoId) return s.planoId;
  const treino = treinos.find((t) => t.id === s.treinoId);
  return treino ? planoDoTreino(treino) : PLANO_INICIAL;
}

/**
 * Inclui o plano inicial quando há treinos sem plano. Ele é calculado, e não gravado, para que dois
 * aparelhos atualizados sem internet não criem planos repetidos. Passa a existir quando for editado.
 */
export function completarPlanos(planos: Plano[], treinos: Treino[]): Plano[] {
  if (planos.some((x) => x.id === PLANO_INICIAL) || !treinos.some((t) => !t.planoId)) return planos;
  return [...planos, { id: PLANO_INICIAL, nome: 'Meu plano atual', objetivo: '', inicio: null, fim: null, semana: null, ativadoEm: 0 }];
}

/** O ativo é o último ativado. Assim nunca há dois, nem quando dois aparelhos mudam sem internet. */
export function planoAtivo(planos: Plano[]): Plano | null {
  return planos.reduce<Plano | null>((a, x) => (x.ativadoEm !== null && (!a || x.ativadoEm > (a.ativadoEm ?? -1)) ? x : a), null);
}

export const rascunho = (planos: Plano[]) => planos.find((x) => x.ativadoEm === null) ?? null;

// ---------- período ----------

/** Vencer só encerra o período planejado: o plano continua ativo e os treinos continuam disponíveis. */
export const venceu = (plano: Plano, hoje: Dia) => !!plano.fim && hoje > plano.fim;

export const fimPorSemanas = (inicio: Dia, semanas: number): Dia => somarDias(inicio, semanas * 7 - 1);

/** Duração arredondada para cima, em semanas. */
export const duracaoEmSemanas = (plano: Plano): number | null =>
  plano.inicio && plano.fim ? Math.ceil((diasEntre(plano.inicio, plano.fim) + 1) / 7) : null;

export function semanaDoPlano(plano: Plano, hoje: Dia): { atual: number; total: number } | null {
  const total = duracaoEmSemanas(plano);
  if (!total || !plano.inicio || hoje < plano.inicio || venceu(plano, hoje)) return null;
  return { atual: Math.floor(diasEntre(plano.inicio, hoje) / 7) + 1, total };
}

/** O que falta para poder ativar. Lista vazia quer dizer pronto. */
export function pendenciasDoPlano(plano: Plano, treinos: Treino[]): string[] {
  const falta: string[] = [];
  if (!plano.nome.trim()) falta.push('Dê um nome ao plano.');
  if (!plano.objetivo.trim()) falta.push('Escolha o objetivo.');
  if (!plano.inicio || !plano.fim) falta.push('Informe o início e o término.');
  else if (plano.fim < plano.inicio) falta.push('O término precisa ser depois do início.');
  if (!treinos.length) falta.push('Crie pelo menos um treino.');
  const vazios = treinos.filter((t) => !t.itens.length).map((t) => t.nome);
  if (vazios.length) falta.push(`Adicione exercícios em: ${vazios.join(', ')}.`);
  return falta;
}

// ---------- divisões ----------

/** Dias de cada divisão quando a pessoa ainda não escolheu. O número é a posição da divisão. */
const SEMANA_PADRAO: Record<number, (number | null)[]> = {
  1: [0, null, 0, null, 0, null, null],
  2: [0, 1, null, 0, 1, null, null],
  3: [0, 1, 2, null, null, null, null],
};

/** O treino previsto para cada dia, de segunda a domingo. */
export function semanaPlanejada(plano: Plano, treinos: Treino[]): (Treino | null)[] {
  const escolhida = plano.semana;
  if (escolhida) return DIAS_DA_SEMANA.map((_, i) => treinos.find((t) => t.id === escolhida[i]) ?? null);
  const padrao = SEMANA_PADRAO[treinos.length] ?? [0, 1, 2, 3, 4, 5, 6];
  return padrao.map((i) => (i === null ? null : (treinos[i] ?? null)));
}

export function novasDivisoes(planoId: string, desde: number, quantas: number, novoId: () => string): Treino[] {
  return Array.from({ length: quantas }, (_, i) => ({
    id: novoId(),
    nome: `Treino ${letraDaDivisao(desde + i)}`,
    ordem: desde + i,
    itens: [],
    planoId,
  }));
}

/** Copia para outro plano com ids novos: mudar a cópia nunca altera o treino original. */
export const copiarTreinos = (treinos: Treino[], planoId: string, novoId: () => string): Treino[] =>
  treinos.map((t, ordem) => ({ ...t, id: novoId(), ordem, planoId, itens: t.itens.map((i) => ({ ...i, id: novoId() })) }));

// ---------- calendário ----------

export type EstadoDoDia = 'concluido' | 'pendente' | 'perdido' | 'neutro';
export type DiaDaSemana = { dia: Dia; estado: EstadoDoDia; previsto: Treino | null; sessoes: Sessao[] };

/** Sessões gravam o próprio dia; as antigas usam o fuso atual do aparelho. */
export const diaDaSessao = (s: Pick<Sessao, 'dia' | 'inicio'>): Dia => s.dia ?? diaDe(s.inicio);

/**
 * A semana atual. Só sessões finalizadas chegam aqui, então iniciar um treino não conclui o dia.
 * Qualquer treino finalizado conclui o dia, mesmo que não seja o previsto.
 */
export function calendarioDaSemana(plano: Plano | null, treinosDoPlanoAtivo: Treino[], sessoes: Sessao[], hoje: Dia): DiaDaSemana[] {
  const planejada = plano ? semanaPlanejada(plano, treinosDoPlanoAtivo) : [];
  // Dias de antes de o plano começar ou ser ativado não contam como falta.
  const ativado = plano?.ativadoEm ? diaDe(plano.ativadoEm) : '';
  const desde = plano?.inicio && plano.inicio > ativado ? plano.inicio : ativado;
  return semanaDe(hoje).map((dia): DiaDaSemana => {
    const feitas = sessoes.filter((s) => diaDaSessao(s) === dia).sort((a, b) => a.inicio - b.inicio);
    const noPeriodo = !!plano && dia >= desde && !venceu(plano, dia) && (dia >= hoje || desde !== '');
    const previsto = noPeriodo ? (planejada[indiceNaSemana(dia)] ?? null) : null;
    const estado = feitas.length ? 'concluido' : !previsto || dia > hoje ? 'neutro' : dia === hoje ? 'pendente' : 'perdido';
    return { dia, estado, previsto, sessoes: feitas };
  });
}

export type Sugestao = { motivo: 'hoje' | 'feito' | 'livre'; treino: Treino };

/** O treino em destaque: o previsto para hoje ou, sem previsão, o próximo do rodízio. */
export function sugerirTreino(hoje: DiaDaSemana, treinos: Treino[], sessoes: Sessao[]): Sugestao | null {
  if (hoje.estado === 'pendente' && hoje.previsto?.itens.length) return { motivo: 'hoje', treino: hoje.previsto };
  const treino = proximoTreino(treinos, sessoes);
  return treino && { motivo: hoje.estado === 'concluido' ? 'feito' : 'livre', treino };
}
