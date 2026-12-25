import { formatarDia, type Dia } from '../dominio/dias';
import { duracaoEmSemanas, nomeDoObjetivo, semanaDoPlano, venceu } from '../dominio/plano';
import type { Plano } from '../dominio/tipos';

export const nomeDoPlano = (p: Plano) => p.nome.trim() || 'Plano sem nome';
const semanas = (n: number) => (n === 1 ? '1 semana' : `${n} semanas`);

export function periodoDoPlano(p: Plano): string {
  if (!p.inicio || !p.fim) return 'Período não definido';
  return `${formatarDia(p.inicio)} a ${formatarDia(p.fim)}, ${semanas(duracaoEmSemanas(p) ?? 0)}`;
}

/** Onde o plano está hoje: "Semana 2 de 4, até 21/01/2027". */
export function andamentoDoPlano(p: Plano, hoje: Dia): string {
  if (!p.inicio || !p.fim) return 'Período não definido';
  if (venceu(p, hoje)) return `Período encerrado em ${formatarDia(p.fim)}`;
  const s = semanaDoPlano(p, hoje);
  return s ? `Semana ${s.atual} de ${s.total}, até ${formatarDia(p.fim)}` : `Começa em ${formatarDia(p.inicio)}`;
}

export const objetivoDoPlano = (p: Plano) => nomeDoObjetivo(p.objetivo) || 'Objetivo não definido';
