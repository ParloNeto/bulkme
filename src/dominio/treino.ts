import { cargaMaxima, cargaTotal, volume } from './carga';
import { diaDe } from './dias';
import type { Exercicio, ItemSessao, Serie, SerieFeita, Sessao, Treino, TreinoAtivo } from './tipos';

export function iniciarTreino(
  id: string,
  treino: Treino,
  exercicio: (id: string) => Exercicio,
  agora: number,
  origem: Pick<Sessao, 'planoId' | 'planoNome' | 'divisao'> = {},
): TreinoAtivo {
  return {
    ...origem,
    id,
    dia: diaDe(agora),
    treinoId: treino.id,
    treinoNome: treino.nome,
    inicio: agora,
    fim: null,
    atual: 0,
    descanso: null,
    itens: treino.itens.map((item) => {
      const e = exercicio(item.exercicioId);
      return {
        itemId: item.id,
        exercicioId: e.id,
        nome: e.nome,
        grupo: e.grupo,
        unidade: e.unidade,
        porLado: e.porLado,
        barraKg: e.barraKg,
        descansoS: item.descansoS,
        meta: item.meta,
        combinado: item.combinado,
        series: item.series.map((s) => ({ ...s, feita: false })),
      };
    }),
  };
}

/** Primeiro e último índice da rodada de exercícios combinados que contém `i`. */
export function rodada(itens: { combinado: boolean }[], i: number): [number, number] {
  let inicio = i;
  let fim = i;
  while (inicio > 0 && itens[inicio - 1].combinado) inicio--;
  while (fim < itens.length - 1 && itens[fim].combinado) fim++;
  return [inicio, fim];
}

const comItem = (a: TreinoAtivo, i: number, f: (x: ItemSessao) => ItemSessao): TreinoAtivo => ({
  ...a,
  itens: a.itens.map((x, k) => (k === i ? f(x) : x)),
});

export function mudarSeries(a: TreinoAtivo, i: number, series: SerieFeita[]): TreinoAtivo {
  return comItem(a, i, (x) => ({ ...x, series }));
}

export function iniciarDescanso(a: TreinoAtivo, segundos: number, agora: number): TreinoAtivo {
  const totalMs = segundos * 1000;
  return { ...a, descanso: { fim: agora + totalMs, totalMs } };
}

export function ajustarDescanso(a: TreinoAtivo, segundos: number): TreinoAtivo {
  if (!a.descanso) return a;
  const ms = segundos * 1000;
  return { ...a, descanso: { fim: a.descanso.fim + ms, totalMs: Math.max(1000, a.descanso.totalMs + ms) } };
}

/** Marca ou desmarca a série. Ao marcar, passa ao par combinado ou começa o descanso. */
export function alternarSerie(a: TreinoAtivo, i: number, s: number, agora: number): TreinoAtivo {
  const marcou = !a.itens[i].series[s].feita;
  const novo = mudarSeries(
    a,
    i,
    a.itens[i].series.map((x, k) => (k === s ? { ...x, feita: marcou } : x)),
  );
  if (!marcou) return novo;
  const [inicio, fim] = rodada(novo.itens, i);
  if (i < fim) return { ...novo, atual: i + 1 };
  const descansando = novo.itens[i].descansoS > 0 ? iniciarDescanso(novo, novo.itens[i].descansoS, agora) : novo;
  const falta = novo.itens[inicio].series.some((x) => !x.feita);
  return fim > inicio && falta ? { ...descansando, atual: inicio } : descansando;
}

export function finalizar(a: TreinoAtivo, agora: number): Sessao {
  const { atual: _atual, descanso: _descanso, ...resto } = a;
  return { ...resto, fim: a.fim ?? agora };
}

const semMarca = ({ feita: _feita, ...s }: SerieFeita): Serie => s;

/** O próximo treino abre com o que foi digitado neste, nos exercícios que tiveram alguma série feita. */
export function atualizarFicha(treino: Treino, sessao: Sessao): Treino {
  return {
    ...treino,
    itens: treino.itens.map((item) => {
      const feito = sessao.itens.find((x) => x.itemId === item.id);
      if (!feito || !feito.series.some((s) => s.feita)) return item;
      return { ...item, descansoS: feito.descansoS, series: feito.series.map(semMarca) };
    }),
  };
}

export const seriesFeitas = (item: ItemSessao): Serie[] => item.series.filter((s) => s.feita).map(semMarca);

/** Última vez que o exercício foi feito, em qualquer treino. */
export function ultimaVez(sessoes: Sessao[], exercicioId: string): { fim: number; item: ItemSessao } | null {
  let achado: { fim: number; item: ItemSessao } | null = null;
  for (const s of sessoes) {
    if (achado && s.fim <= achado.fim) continue;
    const item = s.itens.find((x) => x.exercicioId === exercicioId && x.series.some((y) => y.feita));
    if (item) achado = { fim: s.fim, item };
  }
  return achado;
}

export function resumoDaSessao(sessao: Sessao, anteriores: Sessao[]) {
  const subiram: { nome: string; de: number; para: number }[] = [];
  let series = 0;
  let total = 0;
  for (const item of sessao.itens) {
    const feitas = seriesFeitas(item);
    series += feitas.filter((s) => !s.aquecimento).length;
    total += volume(feitas, item);
    const antes = ultimaVez(anteriores, item.exercicioId);
    if (!antes) continue;
    const de = cargaMaxima(seriesFeitas(antes.item), antes.item);
    const para = cargaMaxima(feitas, item);
    if (de > 0 && para > de) subiram.push({ nome: item.nome, de, para });
  }
  return { series, volume: total, duracaoMs: sessao.fim - sessao.inicio, subiram };
}

/** Sugere o treino seguinte ao último feito, na ordem da ficha. */
export function proximoTreino(treinos: Treino[], sessoes: Sessao[]): Treino | null {
  const prontos = treinos.filter((t) => t.itens.length > 0);
  if (!prontos.length) return null;
  const ultima = sessoes.reduce<Sessao | null>((u, s) => (!u || s.fim > u.fim ? s : u), null);
  const i = ultima ? prontos.findIndex((t) => t.id === ultima.treinoId) : -1;
  return prontos[(i + 1) % prontos.length];
}

export function formatarTempo(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  return `${h ? `${h}:` : ''}${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

export function maiorCarga(item: ItemSessao): number {
  return Math.max(0, ...seriesFeitas(item).map((s) => cargaTotal(s.kg, item)));
}
