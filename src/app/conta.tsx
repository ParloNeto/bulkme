import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { sair, sincronizarAgora, useLoja } from '../dados/loja';
import { Entrar } from '../telas/Entrar';
import { Botao, Confirmar, estilos, LinkTexto, Tela, Titulo, Txt, voltar } from '../ui/base';
import { cor } from '../ui/tema';

const NUVEM = {
  sincronizado: 'Tudo salvo na nuvem.',
  sincronizando: 'Sincronizando…',
  'sem-conexao': 'Sem conexão com a nuvem. O app continua funcionando e tenta de novo sozinho.',
  'entrar-de-novo': 'Entre de novo para voltar a salvar na nuvem. Nada do aparelho foi perdido.',
} as const;

export default function Conta() {
  const usuario = useLoja((e) => e.usuario);
  const nuvem = useLoja((e) => e.nuvem);
  const faltam = useLoja((e) => e.pendentes.size);
  const [saindo, setSaindo] = useState(false);
  return (
    <Tela>
      <LinkTexto texto="Voltar" onPress={() => voltar('/')} />
      <Titulo>Minha conta</Titulo>
      <Txt c={cor.apoio}>{usuario?.email}</Txt>
      <View style={[estilos.cartao, { marginVertical: 20, gap: 8 }]}>
        <Txt accessibilityLiveRegion="polite">{NUVEM[nuvem]}</Txt>
        {faltam > 0 && nuvem !== 'sincronizando' && (
          <Txt c={cor.sol}>{faltam === 1 ? 'Falta enviar 1 alteração.' : `Faltam enviar ${faltam} alterações.`}</Txt>
        )}
        {nuvem === 'entrar-de-novo' ? <Entrar embutido /> : <LinkTexto texto="Sincronizar agora" onPress={() => void sincronizarAgora()} />}
      </View>
      <Botao texto="Sair da conta" variante="contorno" onPress={() => setSaindo(true)} />
      <Txt tam={14} c={cor.apoio} style={{ marginTop: 24 }}>
        Ilustrações dos exercícios adaptadas de Workout Guide, de Bryl Lim, e Everkinetic, sob a licença CC BY-SA 4.0.
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 }}>
        <LinkTexto texto="Workout Guide" c={cor.apoio} onPress={() => void Linking.openURL('https://github.com/bryllim/workout-guide')} />
        <LinkTexto texto="Everkinetic" c={cor.apoio} onPress={() => void Linking.openURL('https://github.com/everkinetic/data')} />
        <LinkTexto texto="Licença" c={cor.apoio} onPress={() => void Linking.openURL('https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br')} />
      </View>
      <Confirmar
        aberto={saindo}
        titulo="Sair da conta?"
        texto={faltam ? 'Há alterações que ainda não foram para a nuvem. Elas ficam neste aparelho e sobem quando você entrar de novo.' : 'Você poderá entrar de novo quando quiser.'}
        acao="Sair"
        onNao={() => setSaindo(false)}
        onSim={() => {
          setSaindo(false);
          router.replace('/');
          void sair();
        }}
      />
    </Tela>
  );
}
