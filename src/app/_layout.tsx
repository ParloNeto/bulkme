import { Anton_400Regular } from '@expo-google-fonts/anton/400Regular';
import { Barlow_400Regular } from '@expo-google-fonts/barlow/400Regular';
import { Barlow_500Medium } from '@expo-google-fonts/barlow/500Medium';
import { Barlow_600SemiBold } from '@expo-google-fonts/barlow/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { iniciarLoja, sincronizarAgora, useLoja } from '../dados/loja';
import { supabase } from '../dados/supabase';
import { Entrar } from '../telas/Entrar';
import { cor } from '../ui/tema';

void SplashScreen.preventAutoHideAsync();

export default function Raiz() {
  const [fontes, erroFontes] = useFonts({ Anton_400Regular, Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold });
  const carregado = useLoja((e) => e.carregado);
  const logado = useLoja((e) => !!e.usuario);
  const pronto = carregado && (fontes || !!erroFontes);

  useEffect(() => {
    iniciarLoja().catch((e) => console.error('Falha ao abrir os dados', e));
    const estado = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        if (Platform.OS !== 'web') void supabase.auth.startAutoRefresh();
        void sincronizarAgora();
      } else if (Platform.OS !== 'web') void supabase.auth.stopAutoRefresh();
    });
    const cadaMinuto = setInterval(() => {
      if (AppState.currentState === 'active') void sincronizarAgora();
    }, 60_000);
    return () => {
      estado.remove();
      clearInterval(cadaMinuto);
    };
  }, []);

  useEffect(() => {
    if (pronto) void SplashScreen.hideAsync();
  }, [pronto]);

  if (!pronto) return <View style={{ flex: 1, backgroundColor: cor.noite }} />;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {logado ? <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cor.noite } }} /> : <Entrar />}
    </SafeAreaProvider>
  );
}
