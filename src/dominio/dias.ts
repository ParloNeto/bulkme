/**
 * Um dia do calendário, "AAAA-MM-DD", sem hora nem fuso. Períodos e calendário usam este tipo:
 * só `diaDe` olha o fuso do aparelho, e as contas nunca erram com horário de verão.
 */
export type Dia = string;

export const DIAS_DA_SEMANA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'] as const;

const DIA_MS = 86_400_000;
const p = (n: number, casas = 2) => String(n).padStart(casas, '0');
const emUtc = (dia: Dia) => Date.parse(`${dia}T00:00:00Z`);
const deUtc = (ms: number): Dia => new Date(ms).toISOString().slice(0, 10);

/** O dia em que o instante cai, no fuso do aparelho. */
export function diaDe(ms: number): Dia {
  const d = new Date(ms);
  return `${p(d.getFullYear(), 4)}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const somarDias = (dia: Dia, n: number): Dia => deUtc(emUtc(dia) + n * DIA_MS);
export const diasEntre = (de: Dia, ate: Dia) => Math.round((emUtc(ate) - emUtc(de)) / DIA_MS);

/** 0 é segunda-feira, 6 é domingo. */
export const indiceNaSemana = (dia: Dia) => (new Date(emUtc(dia)).getUTCDay() + 6) % 7;

/** Os sete dias, de segunda a domingo, da semana que contém `dia`. */
export function semanaDe(dia: Dia): Dia[] {
  const segunda = somarDias(dia, -indiceNaSemana(dia));
  return DIAS_DA_SEMANA.map((_, i) => somarDias(segunda, i));
}

/** Quanto falta para o dia virar no fuso do aparelho. */
export function msAteAmanha(agora: number): number {
  const d = new Date(agora);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - agora;
}

export const formatarDia = (dia: Dia) => dia.split('-').reverse().join('/');

/** Lê "25/12/2026". Devolve null se o texto não é uma data que existe. */
export function lerDia(texto: string): Dia | null {
  const partes = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto.trim());
  if (!partes) return null;
  const dia = `${partes[3]}-${p(Number(partes[2]))}-${p(Number(partes[1]))}`;
  const ms = emUtc(dia);
  return Number.isFinite(ms) && deUtc(ms) === dia ? dia : null;
}

/** Põe as barras enquanto a pessoa digita só números. */
export function mascararDia(texto: string): string {
  const n = texto.replace(/\D/g, '').slice(0, 8);
  return [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('/');
}
