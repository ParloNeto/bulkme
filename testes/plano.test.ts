import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CATALOGO } from '../src/dominio/catalogo';
import { diaDe, diasEntre, indiceNaSemana, lerDia, mascararDia, msAteAmanha, semanaDe, somarDias } from '../src/dominio/dias';
import { ilustracaoDe } from '../src/dominio/ilustracao';
import { calendarioDaSemana, completarPlanos, copiarTreinos, duracaoEmSemanas, fimPorSemanas, novasDivisoes, pendenciasDoPlano, planoAtivo, planoDaSessao, PLANO_INICIAL, semanaDoPlano, treinosDoPlano, venceu } from '../src/dominio/plano';
import type { Plano, Sessao, Treino } from '../src/dominio/tipos';
import { iniciarTreino } from '../src/dominio/treino';

const fusoAntes = process.env.TZ;
beforeAll(() => void (process.env.TZ = 'America/Sao_Paulo'));
afterAll(() => void (process.env.TZ = fusoAntes));

let n = 0;
const id = () => `id${++n}`;
const comItem = (t: Treino): Treino => ({ ...t, itens: [{ id: id(), exercicioId: 'stiff', descansoS: 60, meta: '', combinado: false, series: [{ kg: 10, reps: 10, aquecimento: false }] }] });
const treinos = novasDivisoes('p', 0, 3, id).map(comItem);
const [a, b, c] = treinos;
// 21/12/2026 é uma segunda-feira.
const plano: Plano = { id: 'p', nome: 'Ciclo', objetivo: 'hipertrofia', inicio: '2026-12-21', fim: fimPorSemanas('2026-12-21', 3), ativadoEm: 1 };
const feita = (dia: string, treino = a, hora = 18): Sessao => {
  const inicio = new Date(`${dia}T${String(hora).padStart(2, '0')}:00:00`).getTime();
  return { id: id(), treinoId: treino.id, treinoNome: treino.nome, planoId: 'p', dia, inicio, fim: inicio + 3_600_000, itens: [] };
};
const estados = (sessoes: Sessao[], hoje: string) => calendarioDaSemana(sessoes, hoje).map((d) => d.estado);

