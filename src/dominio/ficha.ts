import { CATALOGO } from './catalogo';
import type { Ajuste, Exercicio, ItemTreino, Treino } from './tipos';

export type FichaImportada = { treinos: Treino[]; exercicios: Exercicio[] };

export const normalizar = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const numero = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
const lista = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x) => x !== null && typeof x === 'object') : [];

/** Lê o arquivo de ficha. Exercícios desconhecidos são criados no grupo "Outros". */
export function lerFicha(
  conteudo: string,
  conhecidos: Exercicio[],
  novoId: () => string,
  primeiraOrdem: number,
): FichaImportada {
  let bruto: Record<string, unknown>;
  try {
    bruto = JSON.parse(conteudo);
  } catch {
    throw new Error('Este arquivo não é uma ficha do BulkMe.');
  }
  if (bruto?.formato !== 'bulkme-ficha') throw new Error('Este arquivo não é uma ficha do BulkMe.');

  const porNome = new Map([...CATALOGO, ...conhecidos].map((e) => [normalizar(e.nome), e]));
  const mudados = new Map<string, Exercicio>();
  const treinos = lista(bruto.treinos).map((t, i): Treino => ({
    id: novoId(),
    nome: texto(t.nome) || `Treino ${i + 1}`,
    ordem: primeiraOrdem + i,
    itens: lista(t.itens)
      .filter((x) => texto(x.exercicio))
      .map((x): ItemTreino => {
        const nome = texto(x.exercicio);
        const base: Exercicio = porNome.get(normalizar(nome)) ?? {
          id: novoId(),
          nome,
          grupo: 'Outros',
          tipo: 'Máquina',
          unidade: 'reps',
          porLado: false,
          barraKg: 0,
          ajustes: [],
          descricao: '',
        };
        const ajustes: Ajuste[] = lista(x.ajustes).map((a) => ({ nome: texto(a.nome), valor: texto(a.valor) }));
        const e: Exercicio = {
          ...base,
          // Não apaga o que a pessoa já tinha anotado.
          descricao: base.descricao || texto(x.descricao),
          ajustes: base.ajustes.length ? base.ajustes : ajustes,
        };
        if (!porNome.has(normalizar(nome)) || e.descricao !== base.descricao || e.ajustes !== base.ajustes) {
          if (e.descricao || e.ajustes.length || !porNome.has(normalizar(nome))) mudados.set(e.id, e);
        }
        porNome.set(normalizar(nome), e);
        const series = lista(x.series).map((s) => ({
          kg: numero(s.kg),
          reps: numero(s.reps),
          aquecimento: s.aquecimento === true,
        }));
        return {
          id: novoId(),
          exercicioId: e.id,
          descansoS: numero(x.descansoS),
          meta: texto(x.meta),
          combinado: x.combinado === true,
          series: series.length ? series : [{ kg: 0, reps: 10, aquecimento: false }],
        };
      }),
  }));
  if (!treinos.length) throw new Error('A ficha não tem nenhum treino.');
  return { treinos, exercicios: [...mudados.values()] };
}
