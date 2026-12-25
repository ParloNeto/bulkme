import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { formatarNumero, resumirSeries } from '../dominio/carga';
import type { Sessao } from '../dominio/tipos';
import { formatarTempo, resumoDaSessao, seriesFeitas } from '../dominio/treino';
import { estilos, Txt } from './base';
import { dataCurta, horarioDe } from './datas';
import { cor } from './tema';

/** Treinos feitos. Tocar em um mostra os exercícios e as séries. */
export function ListaExecucoes({ sessoes, comPlano }: { sessoes: Sessao[]; comPlano?: boolean }) {
  const [aberta, setAberta] = useState<string | null>(null);
  return sessoes.map((s) => {
    const on = aberta === s.id;
    const r = resumoDaSessao(s, []);
    return (
      <View key={s.id} style={[estilos.linha, { paddingVertical: 12 }]}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => setAberta(on ? null : s.id)} style={{ minHeight: 44 }}>
          <Txt peso="forte" tam={18}>
            {s.treinoNome}
          </Txt>
          <Txt c={cor.apoio}>
            {dataCurta(s.inicio)}, {horarioDe(s)}
          </Txt>
          <Txt c={cor.apoio}>
            {formatarTempo(r.duracaoMs)}, {r.series === 1 ? '1 série' : `${r.series} séries`}, {formatarNumero(Math.round(r.volume))} kg
          </Txt>
          {comPlano && s.planoNome && (
            <Txt tam={15} c={cor.apoio}>
              Plano {s.planoNome}
              {s.divisao ? `, divisão ${s.divisao}` : ''}
            </Txt>
          )}
        </Pressable>
        {on &&
          s.itens
            .filter((i) => i.series.some((x) => x.feita))
            .map((i) => (
              <View key={i.itemId} style={{ paddingTop: 10 }}>
                <Txt peso="medio">{i.nome}</Txt>
                <Txt tam={15} c={cor.apoio}>
                  {resumirSeries(seriesFeitas(i), i, i.unidade)}
                </Txt>
              </View>
            ))}
      </View>
    );
  });
}
