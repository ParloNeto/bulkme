import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { useMemo, useSyncExternalStore } from 'react';
import { CATALOGO } from '../dominio/catalogo';
import { completarPlanos, planoAtivo, treinosDoPlano } from '../dominio/plano';
import type { Exercicio, Plano, Sessao, Treino, TreinoAtivo } from '../dominio/tipos';
import { sincronizarFotos } from './fotos';
import { chaveDe, mesclar, proximaMarca, type Registro, type Registros, type TipoRegistro } from './registros';
import { sincronizar } from './sincronizar';
import { nuvem, supabase } from './supabase';

export type EstadoNuvem = 'sincronizado' | 'sincronizando' | 'sem-conexao' | 'entrar-de-novo';

type Estado = {
  carregado: boolean;
  usuario: { id: string; email: string } | null;
  registros: Registros;
  pendentes: ReadonlySet<string>;
  ativo: TreinoAtivo | null;
  nuvem: EstadoNuvem;
};

const inicial: Estado = {
  carregado: false,
  usuario: null,
  registros: {},
  pendentes: new Set(),
  ativo: null,
  nuvem: 'sincronizado',
};

let estado = inicial;
let marca: string | null = null;
const ouvintes = new Set<() => void>();

function mudar(parte: Partial<Estado>) {
  estado = { ...estado, ...parte };
  ouvintes.forEach((f) => f());
}

const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
};

export const useLoja = <T,>(escolher: (e: Estado) => T): T =>
  useSyncExternalStore(
    assinar,
    () => escolher(estado),
    () => escolher(estado),
  );

export const lerLoja = () => estado;
export const novoId = () => randomUUID();

// ---------- aparelho ----------
// Cada registro tem a sua chave, separada por usuário: salvar uma série não regrava o histórico inteiro.

const USUARIO = 'bulkme:usuario';
const prefixo = (id: string) => `bulkme:${id}:`;
type Guardado = { r: Registro; p: boolean };

let fila: Promise<unknown> = Promise.resolve();
function gravar(f: () => Promise<unknown>) {
  fila = fila.then(f).catch((e) => console.error('Falha ao gravar no aparelho', e));
  return fila;
}

function guardar(registros: Registro[], pendentes: ReadonlySet<string>) {
  const u = estado.usuario;
  if (!u || !registros.length) return;
  const pares = registros.map((r): [string, string] => {
    const g: Guardado = { r, p: pendentes.has(chaveDe(r)) };
    return [`${prefixo(u.id)}r:${chaveDe(r)}`, JSON.stringify(g)];
  });
  void gravar(() => AsyncStorage.multiSet(pares));
}

async function abrir(usuario: { id: string; email: string }) {
  await fila;
  const p = prefixo(usuario.id);
  const chaves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(p));
  const pares = await AsyncStorage.multiGet(chaves);
  const registros: Registros = {};
  const pendentes = new Set<string>();
  let ativo: TreinoAtivo | null = null;
  marca = null;
  for (const [k, v] of pares) {
    if (!v) continue;
    const nome = k.slice(p.length);
    if (nome === 'marca') marca = v;
    else if (nome === 'ativo') ativo = JSON.parse(v);
    else if (nome.startsWith('r:')) {
      const g: Guardado = JSON.parse(v);
      registros[chaveDe(g.r)] = g.r;
      if (g.p) pendentes.add(chaveDe(g.r));
    }
  }
  await AsyncStorage.setItem(USUARIO, JSON.stringify(usuario));
  mudar({ carregado: true, usuario, registros, pendentes, ativo });
  void sincronizarAgora();
}

// ---------- conta ----------

/** Abre com os dados do aparelho antes de falar com a nuvem, para funcionar sem internet. */
export async function iniciarLoja() {
  const salvo = await AsyncStorage.getItem(USUARIO);
  if (salvo) await abrir(JSON.parse(salvo));
  else mudar({ carregado: true });

  supabase.auth.onAuthStateChange((evento, sessao) => {
    // Chamar o Supabase dentro deste aviso trava a biblioteca; por isso o adiamento.
    setTimeout(() => {
      if (sessao && sessao.user.id !== estado.usuario?.id) {
        void abrir({ id: sessao.user.id, email: sessao.user.email ?? '' });
      } else if (sessao && evento !== 'INITIAL_SESSION') void sincronizarAgora();
      else if (evento === 'SIGNED_OUT' && estado.usuario) mudar({ nuvem: 'entrar-de-novo' });
    }, 0);
  });
}

