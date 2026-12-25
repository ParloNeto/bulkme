import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { novoId, salvarExercicio, salvarTreino, useDados } from '../dados/loja';
import { GRUPOS } from '../dominio/catalogo';
import { normalizar } from '../dominio/ficha';
import type { Exercicio, ItemTreino } from '../dominio/tipos';
import { Campo, estilos, LinkTexto, Tela, Titulo, Txt, voltar } from '../ui/base';
import { Miniatura } from '../ui/ImagemExercicio';
import { cor } from '../ui/tema';

export default function Exercicios() {
  const { treino: treinoId } = useLocalSearchParams<{ treino?: string }>();
  const { treinos, treinosAtivos, exercicios } = useDados();
  const [busca, setBusca] = useState('');
  const treino = treinos.find((t) => t.id === treinoId);

  const grupos = useMemo(() => {
    const q = normalizar(busca);
    const achados = [...exercicios.values()].filter((e) => normalizar(`${e.nome} ${e.grupo} ${e.tipo}`).includes(q));
    const ordem = [...GRUPOS, ...new Set(achados.map((e) => e.grupo).filter((g) => !(GRUPOS as readonly string[]).includes(g)))];
    return ordem.map((g) => ({ g, itens: achados.filter((e) => e.grupo === g) })).filter((x) => x.itens.length);
  }, [busca, exercicios]);

  const alternar = (e: Exercicio) => {
    if (!treino) return;
    const tem = treino.itens.some((i) => i.exercicioId === e.id);
    if (tem) return salvarTreino({ ...treino, itens: treino.itens.filter((i) => i.exercicioId !== e.id) });
    // Aproveita as cargas de outro treino que já use o exercício, de preferência do plano ativo.
    const outro = [...treinosAtivos, ...treinos].flatMap((t) => t.itens).find((i) => i.exercicioId === e.id);
    const reps = e.unidade === 'segundos' ? 30 : 10;
    const item: ItemTreino = {
      id: novoId(),
      exercicioId: e.id,
      descansoS: outro?.descansoS ?? 60,
      meta: outro?.meta ?? '',
      combinado: false,
      series: outro?.series ?? Array.from({ length: 3 }, () => ({ kg: 0, reps, aquecimento: false })),
    };
    salvarTreino({ ...treino, itens: [...treino.itens, item] });
  };

  const criar = () => {
    const id = novoId();
    salvarExercicio({ id, nome: busca.trim() || 'Novo exercício', grupo: 'Outros', tipo: 'Máquina', unidade: 'reps', porLado: false, barraKg: 0, ajustes: [], descricao: '' });
    router.push({ pathname: '/exercicio/[id]', params: { id } });
  };

  return (
    <Tela>
      {treino && <LinkTexto texto="Concluir seleção" onPress={() => voltar({ pathname: '/treino/[id]', params: { id: treino.id } })} />}
      <Titulo>{treino ? `Adicionar a ${treino.nome}` : 'Exercícios'}</Titulo>
      <View style={{ marginTop: 8 }}>
        <Campo rotulo="Buscar por exercício ou músculo" value={busca} onChangeText={setBusca} autoCorrect={false} />
        <LinkTexto texto={busca.trim() ? `Criar "${busca.trim()}"` : 'Criar exercício'} onPress={criar} />
      </View>
      {!grupos.length && <Txt c={cor.apoio}>Nenhum exercício encontrado.</Txt>}
      {grupos.map(({ g, itens }) => (
        <View key={g} style={{ marginTop: 14 }}>
          <Txt peso="forte" tam={17} c={cor.rosa} accessibilityRole="header" style={{ marginBottom: 4 }}>
            {g}
          </Txt>
          {itens.map((e) => {
            const tem = treino?.itens.some((i) => i.exercicioId === e.id);
            return (
              <Pressable
                key={e.id}
                accessibilityRole="button"
                accessibilityLabel={treino ? `${tem ? 'Remover' : 'Adicionar'} ${e.nome}` : e.nome}
                onPress={() => (treino ? alternar(e) : router.push({ pathname: '/exercicio/[id]', params: { id: e.id } }))}
                style={[estilos.linha, { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 6 }]}
              >
                <Miniatura exercicio={e} tam={48} />
                <View style={{ flex: 1 }}>
                  <Txt peso="medio">{e.nome}</Txt>
                  <Txt tam={14} c={cor.apoio}>
                    {e.tipo}
                  </Txt>
                </View>
                {treino && (
                  <Txt peso="forte" c={tem ? cor.apoio : cor.sol}>
                    {tem ? 'Remover' : 'Adicionar'}
                  </Txt>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </Tela>
  );
}
