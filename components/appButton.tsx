import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius } from '../helpers/theme';

type Props = { title: string; onPress: () => void; color?: string; disabled?: boolean };

export default function AppButton({ title, onPress, color = colors.surfaceRaised, disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.button, { backgroundColor: color, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }]}
    >
      <Text style={styles.text}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { paddingVertical: 15, paddingHorizontal: 20, borderRadius: radius.small, alignItems: 'center' },
  text: { color: colors.text, fontSize: 16, fontWeight: '600' },
});
