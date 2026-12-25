import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { importarFicha } from '../dados/importar';
import { lerLoja, mudarAtivo, novoId, salvarTreino, useDados, useLoja } from '../dados/loja';
import type { Treino } from '../dominio/tipos';
import { iniciarTreino, proximoTreino } from '../dominio/treino';
import { Botao, estilos, Horizonte, LinkTexto, nomeBulkme, Numero, Tela, Titulo, Txt, useComputador } from '../ui/base';
import { dataCurta } from '../ui/datas';
import { cor } from '../ui/tema';

export default function Treinos() {
  const { treinos, sessoes, exercicio } = useDados();
  const ativo = useLoja((e) => e.ativo);
  const computador = useComputador();
  const [aviso, setAviso] = useState('');
  const proximo = proximoTreino(treinos, sessoes);

  const iniciar = (t: Treino) => {
    if (!lerLoja().ativo) mudarAtivo(iniciarTreino(novoId(), t, exercicio, Date.now()));
    router.push(lerLoja().ativo?.fim ? '/resumo' : '/agora');
  };
  const criar = () => {
    const id = novoId();
    salvarTreino({ id, nome: 'Novo treino', ordem: treinos.length ? Math.max(...treinos.map((t) => t.ordem)) + 1 : 0, itens: [] });
    router.push({ pathname: '/treino/[id]', params: { id } });
  };
  const importar = async () => {
    try {
      const n = await importarFicha();
      if (n) setAviso(n === 1 ? '1 treino importado.' : `${n} treinos importados.`);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não consegui ler o arquivo.');
    }
  };

  return (
    <Tela largo topo={computador ? undefined : <Horizonte />}>
      {!computador && <Image source={nomeBulkme} accessibilityLabel="BulkMe" style={{ width: 112, height: 36, alignSelf: 'center', marginTop: -4, marginBottom: 12 }} />}
      {proximo ? (
        <View style={{ gap: 10, marginBottom: 24 }}>
          <Titulo tam={32}>Hoje é {proximo.nome.toLowerCase()}</Titulo>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <Txt>{contar(proximo.itens.length)}</Txt>
            <Botao texto={ativo ? 'Continuar treino' : 'Iniciar treino'} onPress={() => iniciar(proximo)} />
          </View>
        </View>
      ) : (
        <View style={{ gap: 12, marginBottom: 24 }}>
          <Titulo tam={32}>Monte o seu primeiro treino</Titulo>
          <Txt c={cor.apoio}>Traga a sua ficha de um arquivo ou crie um treino do zero.</Txt>
          <Botao texto="Importar ficha" onPress={importar} />
          <Botao texto="Criar treino" variante="contorno" onPress={criar} />
        </View>
      )}
      {!!aviso && (
        <Txt accessibilityLiveRegion="polite" c={cor.sol} style={{ marginBottom: 12 }}>
          {aviso}
        </Txt>
      )}
      {treinos.length > 0 && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt peso="forte" tam={19} accessibilityRole="header">
              Meus treinos
            </Txt>
            <LinkTexto texto="Novo treino" onPress={criar} />
          </View>
          <View style={computador && { flexDirection: 'row', flexWrap: 'wrap', columnGap: 32 }}>
            {treinos.map((t, i) => {
              const ultima = sessoes.find((s) => s.treinoId === t.id);
              return (
                <Pressable
                  key={t.id}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/treino/[id]', params: { id: t.id } })}
                  style={[estilos.linha, { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16 }, computador && { flexBasis: 320, flexGrow: 1 }]}
                >
                  <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: cor.rosa, alignItems: 'center', justifyContent: 'center' }}>
                    <Numero tam={22} c={cor.noite}>
                      {String.fromCharCode(65 + (i % 26))}
                    </Numero>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt peso="forte" tam={18}>
                      {t.nome}
                    </Txt>
                    <Txt c={cor.apoio}>
                      {contar(t.itens.length)}
                      {ultima ? `, última vez: ${dataCurta(ultima.fim)}` : ''}
                    </Txt>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
        {treinos.length > 0 ? <LinkTexto texto="Importar ficha" c={cor.apoio} onPress={importar} /> : <View />}
        <LinkTexto texto="Minha conta" c={cor.apoio} onPress={() => router.push('/conta')} />
      </View>
    </Tela>
  );
}

const contar = (n: number) => (n === 1 ? '1 exercício' : `${n} exercícios`);
