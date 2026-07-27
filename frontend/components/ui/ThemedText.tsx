import { Text, TextProps, StyleSheet } from 'react-native';
import { Colors } from '../../constants/Colors';

export function ThemedText(props: TextProps & { lightColor?: string; darkColor?: string }) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const color = lightColor || Colors.light.text;

  return <Text style={[{ color }, style]} {...otherProps} />;
}