describe('dias', () => {
  it('usa o fuso do aparelho para saber o dia', () => {
    expect(diaDe(Date.parse('2026-12-25T01:04:00Z'))).toBe('2026-12-24');
    expect(msAteAmanha(Date.parse('2026-12-25T02:59:00Z'))).toBe(60_000);
  });
  it('monta a semana de segunda a domingo, na virada do ano', () => {
    expect(semanaDe('2027-01-03')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    expect([indiceNaSemana('2026-12-21'), indiceNaSemana('2026-12-27')]).toEqual([0, 6]);
    expect(diasEntre('2026-12-31', somarDias('2026-12-31', 60))).toBe(60);
  });
  it('lê e recusa datas digitadas', () => {
    expect(lerDia('5/1/2027')).toBe('2027-01-05');
    expect(lerDia('31/02/2027')).toBeNull();
    expect(lerDia('45/13/2027')).toBeNull();
    expect(mascararDia('25122026')).toBe('25/12/2026');
  });
});

describe('plano', () => {
  it('três semanas terminam no 21º dia, que ainda faz parte do plano', () => {
    expect(plano.fim).toBe('2027-01-10');
    expect(duracaoEmSemanas(plano)).toBe(3);
    expect(venceu(plano, '2027-01-10')).toBe(false);
    expect(venceu(plano, '2027-01-11')).toBe(true);
    expect(semanaDoPlano(plano, '2026-12-28')).toEqual({ atual: 2, total: 3 });
  });
  it('o vencido continua ativo até outro ser ativado, e o rascunho não conta', () => {
    const novo = { ...plano, id: 'q', ativadoEm: null };
    expect(planoAtivo([novo, plano])?.id).toBe('p');
    expect(planoAtivo([{ ...novo, ativadoEm: 2 }, plano])?.id).toBe('q');
    expect(planoAtivo([novo])).toBeNull();
  });
  it('treinos antigos, sem plano, ficam no plano inicial e não se perdem', () => {
    const { planoId: _p, ...antigo } = a;
    const planos = completarPlanos([plano], [antigo, b]);
    expect(planos.map((p) => p.id)).toEqual(['p', PLANO_INICIAL]);
    expect(planoAtivo(planos)?.id).toBe('p');
    expect(planoAtivo(completarPlanos([], [antigo]))?.id).toBe(PLANO_INICIAL);
    expect(treinosDoPlano([antigo, b], PLANO_INICIAL)).toEqual([antigo]);
    expect(completarPlanos([], [])).toEqual([]);
    const { planoId: _q, ...velha } = feita('2026-12-21', antigo);
    expect(planoDaSessao(velha, [antigo])).toBe(PLANO_INICIAL);
    expect(planoDaSessao({ ...velha, treinoId: b.id }, [b])).toBe('p');
  });
  it('a cópia não divide nada com o original', () => {
    const copia = copiarTreinos(treinos, 'q', id);
    expect(copia.every((t) => t.planoId === 'q')).toBe(true);
    const ids = [...treinos, ...copia].flatMap((t) => [t.id, ...t.itens.map((i) => i.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('diz o que falta antes de ativar', () => {
    expect(pendenciasDoPlano(plano, treinos)).toEqual([]);
    expect(pendenciasDoPlano({ ...plano, nome: ' ', objetivo: '', fim: '2026-12-01' }, [])).toHaveLength(4);
    expect(pendenciasDoPlano(plano, [a, { ...b, itens: [] }])).toEqual(['Adicione exercícios em: Treino B.']);
  });
});

describe('calendário', () => {
  it('segue o exemplo: segunda feita, terça com alerta, resto neutro', () => {
    expect(estados([feita('2026-12-21')], '2026-12-22')).toEqual(['concluido', 'pendente', 'neutro', 'neutro', 'neutro', 'neutro', 'neutro']);
  });
  it('quando o dia passa sem treino, o alerta dá lugar a outro sinal', () => {
    expect(estados([feita('2026-12-21')], '2026-12-23').slice(0, 4)).toEqual(['concluido', 'sem-treino', 'pendente', 'neutro']);
  });
  it('as divisões se repetem e não têm dia fixo: qualquer uma conclui o dia', () => {
    const s = [feita('2026-12-21', c), feita('2026-12-22', a), feita('2026-12-23', a), feita('2026-12-24', b), feita('2026-12-26', c)];
    expect(estados(s, '2026-12-26')).toEqual(['concluido', 'concluido', 'concluido', 'concluido', 'sem-treino', 'concluido', 'neutro']);
  });
  it('guarda os dois treinos do mesmo dia', () => {
    const dias = calendarioDaSemana([feita('2026-12-21', b, 20), feita('2026-12-21', a, 7)], '2026-12-21');
    expect(dias[0].sessoes.map((s) => s.treinoNome)).toEqual(['Treino A', 'Treino B']);
  });
  it('sinaliza todo dia sem treino, inclusive no fim de semana', () => {
    expect(estados([], '2026-12-27')).toEqual([...Array(6).fill('sem-treino'), 'pendente']);
  });
  it('treino depois da meia-noite conta no dia em que começou, mesmo em outro fuso', () => {
    const ativo = iniciarTreino('s', a, (x) => CATALOGO.find((e) => e.id === x)!, Date.parse('2026-12-22T02:50:00Z'), { planoId: 'p', planoNome: 'Ciclo', divisao: 'A' });
    expect(ativo).toMatchObject({ dia: '2026-12-21', planoId: 'p', divisao: 'A', fim: null });
  });
});

describe('ilustração', () => {
  it('cobre a maior parte do catálogo', () => {
    const slugs = CATALOGO.map((e) => ilustracaoDe(e)).filter(Boolean);
    expect(slugs.length).toBeGreaterThan(60);
  });
  it('reconhece o exercício criado pelo nome e não inventa', () => {
    expect(ilustracaoDe({ id: 'x', nome: 'ROSCA MARTELO no banco' })).toBe('hammer-curl');
    expect(ilustracaoDe({ id: 'x', nome: 'Exercício novo' })).toBeNull();
    expect(ilustracaoDe({ id: 'mobilidade-de-ombro-i', nome: 'Mobilidade de ombro I' })).toBeNull();
  });
});
