import { StyleSheet, Text, View } from 'react-native';

export default function PapierkorbScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Papierkorb</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0D0E11' },
  text: { color: '#fff', fontSize: 24 },
});
