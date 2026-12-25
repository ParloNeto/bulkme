import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { formatarNumero, lerNumero, passoDeCarga } from '../dominio/carga';
import type { ModoCarga, SerieFeita, Unidade } from '../dominio/tipos';
import { Icone, LinkTexto, Numero, Txt } from './base';
import { cor, fonte } from './tema';

type NumeroProps = { valor: number; passo: number; rotulo: string; decimal?: boolean; onMudar: (n: number) => void };

/** Número com botões de menos e mais. */
export function CampoNumero({ valor, passo, rotulo, decimal, onMudar }: NumeroProps) {
  // Guarda o texto digitado, para "22," não virar "22" no meio da digitação.
  const [texto, setTexto] = useState(formatarNumero(valor));
  useEffect(() => {
    setTexto((t) => (lerNumero(t) === valor && t !== '' ? t : formatarNumero(valor)));
  }, [valor]);
  const digitar = (t: string) => {
    const limpo = t.replace(decimal ? /[^\d.,]/g : /\D/g, '').slice(0, 6);
    setTexto(limpo);
    onMudar(lerNumero(limpo));
  };
  const somar = (d: number) => {
    const n = Math.max(0, Math.round((valor + d) * 100) / 100);
    setTexto(formatarNumero(n));
    onMudar(n);
  };
  return (
    <View style={estilos.numero}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Diminuir ${rotulo}`} onPress={() => somar(-passo)} style={estilos.passo}>
        <Txt tam={22}>−</Txt>
      </Pressable>
      <TextInput
        accessibilityLabel={rotulo}
        value={texto}
        onChangeText={digitar}
        onBlur={() => setTexto(formatarNumero(valor))}
        inputMode={decimal ? 'decimal' : 'numeric'}
        selectTextOnFocus
        style={estilos.entrada}
      />
      <Pressable accessibilityRole="button" accessibilityLabel={`Aumentar ${rotulo}`} onPress={() => somar(passo)} style={estilos.passo}>
        <Txt tam={22}>+</Txt>
      </Pressable>
    </View>
  );
}

type Props = {
  series: SerieFeita[];
  modo: ModoCarga;
  unidade: Unidade;
  onMudar: (s: SerieFeita[]) => void;
  /** Sem esta função, a coluna "Feita" não aparece (edição da ficha). */
  onMarcar?: (i: number) => void;
};

export function EditorSeries({ series, modo, unidade, onMudar, onMarcar }: Props) {
  const mudar = (i: number, p: Partial<SerieFeita>) => onMudar(series.map((s, k) => (k === i ? { ...s, ...p } : s)));
  const nomeReps = unidade === 'segundos' ? 'Segundos' : 'Repetições';
  return (
    <View style={{ gap: 8 }}>
      <View style={estilos.linha}>
        <View style={{ width: 36 }} />
        <Txt tam={14} c={cor.apoio} style={estilos.coluna}>
          {modo.porLado ? 'Kg por lado' : 'Carga (kg)'}
        </Txt>
        <Txt tam={14} c={cor.apoio} style={estilos.coluna}>
          {nomeReps}
        </Txt>
        {onMarcar && (
          <Txt tam={14} c={cor.apoio} style={{ width: 48, textAlign: 'center' }}>
            Feita
          </Txt>
        )}
      </View>
      {series.map((s, i) => {
        const n = i + 1;
        const ordem = series.slice(0, n).filter((x) => !x.aquecimento).length;
        return (
          <View key={i} style={estilos.linha}>
            <Pressable
              accessibilityRole="switch"
              accessibilityLabel={`Série ${n}, aquecimento`}
              accessibilityState={{ checked: s.aquecimento }}
              onPress={() => mudar(i, { aquecimento: !s.aquecimento })}
              style={[estilos.ordem, s.aquecimento && { backgroundColor: cor.laranja }]}
            >
              <Numero tam={18} c={s.aquecimento ? cor.noite : cor.creme}>
                {s.aquecimento ? 'Aq' : ordem}
              </Numero>
            </Pressable>
            <CampoNumero valor={s.kg} passo={passoDeCarga(s.kg, modo)} decimal rotulo={`carga da série ${n}`} onMudar={(kg) => mudar(i, { kg })} />
            <CampoNumero valor={s.reps} passo={unidade === 'segundos' ? 5 : 1} rotulo={`${nomeReps.toLowerCase()} da série ${n}`} onMudar={(reps) => mudar(i, { reps })} />
            {onMarcar && (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={`Série ${n} feita`}
                accessibilityState={{ checked: s.feita }}
                onPress={() => onMarcar(i)}
                style={[estilos.marcar, s.feita && { backgroundColor: cor.sol, borderColor: cor.sol }]}
              >
                <Icone nome="feito" tam={26} c={s.feita ? cor.noite : cor.borda} />
              </Pressable>
            )}
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <LinkTexto texto="Adicionar série" onPress={() => onMudar([...series, { ...series[series.length - 1], aquecimento: false, feita: false }])} />
        {series.length > 1 && <LinkTexto texto="Remover última" onPress={() => onMudar(series.slice(0, -1))} />}
      </View>
      <Txt tam={14} c={cor.apoio}>
        Toque no número da série para marcar aquecimento (Aq).
      </Txt>
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  coluna: { flex: 1, textAlign: 'center' },
  numero: { flex: 1, minWidth: 0, height: 48, flexDirection: 'row', borderWidth: 1, borderColor: cor.borda, borderRadius: 10, overflow: 'hidden', backgroundColor: cor.cartao },
  passo: { width: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: cor.cartaoAlto },
  entrada: { flex: 1, minWidth: 0, textAlign: 'center', fontSize: 18, fontFamily: fonte.forte, color: cor.creme, padding: 0 },
  ordem: { width: 36, height: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: cor.cartao },
  marcar: { width: 48, height: 48, borderRadius: 10, borderWidth: 2, borderColor: cor.borda, alignItems: 'center', justifyContent: 'center' },
});
