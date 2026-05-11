// Paleta de colores: azul oscuro y blanco con acentos verde/amarillo
export const colors = {
  primary: '#1E3A8A',        // Azul oscuro
  primaryDark: '#172554',
  primaryLight: '#3B82F6',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  border: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#64748B',
  textInverse: '#FFFFFF',
  // Acentos
  green: '#10B981',
  greenLight: '#D1FAE5',
  yellow: '#F59E0B',
  yellowLight: '#FEF3C7',
  red: '#EF4444',
  redLight: '#FEE2E2',
  purple: '#8B5CF6',
  purpleLight: '#EDE9FE',
  orange: '#F97316',
  orangeLight: '#FFEDD5',
  gray: '#94A3B8',
  grayLight: '#F1F5F9',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};

export const ATTENDANCE_STATES = [
  { key: 'presente', label: 'Presente', icon: 'checkmark-circle', color: colors.green, bg: colors.greenLight },
  { key: 'falla', label: 'Falla', icon: 'close-circle', color: colors.red, bg: colors.redLight },
  { key: 'retardo', label: 'Retardo', icon: 'time', color: colors.yellow, bg: colors.yellowLight },
  { key: 'uniforme', label: 'Falla Uniforme', icon: 'shirt', color: colors.gray, bg: colors.grayLight },
  { key: 'evasion', label: 'Evasión', icon: 'walk', color: colors.purple, bg: colors.purpleLight },
  { key: 'disciplina', label: 'Falla Disciplina', icon: 'warning', color: colors.orange, bg: colors.orangeLight },
] as const;

export type AttendanceStateKey = typeof ATTENDANCE_STATES[number]['key'];
