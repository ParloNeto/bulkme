import { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useFoto } from '../dados/fotoDoExercicio';
import { ilustracaoDe } from '../dominio/ilustracao';
import type { Exercicio } from '../dominio/tipos';
import { Botao, Icone, Titulo } from './base';
import { ILUSTRACOES } from './ilustracoes';
import { cor } from './tema';

/** A foto da pessoa vem primeiro; sem ela, ou enquanto não baixa, vale a ilustração automática. */
function useImagem(e: Exercicio) {
  const foto = useFoto(e.fotoId);
  const ilustracao = ilustracaoDe(e);
  return { foto, posicoes: ilustracao && ILUSTRACOES[ilustracao] };
}

/** Quadrado compacto, para listas. Sem imagem, mostra um halter e mantém o alinhamento. */
export function Miniatura({ exercicio, tam = 56 }: { exercicio: Exercicio; tam?: number }) {
  const { foto, posicoes } = useImagem(exercicio);
  const fonte = foto ? { uri: foto } : posicoes?.[0];
  return (
    <View style={[locais.quadro, { width: tam, height: tam }]}>
      {fonte ? <Image source={fonte} accessibilityIgnoresInvertColors style={{ width: tam, height: tam }} resizeMode="cover" /> : <Icone nome="halter" tam={tam * 0.5} c={cor.borda} />}
    </View>
  );
}

/** Imagem grande: a foto inteira ou as duas posições do movimento. */
export function ImagemGrande({ exercicio }: { exercicio: Exercicio }) {
  const { foto, posicoes } = useImagem(exercicio);
  if (foto) return <Image source={{ uri: foto }} accessibilityLabel={`Sua foto de ${exercicio.nome}`} resizeMode="contain" style={[locais.quadro, { width: '100%', aspectRatio: 4 / 3 }]} />;
  if (!posicoes) return null;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Ilustração de ${exercicio.nome}, posição inicial e final`} style={[locais.quadro, { width: '100%', flexDirection: 'row' }]}>
      {posicoes.map((p, i) => (
        <View key={i} style={{ flex: 1, aspectRatio: 1 }}>
          <Image source={p} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
        </View>
      ))}
    </View>
  );
}

/** Miniatura que abre a imagem grande, para conferir o movimento sem sair do treino. */
export function MiniaturaQueAbre({ exercicio, tam }: { exercicio: Exercicio; tam: number }) {
  const [aberta, setAberta] = useState(false);
  const temImagem = !!exercicio.fotoId || !!ilustracaoDe(exercicio);
  if (!temImagem) return null;
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`Ampliar a imagem de ${exercicio.nome}`} onPress={() => setAberta(true)}>
        <Miniatura exercicio={exercicio} tam={tam} />
      </Pressable>
      <Modal visible={aberta} transparent animationType="fade" onRequestClose={() => setAberta(false)}>
        <Pressable accessibilityLabel="Fechar" onPress={() => setAberta(false)} style={locais.veu}>
          <View style={locais.caixa}>
            <Titulo tam={24}>{exercicio.nome}</Titulo>
            <ImagemGrande exercicio={exercicio} />
            <Botao texto="Fechar" variante="contorno" onPress={() => setAberta(false)} />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const locais = StyleSheet.create({
  quadro: { borderRadius: 10, backgroundColor: cor.cartao, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  veu: { flex: 1, backgroundColor: 'rgba(10,3,20,0.9)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  caixa: { width: '100%', maxWidth: 640, backgroundColor: cor.noite, borderRadius: 16, padding: 16, gap: 12 },
});