export async function entrar(email: string, senha: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
  if (error) throw error;
}

/** Devolve true quando ainda falta confirmar o e-mail. */
export async function criarConta(email: string, senha: string) {
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: senha });
  if (error) throw error;
  return !data.session;
}

/** Os dados ficam no aparelho: o que ainda não subiu será enviado quando a mesma conta entrar de novo. */
export async function sair() {
  await AsyncStorage.removeItem(USUARIO);
  marca = null;
  mudar({ ...inicial, carregado: true });
  await supabase.auth.signOut({ scope: 'local' });
}

// ---------- nuvem ----------

let rodando = false;
let deNovo = false;

export async function sincronizarAgora() {
  const u = estado.usuario;
  if (!u) return;
  if (rodando) {
    deNovo = true;
    return;
  }
  rodando = true;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (data.session?.user.id !== u.id) {
      mudar({ nuvem: 'entrar-de-novo' });
      return;
    }
    mudar({ nuvem: 'sincronizando' });
    const mesmoUsuario = () => estado.usuario?.id === u.id;
    await sincronizar(
      {
        pendentes: () => (mesmoUsuario() ? [...estado.pendentes].map((k) => estado.registros[k]) : []),
        confirmar(enviados) {
          if (!mesmoUsuario()) return;
          const pendentes = new Set(estado.pendentes);
          // Se a pessoa editou durante o envio, a versão nova continua pendente.
          const certos = enviados.filter((r) => estado.registros[chaveDe(r)]?.atualizadoEm === r.atualizadoEm);
          certos.forEach((r) => pendentes.delete(chaveDe(r)));
          mudar({ pendentes });
          guardar(certos, pendentes);
        },
        aplicar(recebidos) {
          if (!mesmoUsuario()) return;
          const novos = mesclar(estado.registros, recebidos);
          if (!novos.length) return;
          const registros = { ...estado.registros };
          const pendentes = new Set(estado.pendentes);
          for (const r of novos) {
            registros[chaveDe(r)] = r;
            pendentes.delete(chaveDe(r));
          }
          mudar({ registros, pendentes });
          guardar(novos, pendentes);
        },
        marca: () => marca,
        salvarMarca(m) {
          if (!mesmoUsuario()) return;
          marca = m;
          void gravar(() => AsyncStorage.setItem(`${prefixo(u.id)}marca`, m));
        },
      },
      nuvem,
    );
    // Uma foto que não subiu tenta de novo na próxima vez e não segura treinos e cargas.
    if (mesmoUsuario()) await sincronizarFotos(u.id).catch((e) => console.warn('Fotos adiadas', e));
    if (mesmoUsuario()) mudar({ nuvem: 'sincronizado' });
  } catch (e) {
    console.warn('Sincronização adiada', e);
    if (estado.usuario) mudar({ nuvem: 'sem-conexao' });
  } finally {
    rodando = false;
    if (deNovo) {
      deNovo = false;
      void sincronizarAgora();
    }
  }
}

let espera: ReturnType<typeof setTimeout> | undefined;
function agendarEnvio() {
  clearTimeout(espera);
  espera = setTimeout(() => void sincronizarAgora(), 1500);
}

// ---------- edição ----------

function salvarVarios(itens: { tipo: TipoRegistro; id: string; dados: unknown; excluido?: boolean }[]) {
  const agora = Date.now();
  const registros = { ...estado.registros };
  const pendentes = new Set(estado.pendentes);
  const novos = itens.map(({ tipo, id, dados, excluido = false }): Registro => {
    const k = chaveDe({ tipo, id });
    const r = { tipo, id, dados, excluido, atualizadoEm: proximaMarca(registros[k], agora) };
    registros[k] = r;
    pendentes.add(k);
    return r;
  });
  mudar({ registros, pendentes });
  guardar(novos, pendentes);
  agendarEnvio();
}

export const salvarTreino = (t: Treino) => salvarVarios([{ tipo: 'treino', id: t.id, dados: t }]);
export const excluirTreino = (t: Treino) => salvarVarios([{ tipo: 'treino', id: t.id, dados: t, excluido: true }]);
export const salvarExercicio = (e: Exercicio) => salvarVarios([{ tipo: 'exercicio', id: e.id, dados: e }]);

