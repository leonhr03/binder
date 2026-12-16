import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Layout from './src/_layout';

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <View style={styles.container}>
      <Layout/>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0E11',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
