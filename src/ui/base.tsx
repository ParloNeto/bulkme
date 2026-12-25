import { Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, usePathname, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useLoja } from '../dados/loja';
import { formatarTempo } from '../dominio/treino';
import { cor, fonte, LARGURA_COMPUTADOR } from './tema';

export const horizonte = require('../../assets/marca/horizonte.png');
export const nomeBulkme = require('../../assets/marca/nome.png');
const logo = require('../../assets/marca/logo.png');

type Peso = 'normal' | 'medio' | 'forte';
type TxtProps = TextProps & { tam?: number; peso?: Peso; c?: string };

export function Txt({ tam = 16, peso = 'normal', c = cor.creme, style, ...p }: TxtProps) {
  return (
    <Text {...p} style={[{ fontFamily: fonte[peso], fontSize: tam, lineHeight: tam * 1.35, color: c }, style]} />
  );
}

export function Titulo({ tam = 34, c = cor.creme, style, ...p }: Omit<TxtProps, 'peso'>) {
  return (
    <Text
      accessibilityRole="header"
      {...p}
      style={[{ fontFamily: fonte.titulo, fontSize: tam, lineHeight: tam * 1.3, color: c }, style]}
    />
  );
}

/** Número grande que não é título da tela. */
export function Numero({ tam = 38, c = cor.sol, style, ...p }: Omit<TxtProps, 'peso'>) {
  return <Text {...p} style={[{ fontFamily: fonte.titulo, fontSize: tam, lineHeight: tam * 1.3, color: c }, style]} />;
}

const VARIANTES = {
  principal: { fundo: cor.sol, texto: cor.noite, borda: cor.sol },
  especial: { fundo: cor.laranja, texto: cor.noite, borda: cor.laranja },
  claro: { fundo: cor.creme, texto: cor.noite, borda: cor.creme },
  escuro: { fundo: cor.noite, texto: cor.creme, borda: cor.noite },
  contorno: { fundo: 'transparent', texto: cor.creme, borda: cor.creme },
  contornoEscuro: { fundo: 'transparent', texto: cor.noite, borda: cor.noite },
  nenhum: { fundo: 'transparent', texto: cor.creme, borda: 'transparent' },
} as const;

type BotaoProps = {
  texto: string;
  onPress: () => void;
  variante?: keyof typeof VARIANTES;
  alto?: boolean;
  desligado?: boolean;
  marcado?: boolean;
  rotulo?: string;
  style?: StyleProp<ViewStyle>;
};

export function Botao({ texto, onPress, variante = 'principal', alto, desligado, marcado, rotulo, style }: BotaoProps) {
  const v = VARIANTES[variante];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: desligado, selected: marcado }}
      disabled={desligado}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.botao,
        { backgroundColor: v.fundo, borderColor: v.borda, opacity: desligado ? 0.5 : pressed ? 0.8 : 1 },
        alto && { minHeight: 56 },
        style,
      ]}
    >
      <Txt peso="forte" c={v.texto} tam={alto ? 18 : 16} style={{ textAlign: 'center' }}>
        {texto}
      </Txt>
    </Pressable>
  );
}

export function LinkTexto({ texto, onPress, c = cor.sol, rotulo, style }: { texto: string; onPress: () => void; c?: string; rotulo?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={rotulo} onPress={onPress} style={[estilos.link, style]}>
      <Txt peso="forte" c={c}>
        {texto}
      </Txt>
    </Pressable>
  );
}

const DESENHOS = {
  subir: 'M4 12l6-6 6 6',
  descer: 'M4 8l6 6 6-6',
  remover: 'M5 5l10 10M15 5L5 15',
  feito: 'M4 11l4 4 8-9',
  traco: 'M5 10h10',
  alerta: 'M10 3L18 16.5H2ZM10 8v4M10 13.6v1.2',
  halter: 'M2 8v4M5 5v10M15 5v10M18 8v4M5 10h10',
} as const;

