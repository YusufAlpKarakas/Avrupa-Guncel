import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import { Platform, Alert, Linking } from 'react-native';

async function registerForPushNotificationsAsync() {
  if (!Device.isDevice) {
    Alert.alert('Bildirim için fiziksel cihaz gerekiyor.');
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    Alert.alert(
      'Bildirim İzni Gerekli',
      'Lütfen ayarlardan bildirim izni verin.',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Ayarları Aç',
          onPress: () => {
            if (Platform.OS === 'ios') Linking.openURL('app-settings:');
            else Linking.openSettings();
          },
        },
      ]
    );
    return null;
  }

  const token = (await Notifications.getExpoPushTokenAsync()).data;
  console.log('Expo Push Token:', token);

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  return token;
}

export const useHaberKontrol = () => {
useEffect(() => {
  const init = async () => {
    const token = await registerForPushNotificationsAsync();

    if (token) {
      try {
        await fetch('http://192.168.1.165:3000/kayit-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });
        console.log('Token backend’e kaydedildi');
      } catch (error) {
        console.log('Token kayıt hatası:', error);
      }
    }
  };

  init();
}, []);

};