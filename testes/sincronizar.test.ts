import { describe, expect, it } from 'vitest';
import { chaveDe, mesclar, proximaMarca, type Registro, type Registros } from '../src/dados/registros';
import { sincronizar, type Cofre, type Nuvem } from '../src/dados/sincronizar';

const reg = (id: string, atualizadoEm: number, dados: unknown = {}): Registro => ({ tipo: 'treino', id, dados, atualizadoEm, excluido: false });

function servidor() {
  const linhas = new Map<string, Registro & { em: number }>();
  let relogio = Date.parse('2026-12-24T00:00:00Z');
  const nuvem: Nuvem = {
    async enviar(rs) {
      for (const r of rs) {
        const v = linhas.get(chaveDe(r));
        if (!v || r.atualizadoEm > v.atualizadoEm) linhas.set(chaveDe(r), { ...r, em: (relogio += 1000) });
      }
    },
    async receber(desde, pular, limite) {
      const t = [...linhas.values()].filter((l) => !desde || l.em >= Date.parse(desde)).sort((a, b) => a.em - b.em).slice(pular, pular + limite);
      return { registros: t.map(({ em: _em, ...r }) => r), ultimaMarca: t.length ? new Date(t[t.length - 1].em).toISOString() : null };
    },
  };
  return { nuvem, linhas };
}

function aparelho() {
  const locais: Registros = {};
  const pendentes = new Set<string>();
  let marca: string | null = null;
  const cofre: Cofre = {
    pendentes: () => [...pendentes].map((k) => locais[k]),
    confirmar: (rs) => rs.forEach((r) => locais[chaveDe(r)].atualizadoEm === r.atualizadoEm && pendentes.delete(chaveDe(r))),
    aplicar: (rs) => mesclar(locais, rs).forEach((r) => { locais[chaveDe(r)] = r; pendentes.delete(chaveDe(r)); }),
    marca: () => marca,
    salvarMarca: (m) => { marca = m; },
  };
  return { cofre, locais, pendentes, editar: (r: Registro) => { locais[chaveDe(r)] = r; pendentes.add(chaveDe(r)); } };
}

describe('sincronizar', () => {
  it('leva do celular para o computador, em várias páginas', async () => {
    const s = servidor(), cel = aparelho(), pc = aparelho();
    for (let i = 0; i < 450; i++) cel.editar(reg(`t${i}`, 10 + i));
    await sincronizar(cel.cofre, s.nuvem);
    await sincronizar(pc.cofre, s.nuvem);
    expect(cel.pendentes.size).toBe(0);
    expect(Object.keys(pc.locais)).toHaveLength(450);
  });
  it('no conflito, vence a edição mais recente nos dois aparelhos', async () => {
    const s = servidor(), cel = aparelho(), pc = aparelho();
    cel.editar(reg('t', 200, 'nova'));
    pc.editar(reg('t', 100, 'velha'));
    await sincronizar(cel.cofre, s.nuvem);
    await sincronizar(pc.cofre, s.nuvem);
    await sincronizar(cel.cofre, s.nuvem);
    expect([cel.locais['treino:t'].dados, pc.locais['treino:t'].dados]).toEqual(['nova', 'nova']);
  });
  it('sem rede, mantém o que falta enviar', async () => {
    const cel = aparelho();
    cel.editar(reg('t', 1));
    await expect(sincronizar(cel.cofre, { enviar: async () => { throw new Error('sem rede'); }, receber: async () => ({ registros: [], ultimaMarca: null }) })).rejects.toThrow('sem rede');
    expect(cel.pendentes.size).toBe(1);
  });
  it('a nova edição sempre vence a anterior', () => {
    expect(proximaMarca(reg('t', 500), 100)).toBe(501);
    expect(proximaMarca(undefined, 100)).toBe(100);
  });
});
