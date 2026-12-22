import { Pressable, StyleSheet, Text, View } from 'react-native';
import Icon, { type IconName } from './icon';
import { colors, radius } from '../helpers/theme';

type Props = {
  icon: IconName;
  title: string;
  subtitle: string;
  color: string;
  onPress: () => void;
};

export default function DirectoryCard({ icon, title, subtitle, color, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.iconBox, { backgroundColor: `${color}26` }]}>
        <Icon name={icon} size={22} color={color} />
      </View>
      <View>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48.5%', padding: 16, gap: 14, borderRadius: radius.medium,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  iconBox: { width: 44, height: 44, borderRadius: radius.small, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontSize: 16, fontWeight: '600' },
  subtitle: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  pressed: { opacity: 0.6, transform: [{ scale: 0.98 }] },
});
