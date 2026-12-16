import { Stack } from 'expo-router';

export default function Layout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,                        
        contentStyle: { backgroundColor: '#0D0E11' },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="swipen" options={{ gestureEnabled: false }} />
      <Stack.Screen name="papierkorb" options={{ presentation: 'modal' }} />
      <Stack.Screen name="dateien" />
    </Stack>
  );
}