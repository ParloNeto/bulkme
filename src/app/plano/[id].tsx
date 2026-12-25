import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ativarPlano, excluirPlano, excluirTreino, novoId, salvarPlano, salvarPlanoCompleto, useDados } from '../../dados/loja';
import { copiarDivisoes } from '../../dados/planos';
import { DIAS_DA_SEMANA, formatarDia, lerDia, mascararDia, type Dia } from '../../dominio/dias';
import { duracaoEmSemanas, fimPorSemanas, letraDaDivisao, MAXIMO_DE_DIVISOES, novasDivisoes, OBJETIVOS, pendenciasDoPlano, planoDaSessao, semanaPlanejada, treinosDoPlano, venceu } from '../../dominio/plano';
import type { Plano } from '../../dominio/tipos';
import { Botao, Campo, Confirmar, estilos, LinkTexto, Opcoes, Tela, Titulo, Txt, voltar } from '../../ui/base';
import { CampoNumero } from '../../ui/EditorSeries';
import { LinhaTreino } from '../../ui/LinhaTreino';
import { ListaExecucoes } from '../../ui/ListaExecucoes';
import { andamentoDoPlano, nomeDoPlano } from '../../ui/resumoPlano';
import { cor } from '../../ui/tema';
import { useHoje } from '../../ui/useHoje';

const OUTRO = 'outro';
const DIVISOES = Array.from({ length: MAXIMO_DE_DIVISOES }, (_, i) => ({ v: i + 1, texto: Array.from({ length: i + 1 }, (_x, k) => letraDaDivisao(k)).join('') }));

