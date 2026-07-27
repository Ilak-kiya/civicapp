import { View, ViewProps } from 'react-native';
import { Colors } from '../../constants/Colors';

export function ThemedView(props: ViewProps & { lightColor?: string; darkColor?: string }) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const backgroundColor = lightColor || Colors.light.background;

  return <View style={[{ backgroundColor }, style]} {...otherProps} />;
}