import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { DIAS_DA_SEMANA, formatarDia, indiceNaSemana, type Dia } from '../dominio/dias';
import { letraDaDivisao, type DiaDaSemana, type EstadoDoDia } from '../dominio/plano';
import type { Treino } from '../dominio/tipos';
import { Icone, LinkTexto, Txt } from './base';
import { horarioDe } from './datas';
import { cor } from './tema';

const SINAIS = {
  concluido: { fundo: cor.sol, borda: cor.sol, icone: 'feito', tinta: cor.noite, texto: 'treino concluído' },
  pendente: { fundo: cor.rosa, borda: cor.rosa, icone: 'alerta', tinta: cor.noite, texto: 'treino pendente' },
  perdido: { fundo: 'transparent', borda: cor.rosa, icone: 'remover', tinta: cor.rosa, texto: 'treino não feito' },
  neutro: { fundo: 'transparent', borda: cor.linha, icone: null, tinta: cor.apoio, texto: '' },
} as const satisfies Record<EstadoDoDia, object>;

type Props = { dias: DiaDaSemana[]; hoje: Dia; treinos: Treino[]; onAbrir: (t: Treino) => void };

export function CalendarioSemana({ dias, hoje, treinos, onAbrir }: Props) {
  const [escolhido, setEscolhido] = useState<Dia | null>(null);
  const aberto = dias.find((d) => d.dia === escolhido) ?? dias.find((d) => d.dia === hoje)!;
  const letra = (t: Treino | null) => (t ? letraDaDivisao(treinos.findIndex((x) => x.id === t.id)) : '');
  return (
    <View style={{ gap: 10 }}>
      <View accessibilityLabel="Semana de treinos" style={{ flexDirection: 'row' }}>
        {dias.map((d, i) => {
          const s = SINAIS[d.estado];
          const ehHoje = d.dia === hoje;
          const estado = s.texto || (d.previsto ? `previsto ${d.previsto.nome}` : 'sem treino previsto');
          return (
            <Pressable
              key={d.dia}
              accessibilityRole="button"
              accessibilityState={{ selected: d === aberto }}
              accessibilityLabel={`${DIAS_DA_SEMANA[i]}, ${Number(d.dia.slice(8))}${ehHoje ? ', hoje' : ''}: ${estado}`}
              onPress={() => setEscolhido(d.dia)}
              style={[locais.dia, d === aberto && { backgroundColor: cor.cartao }]}
            >
              <Txt tam={14} peso={ehHoje ? 'forte' : 'normal'} c={ehHoje ? cor.creme : cor.apoio}>
                {DIAS_DA_SEMANA[i].slice(0, 3)}
              </Txt>
              <View style={[locais.sinal, { backgroundColor: s.fundo, borderColor: s.borda }]}>
                {s.icone ? (
                  <Icone nome={s.icone} tam={20} c={s.tinta} />
                ) : (
                  <Txt tam={15} peso="forte" c={s.tinta}>
                    {letra(d.previsto)}
                  </Txt>
                )}
              </View>
              <Txt tam={14} peso={ehHoje ? 'forte' : 'normal'} c={ehHoje ? cor.creme : cor.apoio}>
                {Number(d.dia.slice(8))}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      <Detalhe dia={aberto} hoje={hoje} onAbrir={onAbrir} />
    </View>
  );
}

function Detalhe({ dia, hoje, onAbrir }: { dia: DiaDaSemana; hoje: Dia; onAbrir: (t: Treino) => void }) {
  const { estado, previsto, sessoes } = dia;
  const quando = dia.dia === hoje ? 'Hoje' : `${DIAS_DA_SEMANA[indiceNaSemana(dia.dia)]}, ${formatarDia(dia.dia).slice(0, 5)}`;
  const resumo = sessoes.length
    ? sessoes.length === 1
      ? 'treino concluído.'
      : `${sessoes.length} treinos concluídos.`
    : !previsto
      ? 'sem treino previsto.'
      : { pendente: `falta fazer ${previsto.nome}.`, perdido: `${previsto.nome} não foi feito.`, neutro: `previsto ${previsto.nome}.`, concluido: '' }[estado];
  return (
    <View style={locais.detalhe}>
      <View style={{ flex: 1 }}>
        <Txt>
          <Txt peso="forte">{quando}: </Txt>
          {resumo}
        </Txt>
        {sessoes.map((s) => (
          <Txt key={s.id} tam={15} c={cor.apoio}>
            {s.treinoNome}, {horarioDe(s)}
          </Txt>
        ))}
      </View>
      {previsto && !sessoes.length && <LinkTexto texto="Abrir" rotulo={`Abrir ${previsto.nome}`} onPress={() => onAbrir(previsto)} />}
    </View>
  );
}

const locais = StyleSheet.create({
  dia: { flex: 1, minWidth: 0, alignItems: 'center', gap: 6, paddingVertical: 8, borderRadius: 10 },
  sinal: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  detalhe: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
