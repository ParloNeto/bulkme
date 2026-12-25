import { diaDe } from '../dominio/dias';
import { copiarTreinos, fimPorSemanas, letraDaDivisao, novasDivisoes, planoDoTreino, rascunho, treinosDoPlano } from '../dominio/plano';
import type { Exercicio, Plano, Treino } from '../dominio/tipos';
import { iniciarTreino } from '../dominio/treino';
import { excluirTreino, lerDados, lerLoja, mudarAtivo, novoId, salvarPlanoCompleto } from './loja';

const planoNovo = (nome: string): Plano => {
  const inicio = diaDe(Date.now());
  return { id: novoId(), nome, objetivo: '', inicio, fim: fimPorSemanas(inicio, 4), semana: null, ativadoEm: null };
};

/** Abre o rascunho que já existe ou começa outro. Só vira o plano ativo ao ser ativado. */
export function comecarPlano(): string {
  const aberto = rascunho(lerDados(lerLoja().registros).planos);
  if (aberto) return aberto.id;
  const plano = planoNovo('');
  salvarPlanoCompleto(plano, novasDivisoes(plano.id, 0, 3, novoId));
  return plano.id;
}

/** Cria um rascunho com os treinos da ficha. */
export function planoDaFicha(treinos: Treino[], exercicios: Exercicio[]): string {
  const plano = planoNovo('Ficha importada');
  salvarPlanoCompleto(plano, treinos.map((t) => ({ ...t, planoId: plano.id })), exercicios);
  return plano.id;
}

/** Troca os treinos vazios do rascunho por uma cópia dos treinos de outro plano. */
export function copiarDivisoes(destino: Plano, origem: Plano) {
  const { treinos } = lerDados(lerLoja().registros);
  treinosDoPlano(treinos, destino.id).forEach(excluirTreino);
  salvarPlanoCompleto({ ...destino, semana: null }, copiarTreinos(treinosDoPlano(treinos, origem.id), destino.id, novoId));
}

/** Começa o treino, se não houver outro em andamento. Serve para qualquer plano, ativo ou não. */
export function comecarTreino(treino: Treino) {
  if (lerLoja().ativo) return;
  const { planos, treinos, exercicio } = lerDados(lerLoja().registros);
  const planoId = planoDoTreino(treino);
  const divisao = letraDaDivisao(treinosDoPlano(treinos, planoId).findIndex((t) => t.id === treino.id));
  const planoNome = planos.find((p) => p.id === planoId)?.nome;
  mudarAtivo(iniciarTreino(novoId(), treino, exercicio, Date.now(), { planoId, planoNome, divisao }));
}
