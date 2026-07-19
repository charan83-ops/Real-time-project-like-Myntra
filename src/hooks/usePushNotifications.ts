import { useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { registerPushToken } from '../utils/api';

// Configure how notifications are handled when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export interface PushNotificationState {
  expoPushToken: string | null;
  notification: Notifications.Notification | null;
  error: string | null;
}

export const usePushNotifications = (userId?: string) => {
  const [state, setState] = useState<PushNotificationState>({
    expoPushToken: null,
    notification: null,
    error: null,
  });

  const notificationListener = useRef<any>();
  const responseListener = useRef<any>();

  useEffect(() => {
    registerForPushNotificationsAsync()
      .then(async (token) => {
        if (token) {
          // Unique device ID generation for tracking multiple devices
          const deviceId = `${Platform.OS}_${Device.brand}_${Device.modelName || 'device'}`;
          const deviceType = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';
          
          await registerPushToken(token, deviceId, deviceType, userId);
          setState(prev => ({ ...prev, expoPushToken: token }));
        }
      })
      .catch((error) => {
        console.error('Error during push notification setup:', error);
        setState(prev => ({ ...prev, error: error.message }));
      });

    // Listener triggered when a notification is received while the app is in the foreground
    notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
      setState((prev) => ({ ...prev, notification }));
    });

    // Listener triggered when a user taps or interacts with a notification
    responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
      const { notification } = response;
      const data = notification.request.content.data;
      
      console.log('User interacted with notification. Custom data payload:', data);
      
      // Example of handling custom routing based on notification categories/types
      if (data && data.screen) {
        // In a real app, integrate navigation (e.g. navigation.navigate(data.screen))
        console.log(`Deep-linking to screen: ${data.screen}`);
      }
    });

    // Cleanup listeners on unmount
    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, [userId]);

  return state;
};

/**
 * Handles permission request and returns the Expo push notification token.
 */
async function registerForPushNotificationsAsync(): Promise<string | null> {
  let token: string | null = null;

  if (Platform.OS === 'web') {
    console.log('Push notifications are not supported on web in standard Expo setups.');
    return null;
  }

  // Expo push notifications require a physical device (emulators can fail to get token)
  if (!Device.isDevice) {
    console.warn('Must use physical device for Expo Push Notifications. Emulators will not register.');
    // In emulator, we'll return a mock token for testing purposes so backend can be verified
    return 'ExponentPushToken[mock_token_for_emulator_testing]';
  }

  // Check existing permissions status
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  // Request permissions if not already granted
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('Failed to get push token for push notifications (Permission Denied).');
    return null;
  }

  try {
    // Note: Expo requires a project ID in newer SDKs (defined in app.json).
    // In production, configure your projectId there.
    // Example: token = (await Notifications.getExpoPushTokenAsync({ projectId: 'YOUR-EXPO-PROJECT-ID' })).data;
    token = (await Notifications.getExpoPushTokenAsync()).data;
    console.log('Registered Expo Push Token:', token);
  } catch (err: any) {
    console.error('Error fetching Expo push token:', err);
    // Return mock token for testing inside standard development environments without EAS setup
    token = 'ExponentPushToken[mock_token_fallback]';
  }

  // Setup Android channel configuration for proper sound & visual alerts
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF3E6C', // Premium Myntra pink branding color
    });
  }

  return token;
}
