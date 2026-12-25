import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { DIAS_DA_SEMANA, formatarDia, indiceNaSemana, type Dia } from '../dominio/dias';
import { type DiaDaSemana, type EstadoDoDia } from '../dominio/plano';
import { Icone, Txt } from './base';
import { horarioDe } from './datas';
import { cor } from './tema';

const SINAIS = {
  concluido: { fundo: cor.sol, borda: cor.sol, icone: 'feito', tinta: cor.noite, texto: 'treino concluído' },
  pendente: { fundo: 'transparent', borda: cor.rosa, icone: 'alerta', tinta: cor.rosa, texto: 'treino pendente' },
  'sem-treino': { fundo: 'transparent', borda: cor.borda, icone: 'traco', tinta: cor.borda, texto: 'sem treino' },
  neutro: { fundo: 'transparent', borda: cor.linha, icone: null, tinta: cor.apoio, texto: 'ainda não chegou' },
} as const satisfies Record<EstadoDoDia, object>;

export function CalendarioSemana({ dias, hoje }: { dias: DiaDaSemana[]; hoje: Dia }) {
  const [escolhido, setEscolhido] = useState<Dia | null>(null);
  const aberto = dias.find((d) => d.dia === escolhido) ?? dias.find((d) => d.dia === hoje)!;
  return (
    <View style={{ gap: 10 }}>
      <View accessibilityLabel="Semana de treinos" style={{ flexDirection: 'row' }}>
        {dias.map((d, i) => {
          const s = SINAIS[d.estado];
          const ehHoje = d.dia === hoje;
          return (
            <Pressable
              key={d.dia}
              accessibilityRole="button"
              accessibilityState={{ selected: d === aberto }}
              accessibilityLabel={`${DIAS_DA_SEMANA[i]}, ${Number(d.dia.slice(8))}${ehHoje ? ', hoje' : ''}: ${s.texto}`}
              onPress={() => setEscolhido(d.dia)}
              style={[locais.dia, d === aberto && { backgroundColor: cor.cartao }]}
            >
              <Txt tam={14} peso={ehHoje ? 'forte' : 'normal'} c={ehHoje ? cor.creme : cor.apoio}>
                {DIAS_DA_SEMANA[i].slice(0, 3)}
              </Txt>
              <View style={[locais.sinal, { backgroundColor: s.fundo, borderColor: s.borda }]}>
                {s.icone && <Icone nome={s.icone} tam={20} c={s.tinta} />}
              </View>
              <Txt tam={14} peso={ehHoje ? 'forte' : 'normal'} c={ehHoje ? cor.creme : cor.apoio}>
                {Number(d.dia.slice(8))}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      <Detalhe dia={aberto} hoje={hoje} />
    </View>
  );
}

function Detalhe({ dia, hoje }: { dia: DiaDaSemana; hoje: Dia }) {
  const n = dia.sessoes.length;
  const quando = dia.dia === hoje ? 'Hoje' : `${DIAS_DA_SEMANA[indiceNaSemana(dia.dia)]}, ${formatarDia(dia.dia).slice(0, 5)}`;
  const resumo = n ? (n === 1 ? 'treino concluído.' : `${n} treinos concluídos.`) : dia.estado === 'pendente' ? 'você ainda não treinou.' : dia.dia > hoje ? 'ainda não chegou.' : 'sem treino registrado.';
  return (
    <View style={{ minHeight: 44, justifyContent: 'center' }}>
      <Txt>
        <Txt peso="forte">{quando}: </Txt>
        {resumo}
      </Txt>
      {dia.sessoes.map((s) => (
        <Txt key={s.id} tam={15} c={cor.apoio}>
          {s.treinoNome}, {horarioDe(s)}
        </Txt>
      ))}
    </View>
  );
}

const locais = StyleSheet.create({
  dia: { flex: 1, minWidth: 0, alignItems: 'center', gap: 6, paddingVertical: 8, borderRadius: 10 },
  sinal: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