/** Cria e edita: o rascunho, o plano ativo e os anteriores são a mesma tela. */
export default function EditarPlano() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { planos, plano: ativo, treinos: todos, sessoes } = useDados();
  const hoje = useHoje();
  const [escrevendo, setEscrevendo] = useState(false);
  const [faltas, setFaltas] = useState<string[]>([]);
  const [excluindo, setExcluindo] = useState(false);
  const [reduzindo, setReduzindo] = useState<number | null>(null);
  const plano = planos.find((p) => p.id === id);

  if (!plano)
    return (
      <Tela>
        <Txt>Este plano não existe mais.</Txt>
        <LinkTexto texto="Ver meus treinos" onPress={() => router.replace('/')} />
      </Tela>
    );

  const treinos = treinosDoPlano(todos, plano.id);
  const novo = plano.ativadoEm === null;
  const ehAtivo = plano.id === ativo?.id;
  const feitas = sessoes.filter((s) => planoDaSessao(s, todos) === plano.id);
  const semanas = duracaoEmSemanas(plano);
  const daLista = OBJETIVOS.some((o) => o.id === plano.objetivo);
  const outro = escrevendo || (!!plano.objetivo && !daLista);
  const previstos = semanaPlanejada(plano, treinos);
  const vazio = treinos.every((t) => !t.itens.length);
  const copiaveis = planos.filter((p) => p.id !== plano.id && treinosDoPlano(todos, p.id).some((t) => t.itens.length));

  const mudar = (p: Partial<Plano>) => {
    setFaltas([]);
    salvarPlano({ ...plano, ...p });
  };
  const mudarInicio = (inicio: Dia) => mudar({ inicio, fim: fimPorSemanas(inicio, semanas && semanas > 0 ? semanas : 4) });
  const reduzir = (n: number) => {
    treinos.slice(n).forEach(excluirTreino);
    setReduzindo(null);
  };
  const mudarDivisoes = (n: number) => {
    setFaltas([]);
    if (n > treinos.length) {
      const ordem = treinos.length ? Math.max(...treinos.map((t) => t.ordem)) + 1 : 0;
      const novas = novasDivisoes(plano.id, treinos.length, n - treinos.length, novoId);
      salvarPlanoCompleto(plano, novas.map((t, i) => ({ ...t, ordem: ordem + i })));
    } else if (treinos.slice(n).some((t) => t.itens.length)) setReduzindo(n);
    else reduzir(n);
  };
  const mudarDia = (i: number, treinoId: string) => mudar({ semana: previstos.map((t, k) => (k === i ? treinoId || null : (t?.id ?? null))) });
  const ativar = () => {
    const falta = novo ? pendenciasDoPlano(plano, treinos) : [];
    setFaltas(falta);
    if (falta.length) return;
    ativarPlano(plano);
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  };

  return (
    <Tela
      rodape={
        !ehAtivo && (
          <View style={{ gap: 8 }}>
            {faltas.length > 0 && (
              <View accessibilityLiveRegion="polite">
                {faltas.map((f) => (
                  <Txt key={f} c={cor.sol}>
                    {f}
                  </Txt>
                ))}
              </View>
            )}
            <Botao alto texto={novo ? 'Salvar e ativar plano' : 'Voltar a usar este plano'} onPress={ativar} />
          </View>
        )
      }
    >
      <LinkTexto texto="Voltar" onPress={() => voltar('/')} />
      <Titulo tam={30}>{novo ? 'Novo plano' : nomeDoPlano(plano)}</Titulo>
      <Txt c={venceu(plano, hoje) ? cor.laranja : cor.apoio}>
        {novo ? 'Salvo como rascunho. Seu plano atual só muda quando você ativar este.' : `${ehAtivo ? 'Plano ativo. ' : 'Plano anterior. '}${andamentoDoPlano(plano, hoje)}.`}
      </Txt>
      <View style={{ gap: 24, marginTop: 20 }}>
        <Campo rotulo="Nome do plano" value={plano.nome} onChangeText={(nome) => mudar({ nome })} placeholder="Ex.: Hipertrofia, ciclo 7" />
        <View style={{ gap: 4 }}>
          <Txt peso="forte">Objetivo</Txt>
          <Opcoes
            rotulo="Objetivo"
            valor={outro ? OUTRO : plano.objetivo}
            opcoes={[...OBJETIVOS.map((o) => ({ v: o.id as string, texto: o.texto })), { v: OUTRO, texto: 'Outro' }]}
            onMudar={(v) => {
              setEscrevendo(v === OUTRO);
              if (v !== OUTRO || daLista) mudar({ objetivo: v === OUTRO ? '' : v });
            }}
          />
          {outro && <Campo rotulo="Qual objetivo?" value={plano.objetivo} onChangeText={(objetivo) => mudar({ objetivo })} />}
        </View>
        <View style={{ gap: 12 }}>
          <Titulo2>Período</Titulo2>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <CampoDia rotulo="Início" valor={plano.inicio} onMudar={mudarInicio} />
            <CampoDia rotulo="Término" valor={plano.fim} minimo={plano.inicio} onMudar={(fim) => mudar({ fim })} />
          </View>
          {plano.inicio && (
            <View style={{ gap: 6 }}>
              <Txt peso="forte">Duração em semanas</Txt>
              <View style={{ width: 160, flexDirection: 'row' }}>
                <CampoNumero valor={semanas ?? 0} passo={1} rotulo="duração em semanas" onMudar={(n) => n > 0 && n <= 104 && plano.inicio && mudar({ fim: fimPorSemanas(plano.inicio, n) })} />
              </View>
            </View>
          )}
        </View>
        <View>
          <Titulo2>Treinos do plano</Titulo2>
          <Opcoes rotulo="Divisão" valor={treinos.length} opcoes={DIVISOES} onMudar={mudarDivisoes} />
          <Txt c={cor.apoio} style={{ marginBottom: 8 }}>
            {treinos.length === 1 ? '1 treino diferente.' : `${treinos.length} treinos diferentes.`} Toque em um para dar nome e escolher os exercícios.
          </Txt>
          {treinos.map((t, i) => (
            <LinhaTreino key={t.id} treino={t} posicao={i} />
          ))}
          {novo && vazio && copiaveis.length > 0 && (
            <View style={[estilos.linha, { paddingTop: 10 }]}>
              <Txt c={cor.apoio}>Ou comece com os exercícios e cargas de outro plano:</Txt>
              {copiaveis.map((p) => (
                <LinkTexto key={p.id} texto={`Copiar de ${nomeDoPlano(p)}`} onPress={() => copiarDivisoes(plano, p)} />
              ))}
            </View>
          )}
        </View>
        {treinos.length > 0 && (
          <View style={{ gap: 4 }}>
            <Titulo2>Dias da semana</Titulo2>
            <Txt c={cor.apoio} style={{ marginBottom: 4 }}>
              O calendário usa estes dias para avisar o que falta.
            </Txt>
            {DIAS_DA_SEMANA.map((dia, i) => (
              <View key={dia} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Txt style={{ width: 72 }}>{dia}</Txt>
                <View style={{ flex: 1 }}>
                  <Opcoes rotulo={dia} valor={previstos[i]?.id ?? ''} opcoes={[{ v: '', texto: 'Livre' }, ...treinos.map((t, k) => ({ v: t.id, texto: letraDaDivisao(k) }))]} onMudar={(v) => mudarDia(i, v)} />
                </View>
              </View>
            ))}
          </View>
        )}
        {feitas.length > 0 && (
          <View>
            <Titulo2>Treinos feitos neste plano</Titulo2>
            <ListaExecucoes sessoes={feitas} />
          </View>
        )}
        <LinkTexto texto={novo ? 'Descartar rascunho' : 'Excluir plano'} c={cor.apoio} onPress={() => setExcluindo(true)} />
      </View>
      <Confirmar
        aberto={excluindo}
        titulo={novo ? 'Descartar rascunho?' : 'Excluir plano?'}
        texto={novo ? 'O que você montou neste rascunho será perdido.' : 'O plano e os treinos dele saem das listas. Os treinos já feitos continuam na evolução.'}
        acao={novo ? 'Descartar' : 'Excluir'}
        onNao={() => setExcluindo(false)}
        onSim={() => {
          setExcluindo(false);
          excluirPlano(plano);
          voltar('/');
        }}
      />
      <Confirmar
        aberto={reduzindo !== null}
        titulo="Tirar treinos?"
        texto={`${treinos.slice(reduzindo ?? treinos.length).map((t) => t.nome).join(', ')}: os exercícios saem do plano. Os treinos já feitos continuam na evolução.`}
        acao="Tirar"
        onNao={() => setReduzindo(null)}
        onSim={() => reduzir(reduzindo ?? treinos.length)}
      />
    </Tela>
  );
}

