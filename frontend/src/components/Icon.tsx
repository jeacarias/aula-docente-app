import React from 'react';
import { Text, TextStyle, StyleProp, View } from 'react-native';

// Mapa de nombres de Ionicons -> emoji/Unicode (sin dependencia de fuente externa)
const ICONS: Record<string, string> = {
  'mic': '🎤',
  'mic-outline': '🎤',
  'stop': '⏹',
  'arrow-back': '←',
  'arrow-forward': '→',
  'chevron-back': '‹',
  'chevron-forward': '›',
  'chevron-up': '˄',
  'chevron-down': '˅',
  'close': '✕',
  'close-circle': '⊗',
  'add': '+',
  'add-circle': '⊕',
  'camera': '📷',
  'camera-outline': '📷',
  'trash': '🗑',
  'trash-outline': '🗑',
  'save': '💾',
  'book': '📕',
  'book-outline': '📖',
  'calendar': '📅',
  'calendar-outline': '📅',
  'people': '👥',
  'people-outline': '👥',
  'person': '👤',
  'person-outline': '👤',
  'person-add': '👤',
  'person-add-outline': '👤',
  'checkbox': '☑',
  'checkbox-outline': '☐',
  'square-outline': '☐',
  'checkmark': '✓',
  'checkmark-circle': '✓',
  'checkmark-done': '✓',
  'checkmark-done-circle-outline': '✓',
  'time': '🕐',
  'time-outline': '🕐',
  'shirt': '👕',
  'shirt-outline': '👕',
  'walk': '🚶',
  'walk-outline': '🚶',
  'warning': '⚠',
  'warning-outline': '⚠',
  'bar-chart': '📊',
  'bar-chart-outline': '📊',
  'document': '📄',
  'document-text': '📄',
  'document-text-outline': '📄',
  'share-social': '📤',
  'share-social-outline': '📤',
  'share': '📤',
  'send': '➤',
  'send-outline': '➤',
  'sparkles': '✨',
  'sparkles-outline': '✨',
  'bulb': '💡',
  'bulb-outline': '💡',
  'ellipse': '●',
  'ellipse-outline': '○',
  'cloud-download': '⬇',
  'cloud-download-outline': '⬇',
  'list': '☰',
  'list-outline': '☰',
  'menu': '☰',
  'home': '🏠',
  'settings': '⚙',
  'search': '🔍',
  'star': '★',
  'star-outline': '☆',
  'heart': '♥',
  'heart-outline': '♡',
  'pencil': '✎',
  'create': '✎',
  'create-outline': '✎',
  'eye': '👁',
  'eye-outline': '👁',
};

export type IoniconsProps = {
  name: string;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
};

export function Ionicons({ name, size = 18, color = '#000', style }: IoniconsProps) {
  const ch = ICONS[name] || '•';
  return (
    <View style={{ width: size + 4, height: size + 4, alignItems: 'center', justifyContent: 'center' }}>
      <Text
        allowFontScaling={false}
        style={[
          { fontSize: size, color, lineHeight: size + 4, textAlign: 'center', includeFontPadding: false },
          style,
        ]}
      >
        {ch}
      </Text>
    </View>
  );
}

export default Ionicons;
