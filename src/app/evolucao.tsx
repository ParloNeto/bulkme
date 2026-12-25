import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useDados } from '../dados/loja';
import { formatarNumero, resumirSeries } from '../dominio/carga';
import { formatarTempo, resumoDaSessao, seriesFeitas } from '../dominio/treino';
import { estilos, Tela, Titulo, Txt } from '../ui/base';
import { dataCurta } from '../ui/datas';
import { cor } from '../ui/tema';

export default function Evolucao() {
  const { sessoes } = useDados();
  const [aberta, setAberta] = useState<string | null>(null);
  return (
    <Tela>
      <Titulo>Evolução</Titulo>
      <Txt c={cor.apoio} style={{ marginBottom: 16 }}>
        {sessoes.length ? 'Seus treinos feitos. Os gráficos por aparelho e por músculo chegam em breve.' : 'Os treinos que você finalizar aparecem aqui.'}
      </Txt>
      {sessoes.map((s) => {
        const on = aberta === s.id;
        const r = resumoDaSessao(s, []);
        return (
          <View key={s.id} style={[estilos.linha, { paddingVertical: 12 }]}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => setAberta(on ? null : s.id)} style={{ minHeight: 44 }}>
              <Txt peso="forte" tam={18}>
                {s.treinoNome}
              </Txt>
              <Txt c={cor.apoio}>
                {dataCurta(s.fim)}, {formatarTempo(r.duracaoMs)}, {r.series === 1 ? '1 série' : `${r.series} séries`}, {formatarNumero(Math.round(r.volume))} kg
              </Txt>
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
      })}
    </Tela>
  );
}
