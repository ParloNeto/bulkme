import { router } from 'expo-router';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { letraDaDivisao } from '../dominio/plano';
import type { Treino } from '../dominio/tipos';
import { estilos, Numero, Txt } from './base';
import { cor } from './tema';

export const contarExercicios = (n: number) => (n === 1 ? '1 exercício' : `${n} exercícios`);

/** Uma divisão do plano, com a letra. Tocar abre o treino. */
export function LinhaTreino({ treino, posicao, detalhe, style }: { treino: Treino; posicao: number; detalhe?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/treino/[id]', params: { id: treino.id } })}
      style={[estilos.linha, { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16 }, style]}
    >
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: cor.rosa, alignItems: 'center', justifyContent: 'center' }}>
        <Numero tam={22} c={cor.noite}>
          {letraDaDivisao(posicao)}
        </Numero>
      </View>
      <View style={{ flex: 1 }}>
        <Txt peso="forte" tam={18}>
          {treino.nome}
        </Txt>
        <Txt c={cor.apoio}>
          {contarExercicios(treino.itens.length)}
          {detalhe ? `, ${detalhe}` : ''}
        </Txt>
      </View>
    </Pressable>
  );
}
