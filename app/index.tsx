import { StyleSheet, Text, View, SafeAreaView } from 'react-native';

export default function StartScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.heading}>Start</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0E11' },
  heading: { color: '#fff', fontSize: 24 },
});