export function Icone({ nome, c = cor.apoio, tam = 20 }: { nome: keyof typeof DESENHOS; c?: string; tam?: number }) {
  return (
    <Svg width={tam} height={tam} viewBox="0 0 20 20" fill="none">
      <Path d={DESENHOS[nome]} stroke={c} strokeWidth={nome === 'feito' ? 2.6 : 2} />
    </Svg>
  );
}

export function BotaoIcone({ nome, rotulo, onPress, desligado }: { nome: keyof typeof DESENHOS; rotulo: string; onPress: () => void; desligado?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      disabled={desligado}
      onPress={onPress}
      style={[estilos.icone, desligado && { opacity: 0.3 }]}
    >
      <Icone nome={nome} />
    </Pressable>
  );
}

export function Campo({ rotulo, style, ...p }: TextInputProps & { rotulo: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Txt peso="forte">{rotulo}</Txt>
      <TextInput accessibilityLabel={rotulo} placeholderTextColor={cor.borda} {...p} style={[estilos.campo, style]} />
    </View>
  );
}

/** Opções lado a lado, uma escolhida. */
export function Opcoes<T extends string | number>({ valor, opcoes, onMudar, rotulo }: { valor: T; opcoes: { v: T; texto: string }[]; onMudar: (v: T) => void; rotulo: string }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={rotulo} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
      {opcoes.map((o) => {
        const on = o.v === valor;
        return (
          <Pressable
            key={o.v}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onMudar(o.v)}
            style={[estilos.opcao, on && { backgroundColor: cor.creme }]}
          >
            <Txt peso="forte" tam={15} c={on ? cor.noite : cor.creme}>
              {o.texto}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Degrade({ children, style, horizontal }: { children: ReactNode; style?: StyleProp<ViewStyle>; horizontal?: boolean }) {
  return (
    <LinearGradient colors={[cor.rosa, cor.laranja]} start={{ x: 0, y: 0 }} end={horizontal ? { x: 1, y: 0 } : { x: 0, y: 1 }} style={style}>
      {children}
    </LinearGradient>
  );
}

export function Horizonte() {
  // Alinha pela base, como na logo: o sol se põe na linha onde começa a Noite.
  // O corte tira só a faixa vazia acima do sol. A proporção fica na View, porque
  // na web a imagem sem altura definida usa a do arquivo e o sol sai ampliado.
  return (
    <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center', aspectRatio: 1000 / 590, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: cor.noite }}>
      <View style={{ width: '100%', aspectRatio: 1000 / 664 }}>
        <Image source={horizonte} accessibilityLabel="Sol com halter, da logo do BulkMe" style={{ width: '100%', height: '100%' }} />
      </View>
    </View>
  );
}

export function useAgora(ligado: boolean, intervalo = 250) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (!ligado) return;
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), intervalo);
    return () => clearInterval(t);
  }, [ligado, intervalo]);
  return agora;
}

const ABAS: { texto: string; href: Href; de: string[] }[] = [
  { texto: 'Treinos', href: '/', de: ['/', '/treino', '/plano', '/planos'] },
  { texto: 'Evolução', href: '/evolucao', de: ['/evolucao'] },
  { texto: 'Exercícios', href: '/exercicios', de: ['/exercicios', '/exercicio'] },
];

const naAba = (caminho: string, de: string[]) => de.some((d) => caminho === d || (d !== '/' && caminho.startsWith(`${d}/`)));

export function useComputador() {
  return useWindowDimensions().width >= LARGURA_COMPUTADOR;
}

function EmAndamento() {
  const ativo = useLoja((e) => e.ativo);
  const agora = useAgora(!!ativo && !ativo.fim, 1000);
  if (!ativo) return null;
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(ativo.fim ? '/resumo' : '/agora')}>
      <Degrade horizontal style={estilos.andamento}>
        <Txt peso="forte" c={cor.noite}>
          Treino em andamento, {formatarTempo((ativo.fim ?? agora) - ativo.inicio)}
        </Txt>
        <Txt peso="forte" c={cor.noite}>
          Voltar
        </Txt>
      </Degrade>
    </Pressable>
  );
}

