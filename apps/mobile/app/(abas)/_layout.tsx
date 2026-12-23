import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { F, useCores } from '@/tema';

const ABAS = [['index', 'Painel'], ['simular', 'Simular'], ['revisar', 'Revisar'], ['historico', 'Histórico'], ['perfil', 'Perfil'], ['ajustes', 'Ajustes']] as const;
export default function Abas() {
  const c = useCores();
  return <Tabs screenOptions={{ headerStyle: { backgroundColor: c.campo }, headerTintColor: c.topo, headerShadowVisible: false, headerTitleStyle: { fontFamily: F.h, fontSize: 20 }, sceneStyle: { backgroundColor: c.bg }, tabBarActiveTintColor: c.pen, tabBarInactiveTintColor: c.mut, tabBarStyle: { backgroundColor: c.bg, borderTopColor: c.omr, borderTopWidth: 1.5 }, tabBarIconStyle: { height: 20 }, tabBarLabelStyle: { fontFamily: F.s, fontSize: 12 },
    tabBarIcon: ({ focused }) => <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: focused ? c.pen : c.omr, backgroundColor: focused ? c.pen : 'transparent' }} /> }}>{ABAS.map(([n, t]) => <Tabs.Screen key={n} name={n} options={{ title: t }} />)}</Tabs>;
}
