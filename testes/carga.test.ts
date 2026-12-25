import { describe, expect, it } from 'vitest';
import { cargaMaxima, cargaTotal, explicarTotal, formatarNumero, lerNumero, resumirSeries, volume } from '../src/dominio/carga';

const s = (kg: number, reps: number, aquecimento = false) => ({ kg, reps, aquecimento });
const simples = { porLado: false, barraKg: 0 };
const supino = { porLado: true, barraKg: 20 };
const leg = { porLado: true, barraKg: 0 };

describe('carga', () => {
  it('soma a barra e os dois lados', () => {
    expect(cargaTotal(30, supino)).toBe(80);
    expect(explicarTotal(30, supino)).toBe('barra de 20 + 2 x 30 = 80 kg');
  });
  it('leg press soma os lados sem barra e halter fica por braço', () => {
    expect(cargaTotal(85, leg)).toBe(170);
    expect(explicarTotal(85, leg)).toBe('2 x 85 = 170 kg');
    expect(cargaTotal(14, simples)).toBe(14);
  });
  it('lê vírgula e ponto', () => {
    expect(lerNumero('22,5')).toBe(22.5);
    expect(lerNumero('22.5')).toBe(22.5);
    expect(lerNumero('')).toBe(0);
    expect(formatarNumero(1234.5)).toBe('1.234,5');
  });
  it('ignora aquecimento na máxima e no volume', () => {
    const series = [s(100, 20, true), s(40, 12), s(50, 8)];
    expect(cargaMaxima(series, simples)).toBe(50);
    expect(volume(series, simples)).toBe(880);
  });
});

describe('resumirSeries', () => {
  const r = (x: ReturnType<typeof s>[], m = simples, u: 'reps' | 'segundos' = 'reps') =>
    resumirSeries(x, m, u).replaceAll('\u00a0', ' ');
  it('mostra a progressão da última série', () => {
    expect(r([s(40, 12), s(40, 12), s(40, 12), s(50, 8)])).toBe('3 x 12 com 40 kg, 1 x 8 com 50 kg');
  });
  it('mostra pirâmide e aquecimento', () => {
    expect(r([s(0, 20, true), s(22.5, 12), s(25, 10), s(26, 8)])).toBe('1 x 20 de aquecimento, 12-10-8 com 22,5-25-26 kg');
  });
  it('mostra o total quando conta por lado, e segundos', () => {
    expect(r([s(30, 8), s(30, 8)], supino)).toBe('2 x 8 com 80 kg');
    expect(r([s(0, 30)], simples, 'segundos')).toBe('1 x 30 s');
  });
});
