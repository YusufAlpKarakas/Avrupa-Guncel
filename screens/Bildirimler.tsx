import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  StatusBar,
  SafeAreaView,
  Alert,
  Linking,
  Animated,
  InteractionManager,
} from "react-native";
import Header from "./Header";
import Footer from "./Footer";
import TabBar from "./TabBar";
import messaging from '@react-native-firebase/messaging';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PermissionsAndroid } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

const BASE_URL = "https://app.akibmedya.com";
const NOTIFICATIONS_STORAGE_KEY = '@app_notifications';

export default function Bildirimler({ navigation }) {
  const [bildirimler, setBildirimler] = useState([]);
  const [loading, setLoading] = useState(true);

  const [ads, setAds] = useState([]);
  const [adsLoading, setAdsLoading] = useState(true);
  const headerAdIndex = useRef(0);
  const footerAdIndex = useRef(1);
  const headerFadeAnim = useRef(new Animated.Value(1)).current;
  const footerFadeAnim = useRef(new Animated.Value(1)).current;
  const [notificationCount, setNotificationCount] = useState(0);

  useEffect(() => {
  const unsubscribe = navigation.addListener('focus', async () => {
    // AsyncStorage’daki tüm bildirimleri okundu yap
    const stored = await AsyncStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    const list = stored ? JSON.parse(stored) : [];
    const updated = list.map(n => ({ ...n, read: true }));
    await AsyncStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));

    setNotificationCount(0); // badge sıfırla
    loadNotifications(); // kendi sayfa state’ini güncelle
  });

  return unsubscribe;
}, [navigation]);

const unsubscribe = messaging().onMessage(async remoteMessage => {
  console.log("Yeni Bildirim Geldi:", remoteMessage);

  await saveNotificationToStorage(remoteMessage);

  // AsyncStorage’dan unread sayısını al ve TabBar’a gönder
  const stored = await AsyncStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
  const list = stored ? JSON.parse(stored) : [];
  const unreadCount = list.filter(n => !n.read).length;
  setNotificationCount(unreadCount);

  loadNotifications(); // kendi sayfanı güncelle
});

const loadNotifications = async () => {
  try {
    const storedNotifications = await AsyncStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    const parsed = storedNotifications ? JSON.parse(storedNotifications) : [];
    setBildirimler(parsed.reverse().slice(0, 20));
    setLoading(false);
  } catch (e) {
    console.error("Bildirimler yüklenirken hata:", e);
    setLoading(false);
  }
};


  useEffect(() => {
    requestPermission();
    getToken();
    loadNotifications();
    fetchAds();

    const unsubscribe = messaging().onMessage(async remoteMessage => {
      console.log("Yeni Bildirim Geldi:", remoteMessage);
      saveNotificationToStorage(remoteMessage);
      loadNotifications();
    });

    return () => unsubscribe();
  }, []);

  const requestPermission = async () => {
    try {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );
      if (result === PermissionsAndroid.RESULTS.GRANTED) {
        await messaging().subscribeToTopic('all');
        console.log('Permission granted');
      } else {
        console.log('Permission Denied');
      }
    } catch (e) {
      console.log("Bildirim izin hatası:", e);
    }
  };

  const getToken = async () => {
    try {
      const token = await messaging().getToken();
      console.log('FCM token: ', token);
    } catch (error) {
      console.log('Hata token alınamadı:', error);
    }
  };

const MAX_NOTIFICATION = 20;

