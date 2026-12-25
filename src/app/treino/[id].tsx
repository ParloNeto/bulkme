import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { excluirTreino, lerLoja, salvarTreino, useDados, useLoja } from '../../dados/loja';
import { comecarTreino } from '../../dados/planos';
import { resumirSeries } from '../../dominio/carga';
import { planoDoTreino, venceu } from '../../dominio/plano';
import type { ItemTreino, SerieFeita } from '../../dominio/tipos';
import { Botao, BotaoIcone, Campo, Confirmar, estilos, LinkTexto, Opcoes, Tela, Txt, voltar } from '../../ui/base';
import { EditorSeries } from '../../ui/EditorSeries';
import { Miniatura } from '../../ui/ImagemExercicio';
import { nomeDoPlano } from '../../ui/resumoPlano';
import { cor, fonte } from '../../ui/tema';
import { useHoje } from '../../ui/useHoje';

const DESCANSOS = [0, 30, 45, 60, 90, 120].map((v) => ({ v, texto: v ? `${v} s` : 'Sem' }));

export default function EditarTreino() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { treinos, planos, exercicio } = useDados();
  const hoje = useHoje();
  const ativo = useLoja((e) => e.ativo);
  const [aberto, setAberto] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const treino = treinos.find((t) => t.id === id);

  if (!treino)
    return (
      <Tela>
        <Txt>Este treino não existe mais.</Txt>
        <LinkTexto texto="Ver meus treinos" onPress={() => router.replace('/')} />
      </Tela>
    );

  const plano = planos.find((p) => p.id === planoDoTreino(treino));
  const itens = treino.itens;
  const mudarItens = (novos: ItemTreino[]) => salvarTreino({ ...treino, itens: novos });
  const mudar = (item: ItemTreino, p: Partial<ItemTreino>) => mudarItens(itens.map((x) => (x.id === item.id ? { ...x, ...p } : x)));
  const mover = (i: number, d: number) => {
    const novos = [...itens];
    [novos[i], novos[i + d]] = [novos[i + d], novos[i]];
    mudarItens(novos);
  };
  const iniciar = () => {
    comecarTreino(treino);
    router.push(lerLoja().ativo?.fim ? '/resumo' : '/agora');
  };

  return (
    <Tela rodape={itens.length > 0 && <Botao alto texto={ativo ? 'Continuar treino em andamento' : 'Iniciar treino'} onPress={iniciar} />}>
      <LinkTexto texto="Voltar" onPress={() => voltar('/')} />
      <TextInput
        accessibilityLabel="Nome do treino"
        value={treino.nome}
        onChangeText={(nome) => salvarTreino({ ...treino, nome })}
        selectTextOnFocus={/^(Novo treino|Treino [A-Z])$/.test(treino.nome)}
        style={{ fontFamily: fonte.titulo, fontSize: 32, color: cor.creme, borderBottomWidth: 1, borderBottomColor: cor.linha, paddingVertical: 6, marginBottom: 12 }}
      />
      {plano && (
        <LinkTexto
          texto={`Plano: ${nomeDoPlano(plano)}`}
          c={cor.apoio}
          onPress={() => router.push({ pathname: '/plano/[id]', params: { id: plano.id } })}
        />
      )}
      {plano && venceu(plano, hoje) && (
        <View style={[estilos.cartao, { borderWidth: 1, borderColor: cor.laranja, marginBottom: 12 }]}>
          <Txt>O período planejado deste treino terminou. Você ainda pode fazê-lo quando quiser.</Txt>
        </View>
      )}
      {!itens.length && <Txt c={cor.apoio}>Escolha os exercícios deste treino.</Txt>}
      {itens.map((item, i) => {
        const e = exercicio(item.exercicioId);
        const on = aberto === item.id;
        const temProximo = i < itens.length - 1;
        return (
          <View key={item.id} style={[estilos.linha, { paddingVertical: 10 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => setAberto(on ? null : item.id)} style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Miniatura exercicio={e} />
                <View style={{ flex: 1 }}>
                  <Txt peso="forte" tam={17}>
                    {e.nome}
                  </Txt>
                  <Txt tam={15} c={cor.apoio}>
                    {resumirSeries(item.series, e, e.unidade)}
                  </Txt>
                  {item.combinado && temProximo && (
                    <Txt tam={15} peso="forte" c={cor.laranja}>
                      Combinado com o próximo
                    </Txt>
                  )}
                </View>
              </Pressable>
              <BotaoIcone nome="subir" rotulo={`Subir ${e.nome}`} desligado={i === 0} onPress={() => mover(i, -1)} />
              <BotaoIcone nome="descer" rotulo={`Descer ${e.nome}`} desligado={!temProximo} onPress={() => mover(i, 1)} />
            </View>
            {on && (
              <View style={{ gap: 16, paddingTop: 12, paddingBottom: 8 }}>
                <EditorSeries
                  series={item.series.map((s): SerieFeita => ({ ...s, feita: false }))}
                  modo={e}
                  unidade={e.unidade}
                  onMudar={(series) => mudar(item, { series: series.map(({ feita: _feita, ...s }) => s) })}
                />
                <View style={{ gap: 4 }}>
                  <Txt peso="forte">Descanso</Txt>
                  <Opcoes rotulo="Descanso" valor={item.descansoS} opcoes={DESCANSOS} onMudar={(descansoS) => mudar(item, { descansoS })} />
                </View>
                <Campo rotulo="Meta de repetições (opcional)" value={item.meta} placeholder="Ex.: 8 a 12" onChangeText={(meta) => mudar(item, { meta })} />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 }}>
                  <LinkTexto texto="Ajustes e descrição" onPress={() => router.push({ pathname: '/exercicio/[id]', params: { id: e.id } })} />
                  {temProximo && <LinkTexto texto={item.combinado ? 'Separar do próximo' : 'Combinar com o próximo'} onPress={() => mudar(item, { combinado: !item.combinado })} />}
                  <LinkTexto texto="Remover do treino" c={cor.apoio} rotulo={`Remover ${e.nome} do treino`} onPress={() => mudarItens(itens.filter((x) => x.id !== item.id))} />
                </View>
              </View>
            )}
          </View>
        );
      })}
      <Botao texto="Adicionar exercício" variante="contorno" style={{ marginTop: 12 }} onPress={() => router.push({ pathname: '/exercicios', params: { treino: treino.id } })} />
      <LinkTexto texto="Excluir treino" c={cor.apoio} style={{ marginTop: 12 }} onPress={() => setExcluindo(true)} />
      <Confirmar
        aberto={excluindo}
        titulo="Excluir treino?"
        texto={`${treino.nome} sai do plano. Os treinos já feitos continuam na evolução.`}
        acao="Excluir"
        onNao={() => setExcluindo(false)}
        onSim={() => {
          setExcluindo(false);
          excluirTreino(treino);
          voltar('/');
        }}
      />
    </Tela>
  );
}
