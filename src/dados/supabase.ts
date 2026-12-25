import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import type { Registro, TipoRegistro } from './registros';
import type { Nuvem } from './sincronizar';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !chave) throw new Error('Faltam EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY no .env');

export const supabase = createClient(url, chave, {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

type Linha = {
  tipo: TipoRegistro;
  id: string;
  dados: unknown;
  atualizado_em: number;
  excluido: boolean;
  servidor_em: string;
};

export const nuvem: Nuvem = {
  async enviar(registros: Registro[]) {
    const { error } = await supabase.rpc('salvar_registros', {
      itens: registros.map((r) => ({
        tipo: r.tipo,
        id: r.id,
        dados: r.dados,
        atualizado_em: r.atualizadoEm,
        excluido: r.excluido,
      })),
    });
    if (error) throw error;
  },
  async receber(desde, pular, limite) {
    let consulta = supabase
      .from('registros')
      .select('tipo, id, dados, atualizado_em, excluido, servidor_em')
      .order('servidor_em')
      .order('tipo')
      .order('id')
      .range(pular, pular + limite - 1);
    if (desde) consulta = consulta.gte('servidor_em', desde);
    const { data, error } = await consulta.returns<Linha[]>();
    if (error) throw error;
    return {
      registros: data.map((l) => ({
        tipo: l.tipo,
        id: l.id,
        dados: l.dados,
        atualizadoEm: l.atualizado_em,
        excluido: l.excluido,
      })),
      ultimaMarca: data.length ? data[data.length - 1].servidor_em : null,
    };
  },
};