async function saveNotificationToStorage(notification) {
  try {
    const existingNotificationsJson = await AsyncStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    let existingNotifications = existingNotificationsJson
      ? JSON.parse(existingNotificationsJson)
      : [];

    // HER ZAMAN UNIQUE ID
    const notificationId = `${Date.now()}-${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    const newNotification = {
      id: notificationId,
      title: notification.data?.title || 'Başlıksız Bildirim',
      body: notification.notification?.body || 'İçerik Bulunamadı',
      data: notification.data || {},
      date: new Date().toISOString(),
      read: false,
    };

    // Yeni bildirimi sona ekle
    existingNotifications.push(newNotification);

    // 20'yi geçerse en eskileri sil
    if (existingNotifications.length > MAX_NOTIFICATION) {
      existingNotifications = existingNotifications.slice(
        existingNotifications.length - MAX_NOTIFICATION
      );
    }

    await AsyncStorage.setItem(
      NOTIFICATIONS_STORAGE_KEY,
      JSON.stringify(existingNotifications)
    );

  } catch (e) {
    console.error("Bildirim kaydedilirken hata:", e);
  }
}





  const deleteNotification = async (id) => {
    try {
      const stored = await AsyncStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
      let list = stored ? JSON.parse(stored) : [];

      const filtered = list.filter(item => item.id !== id);
      await AsyncStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(filtered));

      setBildirimler(filtered);
    } catch (e) {
      console.log("Silme hatası:", e);
    }
  };

  const getFormattedDate = () => {
    const now = new Date();
    return now.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
  };

  const handleLink = (url) => {
    Linking.openURL(url).catch(() => Alert.alert("Hata", "Link açılamadı"));
  };
  const clearUnreadCount = async () => {
  await AsyncStorage.setItem(UNREAD_COUNT_KEY, "0");
  setNotificationCount(0);
};


  const renderRightActions = (item) => (
    <View style={{ flexDirection: "row" }}>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => deleteNotification(item.id)}
      >
        <Icon name="trash-can" size={24} color="#fff" />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.closeButton}
        onPress={() => deleteNotification(item.id)}
      >
        <Icon name="close" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );

  const renderItem = ({ item }) => (
    <Swipeable renderRightActions={() => renderRightActions(item)}>
      <View style={styles.card}>

        <TouchableOpacity
          style={styles.closeAbsolute}
          onPress={() => deleteNotification(item.id)}
        >
          <Icon name="close" size={22} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity
          style={{ flex: 1 }}
          onPress={() => Alert.alert(item.title, item.body)}
        >
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.desc}>{item.body}</Text>
          <Text style={styles.date}>
            {new Date(item.date).toLocaleString("tr-TR")}
          </Text>
        </TouchableOpacity>

      </View>
    </Swipeable>
  );

  const fetchAds = async () => {
    try {
      const response = await fetch(`${BASE_URL}/wp-json/wp/v2/reklam`);
      const json = await response.json();
      const sortedAds = json.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setAds(sortedAds);
    } catch (error) {
      console.log("Reklam Hatası:", error.message);
    } finally {
      setAdsLoading(false);
    }
  };

  useEffect(() => {
    if (ads.length < 2) return;

    const headerInterval = setInterval(() => {
      InteractionManager.runAfterInteractions(() => {
        Animated.timing(headerFadeAnim, { toValue: 0, duration: 800, useNativeDriver: true }).start(() => {
          headerAdIndex.current = (headerAdIndex.current + 1) % ads.length;
          Animated.timing(headerFadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }).start();
        });
      });
    }, 8000);

    const footerInterval = setInterval(() => {
      InteractionManager.runAfterInteractions(() => {
        Animated.timing(footerFadeAnim, { toValue: 0, duration: 800, useNativeDriver: true }).start(() => {
          footerAdIndex.current = (footerAdIndex.current + 1) % ads.length;
          Animated.timing(footerFadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }).start();
        });
      });
    }, 8000);

    return () => {
      clearInterval(headerInterval);
      clearInterval(footerInterval);
    };
  }, [ads]);

  const renderAdHeader = () => {
    if (adsLoading || !ads.length) return null;
    const ad = ads[headerAdIndex.current];
    if (!ad?.acf?.reklam_gorseli2) return null;

    return (
      <TouchableOpacity
        style={styles.reklamContainer}
        onPress={async () => {
          const url = ad.acf?.reklam_linki;
          if (url && (await Linking.canOpenURL(url))) Linking.openURL(url);
        }}
      >
        <Animated.Image
          source={{ uri: ad.acf.reklam_gorseli2 }}
          style={[styles.reklamImage, { opacity: headerFadeAnim }]}
        />
      </TouchableOpacity>
    );
  };

  const renderAdFooter = () => {
    if (adsLoading || !ads.length) return null;
    const ad = ads[footerAdIndex.current];
    if (!ad?.acf?.reklam_gorseli2) return null;

    return (
      <TouchableOpacity
        style={styles.reklamContainer}
        onPress={async () => {
          const url = ad.acf?.reklam_linki;
          if (url && (await Linking.canOpenURL(url))) Linking.openURL(url);
        }}
      >
        <Animated.Image
          source={{ uri: ad.acf.reklam_gorseli2 }}
          style={[styles.reklamImage, { opacity: footerFadeAnim }]}
        />
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#d32f2f" />
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <View style={{ height: Platform.OS === "android" ? StatusBar.currentHeight : 0 }} />

      <Header
        navigation={navigation}
        getFormattedDate={getFormattedDate}
        onSearchPress={() => Alert.alert("Arama", "Arama butonuna tıklandı.")}
      />

      {renderAdHeader()}

      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>Bildirimler</Text>
      </View>

      <FlatList
        data={bildirimler}
        renderItem={renderItem}
keyExtractor={(item, index) =>
  item?.id ? String(item.id) : `fallback-${index}`
}        contentContainerStyle={{ padding: 10, paddingBottom: 80 }}
        ListEmptyComponent={<Text style={styles.emptyText}>Henüz bildirim bulunmuyor.</Text>}
        ListFooterComponent={
          <View>
            {renderAdFooter()}

            <Footer
              socialLinks={[
              { name: "facebook", url: "https:\/\/www.facebook.com\/akibmedya" },
              { name: "instagram", url: "https:\/\/www.instagram.com\/akibmedya"},
              { name: "youtube", url: "https:\/\/www.youtube.com\/@akibmedya"},
              { name: "x", url: "https:\/\/x.com\/akibmedya"},
              ]}
              handlePress={handleLink}
            />
          </View>
        }
      />

      {/* notificationCount propunu gönderiyoruz */}
<TabBar
  navigation={navigation}
  notificationCount={notificationCount}
  onClearNotifications={() => setNotificationCount(0)}
/>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: "center", alignItems: "center" },
  pageHeader: { paddingHorizontal: 15, paddingVertical: 10, backgroundColor: "#f5f5f5", borderBottomWidth: 1, borderBottomColor: "#ddd" },
  pageTitle: { fontSize: 18, fontWeight: "bold", color: "#d32f2f" },
  card: { backgroundColor: "#fff", marginBottom: 10, borderRadius: 8, padding: 12, elevation: 2, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  title: { fontSize: 16, fontWeight: "bold", color: "#333" },
  desc: { fontSize: 13, color: "#555", marginTop: 4 },
  date: { fontSize: 12, color: "#999", marginTop: 6 },
  emptyText: { textAlign: "center", color: "#888", marginTop: 30, fontSize: 15 },

  deleteButton: { backgroundColor: "#d32f2f", justifyContent: "center", alignItems: "center", width: 60 },
  closeButton: { backgroundColor: "#555", justifyContent: "center", alignItems: "center", width: 60 },

  reklamContainer: { marginHorizontal: 15, marginBottom: 15, borderRadius: 12, overflow: "hidden" },
  reklamImage: { width: "100%", height: 80, resizeMode: "stretch" },
  closeAbsolute: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "#d32f2f",
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10
  }
});