export const salvarPlano = (p: Plano) => salvarVarios([{ tipo: 'plano', id: p.id, dados: p }]);

/** O anterior não muda: deixa de ser o ativo só porque este foi ativado depois. */
export const ativarPlano = (p: Plano) => salvarPlano({ ...p, ativadoEm: Math.max(Date.now(), ...planosDe(estado.registros).map((x) => (x.ativadoEm ?? 0) + 1)) });

/** Tira da lista o plano e os treinos dele. As execuções continuam na evolução. */
export const excluirPlano = (p: Plano) =>
  salvarVarios([
    { tipo: 'plano', id: p.id, dados: p, excluido: true },
    ...treinosDoPlano(treinosDe(estado.registros), p.id).map((t) => ({ tipo: 'treino' as const, id: t.id, dados: t, excluido: true })),
  ]);

/** Grava de uma vez o plano com seus treinos e os exercícios que mudaram. */
export const salvarPlanoCompleto = (plano: Plano, treinos: Treino[], exercicios: Exercicio[] = []) =>
  salvarVarios([
    { tipo: 'plano', id: plano.id, dados: plano },
    ...exercicios.map((e) => ({ tipo: 'exercicio' as const, id: e.id, dados: e })),
    ...treinos.map((t) => ({ tipo: 'treino' as const, id: t.id, dados: t })),
  ]);

export function salvarSessao(sessao: Sessao, treino: Treino | null) {
  salvarVarios([
    { tipo: 'sessao', id: sessao.id, dados: sessao },
    ...(treino ? [{ tipo: 'treino' as const, id: treino.id, dados: treino }] : []),
  ]);
}

/** O treino em andamento fica só neste aparelho, mas sobrevive se o app fechar. */
export function mudarAtivo(f: TreinoAtivo | null | ((a: TreinoAtivo) => TreinoAtivo)) {
  const ativo = typeof f === 'function' ? (estado.ativo ? f(estado.ativo) : null) : f;
  const u = estado.usuario;
  if (!u || ativo === estado.ativo) return;
  mudar({ ativo });
  const k = `${prefixo(u.id)}ativo`;
  void gravar(() => (ativo ? AsyncStorage.setItem(k, JSON.stringify(ativo)) : AsyncStorage.removeItem(k)));
}

// ---------- leitura ----------

const listar = <T,>(registros: Registros, tipo: TipoRegistro) =>
  Object.values(registros)
    .filter((r) => r.tipo === tipo && !r.excluido)
    .map((r) => r.dados as T);

export const treinosDe = (r: Registros) => listar<Treino>(r, 'treino').sort((a, b) => a.ordem - b.ordem);
export const sessoesDe = (r: Registros) => listar<Sessao>(r, 'sessao').sort((a, b) => b.fim - a.fim);

export const planosDe = (r: Registros) =>
  completarPlanos(listar<Plano>(r, 'plano'), treinosDe(r)).sort((a, b) => (b.ativadoEm ?? Infinity) - (a.ativadoEm ?? Infinity));

/** Catálogo com as mudanças da pessoa por cima, mais os exercícios que ela criou. */
export function exerciciosDe(r: Registros): Map<string, Exercicio> {
  return new Map([...CATALOGO, ...listar<Exercicio>(r, 'exercicio')].map((e) => [e.id, e]));
}

export function lerDados(registros: Registros) {
  const exercicios = exerciciosDe(registros);
  const exercicio = (id: string): Exercicio =>
    exercicios.get(id) ?? {
      id,
      nome: 'Exercício removido',
      grupo: 'Outros',
      tipo: '',
      unidade: 'reps',
      porLado: false,
      barraKg: 0,
      ajustes: [],
      descricao: '',
    };
  const treinos = treinosDe(registros);
  const planos = planosDe(registros);
  const plano = planoAtivo(planos);
  return {
    planos,
    /** O plano ativo. */
    plano,
    /** Treinos de todos os planos. Os do plano ativo estão em `treinosAtivos`. */
    treinos,
    treinosAtivos: plano ? treinosDoPlano(treinos, plano.id) : [],
    sessoes: sessoesDe(registros),
    exercicios,
    exercicio,
  };
}

export function useDados() {
  const registros = useLoja((e) => e.registros);
  return useMemo(() => lerDados(registros), [registros]);
}
