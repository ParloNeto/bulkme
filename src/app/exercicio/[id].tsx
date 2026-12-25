import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { escolherFoto, tirarFotoDoExercicio } from '../../dados/fotoDoExercicio';
import { exerciciosDe, lerLoja, mudarAtivo, salvarExercicio, useDados } from '../../dados/loja';
import { explicarTotal, formatarNumero, lerNumero, resumirSeries } from '../../dominio/carga';
import { CATALOGO, GRUPOS, TIPOS } from '../../dominio/catalogo';
import type { Exercicio } from '../../dominio/tipos';
import { seriesFeitas } from '../../dominio/treino';
import { Botao, BotaoIcone, Campo, estilos, LinkTexto, Opcoes, Tela, Titulo, Txt, voltar } from '../../ui/base';
import { dataCurta } from '../../ui/datas';
import { ImagemGrande } from '../../ui/ImagemExercicio';
import { cor } from '../../ui/tema';

const SUGESTOES = ['Altura do banco', 'Encosto', 'Apoio dos pés', 'Altura da polia'];
const DO_CATALOGO = new Set(CATALOGO.map((e) => e.id));

export default function EditarExercicio() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { exercicios, sessoes } = useDados();
  const [enviando, setEnviando] = useState(false);
  const [erroFoto, setErroFoto] = useState('');
  const e = exercicios.get(id);
  if (!e)
    return (
      <Tela>
        <Txt>Este exercício não existe mais.</Txt>
        <LinkTexto texto="Ver exercícios" onPress={() => router.replace('/exercicios')} />
      </Tela>
    );

  const mudar = (p: Partial<Exercicio>) => {
    const novo = { ...e, ...p };
    salvarExercicio(novo);
    // O treino em andamento tem a sua cópia do modo de carga.
    if (lerLoja().ativo)
      mudarAtivo((a) => ({
        ...a,
        itens: a.itens.map((i) => (i.exercicioId === e.id ? { ...i, nome: novo.nome, grupo: novo.grupo, unidade: novo.unidade, porLado: novo.porLado, barraKg: novo.barraKg } : i)),
      }));
  };
  const mudarAjuste = (i: number, p: { nome?: string; valor?: string }) => mudar({ ajustes: e.ajustes.map((a, k) => (k === i ? { ...a, ...p } : a)) });
  const trocarFoto = async () => {
    setErroFoto('');
    setEnviando(true);
    try {
      await escolherFoto(e.id, () => exerciciosDe(lerLoja().registros).get(e.id));
    } catch (erro) {
      console.warn('Foto não salva', erro);
      setErroFoto('Não consegui usar essa imagem. Tente outra.');
    } finally {
      setEnviando(false);
    }
  };
  const feitos = sessoes
    .map((s) => ({ s, item: s.itens.find((i) => i.exercicioId === e.id && i.series.some((x) => x.feita)) }))
    .filter((x) => x.item)
    .slice(0, 5);

  return (
    <Tela>
      <LinkTexto texto="Voltar" onPress={() => voltar('/exercicios')} />
      <Titulo tam={30}>{e.nome}</Titulo>
      <Txt c={cor.apoio}>
        {e.grupo}, {e.tipo.toLowerCase()}
      </Txt>
      <View style={{ gap: 24, marginTop: 20 }}>
        <View style={{ gap: 4 }}>
          <ImagemGrande exercicio={e} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 }}>
            <LinkTexto texto={enviando ? 'Preparando a foto…' : e.fotoId ? 'Trocar foto' : 'Usar minha foto'} onPress={() => !enviando && void trocarFoto()} />
            {e.fotoId && <LinkTexto texto="Remover foto" c={cor.apoio} onPress={() => void tirarFotoDoExercicio(e)} />}
          </View>
          {!!erroFoto && (
            <Txt accessibilityLiveRegion="polite" c={cor.sol}>
              {erroFoto}
            </Txt>
          )}
        </View>
        <View style={{ gap: 8 }}>
          <Txt peso="forte" tam={18}>
            Ajustes do aparelho
          </Txt>
          {e.ajustes.map((a, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Campo rotulo="Ajuste" value={a.nome} onChangeText={(nome) => mudarAjuste(i, { nome })} />
              </View>
              <View style={{ width: 96 }}>
                <Campo rotulo="Valor" value={a.valor} onChangeText={(valor) => mudarAjuste(i, { valor })} />
              </View>
              <BotaoIcone nome="remover" rotulo={`Remover ajuste ${a.nome}`} onPress={() => mudar({ ajustes: e.ajustes.filter((_, k) => k !== i) })} />
            </View>
          ))}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[...SUGESTOES.filter((s) => !e.ajustes.some((a) => a.nome === s)), 'Outro'].map((s) => (
              <Botao key={s} texto={`+ ${s}`} variante="contorno" onPress={() => mudar({ ajustes: [...e.ajustes, { nome: s === 'Outro' ? '' : s, valor: '' }] })} style={{ borderRadius: 24 }} />
            ))}
          </View>
        </View>
        <Campo rotulo="Descrição" value={e.descricao} onChangeText={(descricao) => mudar({ descricao })} placeholder="Ex.: pegada neutra, descer devagar" multiline style={{ minHeight: 96, paddingVertical: 10, textAlignVertical: 'top' }} />
        <View style={{ gap: 8 }}>
          <Txt peso="forte" tam={18}>
            Como contar a carga
          </Txt>
          <Opcoes
            rotulo="Como contar a carga"
            valor={e.porLado ? 'lado' : 'direto'}
            opcoes={[
              { v: 'direto', texto: 'Como digitada' },
              { v: 'lado', texto: 'Somar os dois lados' },
            ]}
            onMudar={(v) => mudar({ porLado: v === 'lado', barraKg: v === 'lado' && e.tipo === 'Barra' ? e.barraKg || 20 : v === 'lado' ? e.barraKg : 0 })}
          />
          {e.porLado && (
            <>
              <Campo rotulo="Peso da barra em kg (0 se não tiver)" defaultValue={formatarNumero(e.barraKg)} inputMode="decimal" onChangeText={(t) => mudar({ barraKg: lerNumero(t) })} />
              <Txt c={cor.apoio}>Exemplo: {explicarTotal(30, e)}</Txt>
            </>
          )}
        </View>
        {!DO_CATALOGO.has(e.id) && (
          <View style={{ gap: 16 }}>
            <Campo rotulo="Nome" value={e.nome} onChangeText={(nome) => mudar({ nome })} />
            <View style={{ gap: 4 }}>
              <Txt peso="forte">Músculo</Txt>
              <Opcoes rotulo="Músculo" valor={e.grupo} opcoes={[...GRUPOS, 'Outros'].map((v) => ({ v, texto: v }))} onMudar={(grupo) => mudar({ grupo })} />
            </View>
            <View style={{ gap: 4 }}>
              <Txt peso="forte">Tipo</Txt>
              <Opcoes rotulo="Tipo" valor={e.tipo} opcoes={TIPOS.map((v) => ({ v: v as string, texto: v }))} onMudar={(tipo) => mudar({ tipo })} />
            </View>
            <View style={{ gap: 4 }}>
              <Txt peso="forte">Contar em</Txt>
              <Opcoes
                rotulo="Contar em"
                valor={e.unidade}
                opcoes={[
                  { v: 'reps', texto: 'Repetições' },
                  { v: 'segundos', texto: 'Segundos' },
                ]}
                onMudar={(unidade) => mudar({ unidade })}
              />
            </View>
          </View>
        )}
        {feitos.length > 0 && (
          <View>
            <Txt peso="forte" tam={18} style={{ marginBottom: 6 }}>
              Últimas vezes
            </Txt>
            {feitos.map(({ s, item }) => (
              <View key={s.id} style={[estilos.linha, { paddingVertical: 10 }]}>
                <Txt peso="forte">{dataCurta(s.fim)}</Txt>
                <Txt c={cor.apoio}>{resumirSeries(seriesFeitas(item!), item!, item!.unidade)}</Txt>
              </View>
            ))}
          </View>
        )}
      </View>
    </Tela>
  );
}
