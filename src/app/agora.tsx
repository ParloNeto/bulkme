import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Vibration, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mudarAtivo, useDados, useLoja } from '../dados/loja';
import { explicarTotal, resumirSeries } from '../dominio/carga';
import type { TreinoAtivo } from '../dominio/tipos';
import { ajustarDescanso, alternarSerie, formatarTempo, iniciarDescanso, mudarSeries, rodada, seriesFeitas, ultimaVez } from '../dominio/treino';
import { Botao, Degrade, estilos, Numero, Opcoes, Titulo, Txt, useAgora } from '../ui/base';
import { EditorSeries } from '../ui/EditorSeries';
import { MiniaturaQueAbre } from '../ui/ImagemExercicio';
import { cor } from '../ui/tema';

const PRESETS = [30, 45, 60, 90].map((v) => ({ v, texto: `${v} s` }));

export default function Agora() {
  const ativo = useLoja((e) => e.ativo);
  const semTreino = !ativo;
  useEffect(() => {
    if (semTreino) router.replace('/');
  }, [semTreino]);
  return ativo ? <Execucao ativo={ativo} /> : <View style={{ flex: 1, backgroundColor: cor.noite }} />;
}

function Execucao({ ativo }: { ativo: TreinoAtivo }) {
  const { exercicio, sessoes } = useDados();
  const borda = useSafeAreaInsets();
  const agora = useAgora(true);
  const [acabou, setAcabou] = useState(false);
  const rolagem = useRef<ScrollViewInstance>(null);
  const i = Math.min(ativo.atual, ativo.itens.length - 1);
  const item = ativo.itens[i];
  const { descanso } = ativo;

  useEffect(() => {
    if (!descanso || agora < descanso.fim) return;
    mudarAtivo((a) => ({ ...a, descanso: null }));
    setAcabou(true);
    if (Platform.OS !== 'web') Vibration.vibrate([0, 300, 150, 300]);
  }, [agora, descanso]);
  useEffect(() => {
    rolagem.current?.scrollTo({ y: 0, animated: false });
  }, [i]);

  const [inicio, fim] = rodada(ativo.itens, i);
  const e = exercicio(item.exercicioId);
  const antes = ultimaVez(sessoes, item.exercicioId);
  const ajustes = e.ajustes.filter((a) => a.nome || a.valor);
  const proximaSerie = item.series.find((s) => !s.feita) ?? item.series[item.series.length - 1];
  const ultimo = i === ativo.itens.length - 1;

  const descansar = (s: number) => {
    setAcabou(false);
    mudarAtivo((a) => iniciarDescanso(a, s, Date.now()));
  };
  const ir = (d: number) => mudarAtivo((a) => ({ ...a, atual: i + d }));
  const finalizar = () => {
    mudarAtivo((a) => ({ ...a, fim: Date.now(), descanso: null }));
    router.replace('/resumo');
  };
  const minimizar = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={{ flex: 1, backgroundColor: cor.noite }}>
      <View style={{ backgroundColor: cor.cartao, paddingTop: borda.top }}>
        <View style={[locais.faixa, { paddingTop: 12, paddingBottom: 14, gap: 12 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View>
              <Txt tam={14}>Tempo de treino</Txt>
              <Numero tam={36}>{formatarTempo(agora - ativo.inicio)}</Numero>
            </View>
            <View style={{ flexDirection: 'row' }}>
              <Botao texto="Minimizar" variante="nenhum" onPress={minimizar} />
              <Botao texto="Finalizar" variante="claro" onPress={finalizar} />
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {ativo.itens.map((x, k) => (
              <Pressable key={x.itemId} accessibilityRole="button" accessibilityLabel={`Ir para ${x.nome}`} onPress={() => mudarAtivo((a) => ({ ...a, atual: k }))} hitSlop={{ top: 12, bottom: 12 }} style={{ flex: 1 }}>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: x.series.every((s) => s.feita) ? cor.sol : k === i ? cor.creme : '#6B5187' }} />
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      <ScrollView ref={rolagem} keyboardShouldPersistTaps="handled" contentContainerStyle={[locais.faixa, { paddingVertical: 16 }]}>
        <Txt tam={15} c={cor.apoio}>
          Exercício {i + 1} de {ativo.itens.length}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Titulo tam={29}>{item.nome}</Titulo>
            <Txt c={cor.apoio}>
              {item.grupo}
              {item.meta ? `, meta de ${item.meta}` : ''}
            </Txt>
          </View>
          <MiniaturaQueAbre key={e.id} exercicio={e} tam={96} />
        </View>
        {antes && (
          <Txt style={{ marginTop: 6 }}>
            <Txt peso="forte">Última vez: </Txt>
            {resumirSeries(seriesFeitas(antes.item), antes.item, antes.item.unidade)}
          </Txt>
        )}
        {fim > inicio && (
          <View style={[estilos.cartao, { borderWidth: 1, borderColor: cor.laranja, marginTop: 10 }]}>
            <Txt>
              <Txt peso="forte" c={cor.laranja}>
                Combinado:{' '}
              </Txt>
              {i - inicio + 1} de {fim - inicio + 1}
              {i < fim ? `, depois ${ativo.itens[i + 1].nome}` : ', último da rodada'}
            </Txt>
          </View>
        )}
        <Pressable accessibilityRole="button" accessibilityLabel="Editar ajustes e descrição" onPress={() => router.push({ pathname: '/exercicio/[id]', params: { id: e.id } })} style={[estilos.cartao, { marginVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
          <View style={{ flex: 1 }}>
            <Txt>
              <Txt peso="forte">Ajustes: </Txt>
              {ajustes.length ? ajustes.map((a) => `${a.nome.toLowerCase()} ${a.valor}`.trim()).join(', ') : 'nenhum'}
            </Txt>
            {!!e.descricao && (
              <Txt tam={15} c={cor.apoio}>
                {e.descricao}
              </Txt>
            )}
          </View>
          <Txt peso="forte" c={cor.sol}>
            Editar
          </Txt>
        </Pressable>
        <EditorSeries
          key={item.itemId}
          series={item.series}
          modo={item}
          unidade={item.unidade}
          onMudar={(series) => mudarAtivo((a) => mudarSeries(a, i, series))}
          onMarcar={(s) => {
            setAcabou(false);
            mudarAtivo((a) => alternarSerie(a, i, s, Date.now()));
          }}
        />
        {item.porLado && (
          <Txt style={{ marginTop: 8 }}>
            <Txt peso="forte" c={cor.sol}>
              Total da série:{' '}
            </Txt>
            {explicarTotal(proximaSerie.kg, item)}
          </Txt>
        )}
      </ScrollView>

      {descanso ? (
        <Degrade style={{ paddingBottom: borda.bottom }}>
          <View style={[locais.faixa, { paddingVertical: 12, gap: 10 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View>
                <Txt tam={14} peso="forte" c={cor.noite}>
                  Descanso
                </Txt>
                <Numero tam={44} c={cor.noite} accessibilityRole="timer">
                  {formatarTempo(descanso.fim - agora + 999)}
                </Numero>
              </View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Botao texto="−15 s" variante="claro" style={locais.curto} onPress={() => mudarAtivo((a) => ajustarDescanso(a, -15))} />
                <Botao texto="+15 s" variante="claro" style={locais.curto} onPress={() => mudarAtivo((a) => ajustarDescanso(a, 15))} />
                <Botao texto="Pular" variante="escuro" style={locais.curto} onPress={() => mudarAtivo((a) => ({ ...a, descanso: null }))} />
              </View>
            </View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(27,11,46,0.3)' }}>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: cor.noite, width: `${Math.max(0, Math.min(100, ((descanso.fim - agora) / descanso.totalMs) * 100))}%` }} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Botao texto="Anterior" variante="contornoEscuro" desligado={i === 0} style={{ flex: 1 }} onPress={() => ir(-1)} />
              <Botao texto={ultimo ? 'Finalizar' : 'Próximo'} style={{ flex: 1 }} onPress={ultimo ? finalizar : () => ir(1)} />
            </View>
          </View>
        </Degrade>
      ) : (
        <View style={{ backgroundColor: cor.cartao, paddingBottom: borda.bottom }}>
          <View style={[locais.faixa, { paddingVertical: 12, gap: 10 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Txt peso="forte">Descanso</Txt>
              <Opcoes
                rotulo="Descanso"
                valor={item.descansoS}
                opcoes={PRESETS}
                onMudar={(s) => mudarAtivo((a) => ({ ...a, itens: a.itens.map((x, k) => (k === i ? { ...x, descansoS: s } : x)) }))}
              />
            </View>
            <Botao texto="Iniciar descanso" variante="especial" onPress={() => descansar(item.descansoS || 60)} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Botao texto="Anterior" variante="contorno" desligado={i === 0} style={{ flex: 1 }} onPress={() => ir(-1)} />
              <Botao texto={ultimo ? 'Finalizar' : 'Próximo'} style={{ flex: 1 }} onPress={ultimo ? finalizar : () => ir(1)} />
            </View>
          </View>
        </View>
      )}

      {acabou && (
        <View accessibilityRole="alert" style={[locais.aviso, { top: borda.top + 12 }]}>
          <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: cor.rosa }} />
          <View style={{ flex: 1 }}>
            <Txt peso="forte" c={cor.noite}>
              Descanso terminado
            </Txt>
            <Txt c={cor.noite}>Hora da próxima série.</Txt>
          </View>
          <Botao texto="Ok" variante="escuro" onPress={() => setAcabou(false)} />
        </View>
      )}
    </View>
  );
}

const locais = StyleSheet.create({
  faixa: { width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: 20 },
  curto: { paddingHorizontal: 11 },
  aviso: { position: 'absolute', left: 12, right: 12, maxWidth: 616, marginHorizontal: 'auto', backgroundColor: cor.creme, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
