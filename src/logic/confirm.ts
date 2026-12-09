import { Alert, Platform } from 'react-native';

/** Demana confirmació (Alert en el mòbil, window.confirm en el navegador). */
export function confirm(title: string, message: string, okLabel: string, onOk: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onOk();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel·lar', style: 'cancel' },
    { text: okLabel, style: 'destructive', onPress: onOk },
  ]);
}
