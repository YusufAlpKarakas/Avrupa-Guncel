import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Platform,
  StatusBar,
} from 'react-native';
import RenderHtml from 'react-native-render-html';
import { useRoute } from '@react-navigation/native';
import Header from './Header';
import Footer from './Footer';
import TabBar from './TabBar';
import AsyncStorage from "@react-native-async-storage/async-storage";


const getFormattedDate = () => {
  const days = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  const months = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const now = new Date();
  return `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} ${days[now.getDay()]}`;
};

export default function FooterDetay({ navigation }: any) {
  const route = useRoute<any>();
  const { baslik, detay } = route.params;
    const [notificationCount, setNotificationCount] = useState(0);
  

   const NOTIFICATIONS_STORAGE_KEY = '@app_notifications';

const loadNotificationCount = async () => {
  try {
    const stored = await AsyncStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    const list = stored ? JSON.parse(stored) : [];
    const unreadCount = list.filter(n => !n.read).length; // okunmamışları say
    setNotificationCount(unreadCount);
  } catch (e) {
    console.log('❌ notificationCount okunamadı', e);
  }
};

useEffect(() => {
  const unsubscribe = navigation.addListener('focus', () => {
    loadNotificationCount(); // her ana sayfa açıldığında badge güncellenir
  });
  return unsubscribe;
}, [navigation]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={{ height: Platform.OS === 'android' ? StatusBar.currentHeight : 0 }} />

      {/* HEADER */}
      <Header
        navigation={navigation}
        getFormattedDate={getFormattedDate}
      />

      <ScrollView style={styles.container}>
        {/* BAŞLIK */}
        <View style={styles.titleContainer}>
          <Text style={styles.title}>{baslik}</Text>
        </View>

        {/* HTML DETAY */}
        <View style={styles.content}>
          <RenderHtml
            contentWidth={350}
            source={{ html: detay }}
          />
        </View>

        {/* FOOTER */}
        <Footer
          socialLinks={[
            { name: 'facebook', url: 'https://www.facebook.com/akibmedya' },
            { name: 'instagram', url: 'https://www.instagram.com/akibmedya' },
            { name: 'x', url: 'https://x.com/akibmedya' },
            { name: 'youtube', url: 'https://www.youtube.com/@akibmedya' },
          ]}
        />
      </ScrollView>
<TabBar
  navigation={navigation}
  notificationCount={notificationCount} // badge burada
  onClearNotifications={() => setNotificationCount(0)}
/> 
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  container: { flex: 1 },
  titleContainer: {
    padding: 15,
    backgroundColor: '#f5f5f5',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    padding: 15,
  },
});