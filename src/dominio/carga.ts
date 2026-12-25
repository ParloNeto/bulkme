import type { ModoCarga, Serie } from './tipos';

export function formatarNumero(n: number): string {
  const arredondado = Math.round(n * 100) / 100;
  const [inteiro, decimal] = String(Math.abs(arredondado)).split('.');
  const milhar = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (arredondado < 0 ? '-' : '') + milhar + (decimal ? ',' + decimal : '');
}

/** Aceita "22,5" e "22.5". Texto vazio ou inválido vale zero. */
export function lerNumero(texto: string): number {
  const n = Number.parseFloat(texto.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function cargaTotal(kg: number, modo: ModoCarga): number {
  return modo.porLado ? modo.barraKg + 2 * kg : kg;
}

export function explicarTotal(kg: number, modo: ModoCarga): string {
  if (!modo.porLado) return '';
  const barra = modo.barraKg > 0 ? `barra de ${formatarNumero(modo.barraKg)} + ` : '';
  return `${barra}2 x ${formatarNumero(kg)} = ${formatarNumero(cargaTotal(kg, modo))} kg`;
}

export function passoDeCarga(kg: number, modo: ModoCarga): number {
  if (modo.porLado) return 2.5;
  return kg >= 100 ? 5 : kg >= 30 ? 2.5 : 1;
}

/** Séries de aquecimento não contam para a carga máxima nem para o volume. */
export function cargaMaxima(series: Serie[], modo: ModoCarga): number {
  return Math.max(0, ...series.filter((s) => !s.aquecimento).map((s) => cargaTotal(s.kg, modo)));
}

export function volume(series: Serie[], modo: ModoCarga): number {
  return series.filter((s) => !s.aquecimento).reduce((t, s) => t + cargaTotal(s.kg, modo) * s.reps, 0);
}

/**
 * Resume as séries como numa ficha: "3 x 12 com 40 kg, 1 x 8 com 50 kg".
 * A partir de três cargas ou repetições diferentes, usa "12-10-8 com 30-35-40 kg".
 */
export function resumirSeries(series: Serie[], modo: ModoCarga, unidade: 'reps' | 'segundos' = 'reps'): string {
  const s = unidade === 'segundos' ? ' s' : '';
  const kg = (x: Serie) => formatarNumero(cargaTotal(x.kg, modo));
  const temCarga = (x: Serie) => cargaTotal(x.kg, modo) > 0;
  const agrupar = (lista: Serie[]) => {
    const grupos: (Serie & { vezes: number })[] = [];
    for (const x of lista) {
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo.kg === x.kg && ultimo.reps === x.reps) ultimo.vezes++;
      else grupos.push({ ...x, vezes: 1 });
    }
    return grupos;
  };
  const aquecimento = agrupar(series.filter((x) => x.aquecimento)).map(
    (g) => `${g.vezes} x ${g.reps}${s} de aquecimento${g.kg > 0 ? ` com ${kg(g)}\u00a0kg` : ''}`,
  );
  const validas = series.filter((x) => !x.aquecimento);
  const grupos = agrupar(validas);
  const normais =
    grupos.length > 2
      ? [
          validas.map((x) => x.reps).join('-') +
            s +
            (validas.some(temCarga) ? ` com ${validas.map(kg).join('-')}\u00a0kg` : ''),
        ]
      : grupos.map((g) => `${g.vezes} x ${g.reps}${s}${temCarga(g) ? ` com ${kg(g)}\u00a0kg` : ''}`);
  return [...aquecimento, ...normais].join(', ');
}
