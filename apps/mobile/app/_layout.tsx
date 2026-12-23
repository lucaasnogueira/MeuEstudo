import { Archivo_400Regular, Archivo_600SemiBold, Archivo_800ExtraBold } from '@expo-google-fonts/archivo';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useCallback, useEffect } from 'react';
import { ProvedorLoja, useConta } from '@/loja';
import { F, useCores } from '@/tema';

void SplashScreen.preventAutoHideAsync();
function Rotas() {
  const c = useCores(), { dentro } = useConta();
  return <Stack screenOptions={{ headerStyle: { backgroundColor: c.campo }, headerTintColor: c.topo, headerShadowVisible: false, headerTitleStyle: { fontFamily: F.h, fontSize: 19 }, contentStyle: { backgroundColor: c.bg }, headerBackButtonDisplayMode: 'minimal' }}>
    <Stack.Protected guard={dentro}><Stack.Screen name="(abas)" options={{ headerShown: false }} /><Stack.Screen name="prova" options={{ title: 'Simulado' }} /><Stack.Screen name="resultado/[id]" options={{ title: 'Correção' }} /><Stack.Screen name="desempenho" options={{ title: 'Desempenho' }} /><Stack.Screen name="cartas" options={{ title: 'Cartas' }} /><Stack.Screen name="discursiva/index" options={{ title: 'Discursiva' }} /><Stack.Screen name="discursiva/[id]" options={{ title: 'Discursiva' }} /></Stack.Protected>
    <Stack.Protected guard={!dentro}><Stack.Screen name="entrar" options={{ headerShown: false }} /></Stack.Protected></Stack>;
}
export default function Raiz() {
  const c = useCores(), [fontes, erro] = useFonts({ Archivo_400Regular, Archivo_600SemiBold, Archivo_800ExtraBold }), abrir = useCallback(() => { void SplashScreen.hideAsync(); }, []);
  useEffect(() => { void SystemUI.setBackgroundColorAsync(c.bg); }, [c.bg]);
  if (!fontes && !erro) return null;
  return <><StatusBar style="light" /><ProvedorLoja aoAbrir={abrir}><Rotas /></ProvedorLoja></>;
}
