import { router } from 'expo-router';
import { useState } from 'react';
import { Image, View } from 'react-native';
import { importarFicha } from '../dados/importar';
import { lerLoja, novoId, salvarTreino, useDados, useLoja } from '../dados/loja';
import { comecarPlano, comecarTreino } from '../dados/planos';
import { calendarioDaSemana, novasDivisoes, rascunho, sugerirTreino, venceu, type Sugestao } from '../dominio/plano';
import type { Plano, Treino } from '../dominio/tipos';
import { Botao, estilos, Horizonte, LinkTexto, nomeBulkme, Tela, Titulo, Txt, useComputador } from '../ui/base';
import { CalendarioSemana } from '../ui/CalendarioSemana';
import { dataCurta } from '../ui/datas';
import { contarExercicios, LinhaTreino } from '../ui/LinhaTreino';
import { andamentoDoPlano, nomeDoPlano, objetivoDoPlano } from '../ui/resumoPlano';
import { cor } from '../ui/tema';
import { useHoje } from '../ui/useHoje';

const abrirPlano = (id: string) => router.push({ pathname: '/plano/[id]', params: { id } });
const criarPlano = () => abrirPlano(comecarPlano());
const CHAMADAS: Record<Sugestao['motivo'], (nome: string) => string> = {
  hoje: (nome) => `Hoje é ${nome.charAt(0).toLowerCase()}${nome.slice(1)}`,
  feito: () => 'Treino de hoje concluído',
  livre: () => 'Sem treino previsto para hoje',
};

export default function Treinos() {
  const { planos, plano, treinosAtivos: treinos, sessoes } = useDados();
  const ativo = useLoja((e) => e.ativo);
  const computador = useComputador();
  const hoje = useHoje();
  const [aviso, setAviso] = useState('');
  const semana = calendarioDaSemana(plano, treinos, sessoes, hoje);
  const sugestao = sugerirTreino(semana.find((d) => d.dia === hoje)!, treinos, sessoes);
  const emCriacao = rascunho(planos);

  const iniciar = (t: Treino) => {
    comecarTreino(t);
    router.push(lerLoja().ativo?.fim ? '/resumo' : '/agora');
  };
  const novoTreino = (p: Plano) => {
    const ordem = treinos.length ? Math.max(...treinos.map((t) => t.ordem)) + 1 : 0;
    const [treino] = novasDivisoes(p.id, treinos.length, 1, novoId);
    salvarTreino({ ...treino, ordem });
    router.push({ pathname: '/treino/[id]', params: { id: treino.id } });
  };
  const importar = async () => {
    try {
      const id = await importarFicha();
      if (id) abrirPlano(id);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não consegui ler o arquivo.');
    }
  };

  return (
    <Tela largo topo={computador ? undefined : <Horizonte />}>
      {!computador && <Image source={nomeBulkme} accessibilityLabel="BulkMe" style={{ width: 112, height: 36, alignSelf: 'center', marginTop: -4, marginBottom: 12 }} />}
      {plano && venceu(plano, hoje) && (
        <View accessibilityRole="alert" style={[estilos.cartao, { borderWidth: 1, borderColor: cor.laranja, marginBottom: 20, gap: 4 }]}>
          <Txt peso="forte" tam={18} c={cor.laranja}>
            O período deste plano terminou
          </Txt>
          <Txt>Os treinos continuam aqui e você ainda pode fazê-los. Quando quiser, crie o próximo plano.</Txt>
          {!emCriacao && <LinkTexto texto="Criar novo plano" onPress={criarPlano} />}
        </View>
      )}
      {!plano && (
        <View style={{ gap: 12, marginBottom: 24 }}>
          <Titulo tam={32}>Monte o seu primeiro plano</Titulo>
          <Txt c={cor.apoio}>Traga a sua ficha de um arquivo ou crie um plano do zero.</Txt>
          <Botao texto="Importar ficha" onPress={importar} />
          {!emCriacao && <Botao texto="Criar plano" variante="contorno" onPress={criarPlano} />}
        </View>
      )}
      {sugestao && (
        <View style={{ gap: 10, marginBottom: 20 }}>
          <Titulo tam={32}>{CHAMADAS[sugestao.motivo](sugestao.treino.nome)}</Titulo>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <Txt style={{ flex: 1 }}>{sugestao.motivo === 'hoje' ? contarExercicios(sugestao.treino.itens.length) : `Próximo: ${sugestao.treino.nome}`}</Txt>
            <Botao texto={ativo ? 'Continuar treino' : 'Iniciar treino'} variante={ativo || sugestao.motivo === 'hoje' ? 'principal' : 'contorno'} onPress={() => iniciar(sugestao.treino)} />
          </View>
        </View>
      )}
      {!!aviso && (
        <Txt accessibilityLiveRegion="polite" c={cor.sol} style={{ marginBottom: 12 }}>
          {aviso}
        </Txt>
      )}
      {plano && (
        <>
          <CalendarioSemana dias={semana} hoje={hoje} treinos={treinos} onAbrir={(t) => router.push({ pathname: '/treino/[id]', params: { id: t.id } })} />
          <View style={{ marginTop: 20, marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Txt peso="forte" tam={20} accessibilityRole="header" style={{ flex: 1 }}>
                {nomeDoPlano(plano)}
              </Txt>
              <LinkTexto texto={plano.inicio ? 'Editar plano' : 'Definir período'} onPress={() => abrirPlano(plano.id)} />
            </View>
            <Txt c={cor.apoio}>{objetivoDoPlano(plano)}</Txt>
            <Txt c={cor.apoio}>{andamentoDoPlano(plano, hoje)}</Txt>
          </View>
          <View style={computador && { flexDirection: 'row', flexWrap: 'wrap', columnGap: 32 }}>
            {treinos.map((t, i) => {
              const ultima = sessoes.find((s) => s.treinoId === t.id);
              return <LinhaTreino key={t.id} treino={t} posicao={i} detalhe={ultima && `última vez: ${dataCurta(ultima.inicio)}`} style={computador && { flexBasis: 320, flexGrow: 1 }} />;
            })}
          </View>
        </>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, marginTop: 8 }}>
        {plano && <LinkTexto texto="Novo treino" onPress={() => novoTreino(plano)} />}
        {emCriacao ? <LinkTexto texto="Continuar plano em criação" onPress={() => abrirPlano(emCriacao.id)} /> : plano && !venceu(plano, hoje) && <LinkTexto texto="Novo plano" onPress={criarPlano} />}
        {planos.length > 0 && <LinkTexto texto="Histórico de planos" onPress={() => router.push('/planos')} />}
        {plano && <LinkTexto texto="Importar ficha" c={cor.apoio} onPress={importar} />}
        <LinkTexto texto="Minha conta" c={cor.apoio} onPress={() => router.push('/conta')} />
      </View>
    </Tela>
  );
}
