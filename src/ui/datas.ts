const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const p = (n: number) => String(n).padStart(2, '0');

const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** "hoje", "ontem" ou "sexta, 18/12". Mostra o ano quando não é o atual. */
export function dataCurta(ms: number, agora = Date.now()): string {
  const d = new Date(ms);
  const hoje = new Date(agora);
  const dias = Math.round((dia(hoje) - dia(d)) / 86_400_000);
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'ontem';
  const ano = d.getFullYear() === hoje.getFullYear() ? '' : `/${d.getFullYear()}`;
  return `${SEMANA[d.getDay()]}, ${p(d.getDate())}/${p(d.getMonth() + 1)}${ano}`;
}

const hora = (ms: number) => `${p(new Date(ms).getHours())}:${p(new Date(ms).getMinutes())}`;

/** "das 18:02 às 19:10" */
export const horarioDe = (s: { inicio: number; fim: number }) => `das ${hora(s.inicio)} às ${hora(s.fim)}`;
