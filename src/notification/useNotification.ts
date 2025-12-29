import React, { Component, useEffect } from 'react'
import { Text, View } from 'react-native'
import messaging from '@react-native-firebase/messaging';
import {PermissionsAndroid} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
const NOTIFICATIONS_STORAGE_KEY = '@app_notifications';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const requestPermission=async()=>{
    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
    });
    }
  const result= await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  if(result==PermissionsAndroid.RESULTS.GRANTED){
   await messaging().subscribeToTopic('all')
    console.log('Permission granted')
  }
  else
  {
        console.log('Permission Denied')
  }
}

const getToken=async()=>{
    try {
        const token=await messaging().getToken()
        console.log('FMC token: ',token)
    } catch (error) {
        console.log('Hata token alınamadı:', error)
    }
}

export const useNotification = ()=>{
    useEffect(()=>{
        requestPermission()
        getToken()
    },[])
}

export async function saveNotificationToStorage(notification) {
  try {
    const existingNotificationsJson = await AsyncStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    let existingNotifications = existingNotificationsJson ? JSON.parse(existingNotificationsJson) : [];

    const notificationId = notification.messageId;

    if (existingNotifications.some(notif => notif.id === notificationId)) {
      console.log(`Bildirim zaten depoda mevcut: ${notificationId}`);
      return;
    }

const newNotification = {
  id: notification.messageId,
  title: notification.notification?.title || notification.data?.title || 'Başlıksız Bildirim',
  body: notification.notification?.body || notification.data?.body || 'İçerik Bulunamadı',
  data: notification.data || {},
  date: new Date().toISOString(),
  read: false,
};

      console.log("Yeni Bildirim", newNotification)
    existingNotifications.push(newNotification);
    await AsyncStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(existingNotifications));
    console.log("Bildirim AsyncStorage'a kaydedildi:", newNotification.title);
  } catch (e) {
    console.error("Bildirim AsyncStorage'a kaydedilirken hata:", e);
  }
}
