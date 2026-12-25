import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mudarAtivo, salvarSessao, useDados, useLoja } from '../dados/loja';
import { formatarNumero } from '../dominio/carga';
import { atualizarFicha, finalizar, formatarTempo, resumoDaSessao } from '../dominio/treino';
import { Botao, Confirmar, estilos, Horizonte, LinkTexto, Numero, Titulo, Txt } from '../ui/base';
import { cor } from '../ui/tema';

export default function Resumo() {
  const ativo = useLoja((e) => e.ativo);
  const { sessoes, treinos } = useDados();
  const borda = useSafeAreaInsets();
  const [descartando, setDescartando] = useState(false);
  const semTreino = !ativo;
  useEffect(() => {
    if (semTreino) router.replace('/');
  }, [semTreino]);
  if (!ativo) return <View style={{ flex: 1, backgroundColor: cor.noite }} />;

  const sessao = finalizar(ativo, ativo.inicio);
  const r = resumoDaSessao(sessao, sessoes);
  const temSerie = sessao.itens.some((i) => i.series.some((s) => s.feita));

  const salvar = () => {
    const treino = treinos.find((t) => t.id === sessao.treinoId);
    salvarSessao(sessao, treino ? atualizarFicha(treino, sessao) : null);
    mudarAtivo(null);
  };
  const retomar = () => {
    mudarAtivo((a) => ({ ...a, fim: null }));
    router.replace('/agora');
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: cor.noite }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 560, flexGrow: 1 }}>
        <Horizonte />
        <View style={{ flexGrow: 1, padding: 20, paddingBottom: 20 + borda.bottom, gap: 16 }}>
          <Titulo>Treino finalizado</Titulo>
          <View>
            <Txt>Duração</Txt>
            <Numero tam={64}>{formatarTempo(r.duracaoMs)}</Numero>
          </View>
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <View style={{ flex: 1 }}>
              <Txt>Séries feitas</Txt>
              <Numero tam={32} c={cor.creme}>
                {r.series}
              </Numero>
            </View>
            <View style={{ flex: 1 }}>
              <Txt>Peso total movido</Txt>
              <Numero tam={32} c={cor.creme}>
                {formatarNumero(Math.round(r.volume))} kg
              </Numero>
            </View>
          </View>
          {r.subiram.length > 0 && (
            <View>
              <Txt peso="forte" tam={18} style={{ marginBottom: 6 }}>
                Cargas que subiram
              </Txt>
              {r.subiram.map((s) => (
                <View key={s.nome} style={[estilos.linha, { paddingVertical: 10 }]}>
                  <Txt>
                    {s.nome}: de {formatarNumero(s.de)} para {formatarNumero(s.para)} kg
                  </Txt>
                </View>
              ))}
            </View>
          )}
          <View style={{ flexGrow: 1 }} />
          {!temSerie && <Txt c={cor.apoio}>Nenhuma série marcada como feita. Volte ao treino para marcar ou descarte.</Txt>}
          <Botao texto="Salvar treino" alto desligado={!temSerie} onPress={salvar} />
          <Botao texto="Voltar ao treino" variante="contorno" onPress={retomar} />
          <LinkTexto texto="Descartar este treino" c={cor.apoio} style={{ alignSelf: 'center' }} onPress={() => setDescartando(true)} />
        </View>
      </View>
      <Confirmar
        aberto={descartando}
        titulo="Descartar treino?"
        texto="As séries deste treino não serão salvas."
        acao="Descartar"
        onNao={() => setDescartando(false)}
        onSim={() => {
          setDescartando(false);
          mudarAtivo(null);
        }}
      />
    </ScrollView>
  );
}
