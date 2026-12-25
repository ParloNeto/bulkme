import { describe, expect, it } from 'vitest';
import { CATALOGO } from '../src/dominio/catalogo';
import { lerFicha } from '../src/dominio/ficha';
import type { Exercicio, Treino, TreinoAtivo } from '../src/dominio/tipos';
import { ajustarDescanso, alternarSerie, atualizarFicha, finalizar, formatarTempo, iniciarTreino, mudarSeries, proximoTreino, resumoDaSessao, ultimaVez } from '../src/dominio/treino';

const ex = (id: string) => CATALOGO.find((e) => e.id === id) as Exercicio;
const item = (id: string, exercicioId: string, n: number, extra = {}) => ({
  id, exercicioId, descansoS: 60, meta: '', combinado: false,
  series: Array.from({ length: n }, () => ({ kg: 30, reps: 8, aquecimento: false })), ...extra,
});
const treino: Treino = {
  id: 't1', nome: 'A', ordem: 0,
  itens: [item('i1', 'manguito-rotador-externo', 2, { combinado: true, descansoS: 0 }), item('i2', 'manguito-rotador-interno', 2, { descansoS: 45 }), item('i3', 'supino-reto-no-banco', 2)],
};
const comecar = () => iniciarTreino('s1', treino, ex, 1000);
const trocar = (a: TreinoAtivo, i: number, s: number, p: object) => mudarSeries(a, i, a.itens[i].series.map((x, k) => (k === s ? { ...x, ...p } : x)));

describe('execução', () => {
  it('alterna os combinados e só descansa no fim da rodada', () => {
    let a = alternarSerie(comecar(), 0, 0, 2000);
    expect([a.atual, a.descanso]).toEqual([1, null]);
    a = alternarSerie(a, 1, 0, 3000);
    expect(a.atual).toBe(0);
    expect(a.descanso).toEqual({ fim: 48000, totalMs: 45000 });
    a = alternarSerie(alternarSerie(a, 0, 1, 4000), 1, 1, 5000);
    expect(a.atual).toBe(1);
  });
  it('desmarcar não inicia descanso', () => {
    const a = alternarSerie({ ...alternarSerie(comecar(), 2, 0, 1), descanso: null }, 2, 0, 2);
    expect(a.itens[2].series[0].feita).toBe(false);
    expect(a.descanso).toBeNull();
  });
  it('ajusta o descanso', () => {
    const a = alternarSerie({ ...comecar(), atual: 2 }, 2, 0, 0);
    expect(ajustarDescanso(a, -15).descanso).toEqual({ fim: 45000, totalMs: 45000 });
  });
  it('salva a sessão, leva a carga para a ficha e não mexe no que não foi feito', () => {
    let a = trocar({ ...comecar(), atual: 2 }, 2, 1, { kg: 32.5 });
    a = trocar(a, 0, 0, { kg: 99 });
    a = alternarSerie(a, 2, 1, 5000);
    const sessao = finalizar(a, 61000);
    const nova = atualizarFicha(treino, sessao);
    expect(nova.itens[2].series.map((s) => s.kg)).toEqual([30, 32.5]);
    expect(nova.itens[2].series[0]).not.toHaveProperty('feita');
    expect(nova.itens[0]).toEqual(treino.itens[0]);
    expect(ultimaVez([sessao], 'supino-reto-no-banco')?.fim).toBe(61000);
    expect(ultimaVez([sessao], 'manguito-rotador-externo')).toBeNull();
  });
  it('mostra o que subiu, pelo peso total', () => {
    const antes = finalizar(alternarSerie(comecar(), 2, 0, 0), 10);
    const depois = { ...finalizar(alternarSerie(trocar(comecar(), 2, 0, { kg: 32.5 }), 2, 0, 0), 61000), id: 's2' };
    const r = resumoDaSessao(depois, [antes]);
    expect(r).toEqual({ series: 1, volume: 680, duracaoMs: 60000, subiram: [{ nome: 'Supino reto no banco', de: 80, para: 85 }] });
  });
  it('sugere o próximo treino em rodízio', () => {
    const b = { ...treino, id: 't2' };
    const vazio = { ...treino, id: 't3', itens: [] };
    expect(proximoTreino([vazio], [])).toBeNull();
    expect(proximoTreino([treino, b, vazio], [])?.id).toBe('t1');
    const s = finalizar(comecar(), 5);
    expect(proximoTreino([treino, b, vazio], [s])?.id).toBe('t2');
    expect(proximoTreino([treino, b, vazio], [{ ...s, treinoId: 't2' }])?.id).toBe('t1');
  });
  it('formata o tempo', () => {
    expect(formatarTempo(65000)).toBe('01:05');
    expect(formatarTempo(3_725_000)).toBe('1:02:05');
  });
});

describe('ficha', () => {
  let n = 0;
  const id = () => `id${++n}`;
  const ficha = (itens: object[]) => JSON.stringify({ formato: 'bulkme-ficha', versao: 1, treinos: [{ nome: 'A', itens }] });
  it('acha o exercício sem depender de acento e cria o desconhecido uma vez', () => {
    const f = lerFicha(ficha([
      { exercicio: 'Rosca direta', series: [{ kg: 25, reps: 10 }] },
      { exercicio: 'Exercício novo', descricao: 'x', series: [] },
      { exercicio: 'exercicio NOVO', series: [] },
    ]), [], id, 3);
    expect(f.treinos[0].ordem).toBe(3);
    expect(f.treinos[0].itens[0].exercicioId).toBe('rosca-direta');
    expect(f.exercicios).toHaveLength(1);
    expect(f.treinos[0].itens[1].exercicioId).toBe(f.treinos[0].itens[2].exercicioId);
  });
  it('não apaga descrição existente', () => {
    const meu = { ...ex('rosca-direta'), descricao: 'minha' };
    const f = lerFicha(ficha([{ exercicio: 'Rosca direta', descricao: 'da ficha' }]), [meu], id, 0);
    expect(f.exercicios.every((e) => e.descricao === 'minha')).toBe(true);
  });
  it('recusa outro arquivo', () => {
    expect(() => lerFicha('oi', [], id, 0)).toThrow('não é uma ficha');
    expect(() => lerFicha('null', [], id, 0)).toThrow('não é uma ficha');
  });
});
