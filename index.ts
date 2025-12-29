import { registerRootComponent } from 'expo';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import { saveNotificationToStorage } from './src/notification/useNotification';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

messaging().setBackgroundMessageHandler(async remoteMessage => {
  console.log('Message handled in the background!', remoteMessage);
  saveNotificationToStorage(remoteMessage);
  await Notifications.scheduleNotificationAsync({
  content: { title: remoteMessage.data?.title, body: remoteMessage.data?.body },
  trigger: null,
});
});
messaging().onMessage(async remoteMessage => {
  console.log('Message handled in the background!', remoteMessage);
  saveNotificationToStorage(remoteMessage);
})
messaging().onNotificationOpenedApp(async remoteMessage => {
  // istersen "read" işaretle
});
registerRootComponent(App);
