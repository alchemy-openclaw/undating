// Cross-platform alert
// On native: uses react-native Alert.alert
// On web: uses window.alert / window.confirm

import { Platform } from 'react-native';

export interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export function showAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[],
): void {
  if (Platform.OS === 'web') {
    const msg = message ? `${title}\n\n${message}` : title;
    if (!buttons || buttons.length === 0) {
      window.alert(msg);
      return;
    }
    // If there are buttons with cancel + destructive/default, use confirm for the first action
    const cancelBtn = buttons.find((b) => b.style === 'cancel');
    const actionBtns = buttons.filter((b) => b.style !== 'cancel');

    if (actionBtns.length === 1 && cancelBtn) {
      // Two-button confirm dialog
      const confirmed = window.confirm(`${msg}\n\n${actionBtns[0].text}?`);
      if (confirmed) {
        actionBtns[0].onPress?.();
      } else {
        cancelBtn.onPress?.();
      }
      return;
    }
    // Single button alert
    if (buttons.length === 1) {
      window.alert(msg);
      buttons[0].onPress?.();
      return;
    }
    // Multi-button fallback: show alert, run first button
    window.alert(msg);
    buttons[0].onPress?.();
  } else {
    // Native: use RN Alert
    const { Alert } = require('react-native');
    Alert.alert(title, message, buttons as any);
  }
}