/** Moldura das telas com menu: embaixo no celular, na lateral no computador. */
export function Tela({ children, topo, rodape, largo }: { children: ReactNode; topo?: ReactNode; rodape?: ReactNode; largo?: boolean }) {
  const computador = useComputador();
  const caminho = usePathname();
  const borda = useSafeAreaInsets();
  const abas = ABAS.map((a) => {
    const on = naAba(caminho, a.de);
    return (
      <Pressable
        key={a.texto}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        onPress={() => router.navigate(a.href)}
        style={computador ? [estilos.abaLado, on && { backgroundColor: cor.sol }] : [estilos.aba, on && { borderTopColor: cor.sol }]}
      >
        <Txt peso="forte" c={computador ? (on ? cor.noite : cor.creme) : on ? cor.sol : cor.apoio}>
          {a.texto}
        </Txt>
      </Pressable>
    );
  });
  return (
    <View style={{ flex: 1, flexDirection: computador ? 'row' : 'column', backgroundColor: cor.noite }}>
      {computador && (
        <View accessibilityRole="tablist" style={estilos.lateral}>
          <Image source={logo} accessibilityLabel="BulkMe, gestão de treinos" style={{ width: 220, height: 220, marginBottom: 8 }} />
          {abas}
        </View>
      )}
      <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
          {topo}
          <View style={[estilos.miolo, !topo && { paddingTop: 20 + borda.top }, computador && { maxWidth: largo ? 1200 : 760, padding: 32 }]}>
            {children}
          </View>
        </ScrollView>
        {rodape && <View style={[estilos.rodape, computador && { maxWidth: largo ? 1200 : 760, paddingHorizontal: 32 }]}>{rodape}</View>}
        <EmAndamento />
      </KeyboardAvoidingView>
      {!computador && (
        <View accessibilityRole="tablist" style={[estilos.abas, { paddingBottom: borda.bottom }]}>
          {abas}
        </View>
      )}
    </View>
  );
}

/** Confirmação própria: Alert do React Native não funciona no navegador. */
export function Confirmar({ aberto, titulo, texto, acao, onSim, onNao }: { aberto: boolean; titulo: string; texto: string; acao: string; onSim: () => void; onNao: () => void }) {
  return (
    <Modal visible={aberto} transparent animationType="fade" onRequestClose={onNao}>
      <View style={estilos.veu}>
        <View style={estilos.caixa}>
          <Titulo tam={26}>{titulo}</Titulo>
          <Txt c={cor.apoio}>{texto}</Txt>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <Botao texto="Cancelar" variante="contorno" onPress={onNao} style={{ flex: 1 }} />
            <Botao texto={acao} onPress={onSim} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export const voltar = (reserva: Href) => (router.canGoBack() ? router.back() : router.replace(reserva));

export const estilos = StyleSheet.create({
  botao: { minHeight: 48, borderRadius: 10, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  icone: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  campo: { minHeight: 48, borderWidth: 1, borderColor: cor.borda, borderRadius: 10, backgroundColor: cor.cartao, color: cor.creme, paddingHorizontal: 12, fontSize: 16, fontFamily: fonte.normal },
  opcao: { minHeight: 44, minWidth: 48, borderRadius: 8, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center' },
  miolo: { width: '100%', padding: 20, flexGrow: 1 },
  rodape: { width: '100%', paddingHorizontal: 20, paddingVertical: 12 },
  andamento: { minHeight: 52, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lateral: { width: 221, borderRightWidth: 1, borderRightColor: cor.linha, gap: 8 },
  abas: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: cor.linha },
  aba: { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', borderTopWidth: 4, borderTopColor: 'transparent' },
  abaLado: { minHeight: 48, marginHorizontal: 16, paddingHorizontal: 14, borderRadius: 10, justifyContent: 'center' },
  linha: { borderTopWidth: 1, borderTopColor: cor.linha },
  cartao: { backgroundColor: cor.cartao, borderRadius: 10, padding: 14 },
  veu: { flex: 1, backgroundColor: 'rgba(10,3,20,0.8)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  caixa: { width: '100%', maxWidth: 420, backgroundColor: cor.noite, borderWidth: 1, borderColor: cor.laranja, borderRadius: 16, padding: 20, gap: 8 },
});