const Titulo2 = ({ children }: { children: string }) => (
  <Txt peso="forte" tam={18} accessibilityRole="header">
    {children}
  </Txt>
);

/** Guarda o texto digitado e só muda o plano quando ele é uma data válida. */
function CampoDia({ rotulo, valor, minimo, onMudar }: { rotulo: string; valor: Dia | null; minimo?: Dia | null; onMudar: (d: Dia) => void }) {
  const [texto, setTexto] = useState(valor ? formatarDia(valor) : '');
  useEffect(() => setTexto(valor ? formatarDia(valor) : ''), [valor]);
  const lido = lerDia(texto);
  const antes = !!lido && !!minimo && lido < minimo;
  const erro = antes ? 'Antes do início' : texto.length === 10 && !lido ? 'Data inválida' : '';
  return (
    <View style={{ flex: 1 }}>
      <Campo
        rotulo={rotulo}
        value={texto}
        placeholder="dd/mm/aaaa"
        inputMode="numeric"
        maxLength={10}
        onChangeText={(t) => {
          const novo = mascararDia(t);
          setTexto(novo);
          const dia = lerDia(novo);
          if (dia && !(minimo && dia < minimo)) onMudar(dia);
        }}
        onBlur={() => !lido && setTexto(valor ? formatarDia(valor) : '')}
      />
      {!!erro && (
        <Txt tam={14} c={cor.sol}>
          {erro}
        </Txt>
      )}
    </View>
  );
}
