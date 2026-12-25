import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useDados } from '../dados/loja';
import { comecarPlano } from '../dados/planos';
import { planoDaSessao, rascunho, treinosDoPlano, venceu } from '../dominio/plano';
import type { Plano } from '../dominio/tipos';
import { Botao, estilos, LinkTexto, Tela, Titulo, Txt, voltar } from '../ui/base';
import { nomeDoPlano, objetivoDoPlano, periodoDoPlano } from '../ui/resumoPlano';
import { cor } from '../ui/tema';
import { useHoje } from '../ui/useHoje';

export default function Planos() {
  const { planos, plano: ativo, treinos, sessoes } = useDados();
  const hoje = useHoje();
  const abrir = (id: string) => router.push({ pathname: '/plano/[id]', params: { id } });
  const situacao = (p: Plano) => (p.ativadoEm === null ? 'Em criação' : p.id !== ativo?.id ? 'Anterior' : venceu(p, hoje) ? 'Ativo, período encerrado' : 'Ativo');
  return (
    <Tela>
      <LinkTexto texto="Voltar" onPress={() => voltar('/')} />
      <Titulo>Histórico de planos</Titulo>
      <Txt c={cor.apoio} style={{ marginBottom: 16 }}>
        Os planos anteriores ficam guardados com os treinos e tudo que você registrou.
      </Txt>
      {planos.map((p) => {
        const divisoes = treinosDoPlano(treinos, p.id);
        const feitos = sessoes.filter((s) => planoDaSessao(s, treinos) === p.id).length;
        return (
          <Pressable key={p.id} accessibilityRole="button" onPress={() => abrir(p.id)} style={[estilos.linha, { paddingVertical: 14 }]}>
            <Txt tam={15} peso="forte" c={p.id === ativo?.id ? cor.sol : p.ativadoEm === null ? cor.laranja : cor.apoio}>
              {situacao(p)}
            </Txt>
            <Txt peso="forte" tam={19}>
              {nomeDoPlano(p)}
            </Txt>
            <Txt c={cor.apoio}>{objetivoDoPlano(p)}</Txt>
            <Txt c={cor.apoio}>{periodoDoPlano(p)}</Txt>
            <Txt c={cor.apoio}>
              {divisoes.map((t) => t.nome).join(', ') || 'Nenhum treino'}
              {feitos ? `. ${feitos === 1 ? '1 treino feito' : `${feitos} treinos feitos`}` : ''}
            </Txt>
          </Pressable>
        );
      })}
      <View style={{ marginTop: 16 }}>
        <Botao texto={rascunho(planos) ? 'Continuar plano em criação' : 'Criar novo plano'} onPress={() => abrir(comecarPlano())} />
      </View>
    </Tela>
  );
}
