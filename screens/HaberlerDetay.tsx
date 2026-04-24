import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, Image,
  ScrollView, ActivityIndicator, Alert, Dimensions,
  TouchableOpacity, Share, SafeAreaView, Platform, StatusBar, Linking, Animated
} from 'react-native';
import RenderHtml from 'react-native-render-html';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Header from './Header';
import TabBar from './TabBar';
import Footer from './Footer';
import AsyncStorage from '@react-native-async-storage/async-storage';


const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function HaberlerDetay({ route, navigation }) {
  const { id, slug } = route.params || {};
  const [loading, setLoading] = useState(true);
  const [haber, setHaber] = useState<any>(null);
  const [ads, setAds] = useState<any[]>([]);
  const [adsLoading, setAdsLoading] = useState(true);
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const [notificationCount, setNotificationCount] = useState(0);

  useEffect(() => {
    fetchHaberDetay();
    fetchAds();
  }, []);

  // --- Reklam otomatik geçiş + fade efekti ---
  useEffect(() => {
    if (ads.length > 1) {
      const interval = setInterval(() => {
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }).start(() => {
          setCurrentAdIndex(prev => (prev + 1) % ads.length);
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }).start();
        });
      }, 8000);
      return () => clearInterval(interval);
    }
  }, [ads]);

const fetchHaberDetay = async () => {
  try {
    let url = "";

    if (slug) {
      url = `https://app.akibmedya.com/kategoriler/detay?slug=${slug}`;
    } else if (id) {
      url = `https://app.akibmedya.com/kategoriler/detay?id=${id}`;
    } else {
      throw new Error("Parametre bulunamadı");
    }

    console.log("API URL:", url);

    const response = await fetch(url);
    const json = await response.json();

    if (json.hata === 0) {
      setHaber(json.veri);
    } else {
      Alert.alert("Hata", json.hata_mesaj || "Detay alınamadı");
    }

  } catch (error: any) {
    Alert.alert("Bağlantı Hatası", error.message);
  } finally {
    setLoading(false);
  }
};

  const fetchAds = async () => {
    try {
      const response = await fetch('https://app.akibmedya.com/reklamlar/index');
      const json = await response.json();
      if (json.length > 0) setAds(json);
    } catch (error) {
      console.log("Reklam yüklenemedi:", error);
    } finally {
      setAdsLoading(false);
    }
  };

  const getFormattedDate = () => {
    const days = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
    const months = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
    const now = new Date();
    return `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} ${days[now.getDay()]}`;
  };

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

  const handleSave = async () => {
    try {
      const saved = await AsyncStorage.getItem("kaydedilenler");
      let savedList = saved ? JSON.parse(saved) : [];

      if (!savedList.find((item: any) => item.id === haber.id)) {
        savedList.push({
          id: haber.id,
          baslik: haber.baslik,
          resim: haber.resim,
          tarih: haber.tarih
        });
        await AsyncStorage.setItem("kaydedilenler", JSON.stringify(savedList));
        Alert.alert("Kaydedildi", "Haber favorilere kaydedildi!");
      } else Alert.alert("Zaten Kayıtlı", "Bu haber zaten kaydedilmiş.");
    } catch (error) {
      Alert.alert("Hata", "Kaydedilirken sorun oluştu");
    }
  };

const handleShare = async () => {
  try {
    let slug = "";

    if (haber.url) {
      // Baştaki http/https varsa temizle
      slug = haber.url
        .replace("https://avrupaguncel.com/", "")
        .replace("https://avrupaguncel.com/", "")
        .replace(/^\/+/, "");
    }

    const shareUrl = `https://avrupaguncel.com/${slug}`;

    await Share.share({
      message: `${haber.baslik}\n\n${shareUrl}`,
    });

  } catch (error) {
    Alert.alert("Hata", "Paylaşım yapılamadı");
  }
};

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#333" />
      </View>
    );
  }

  if (!haber) {
    return (
      <View style={styles.loading}>
        <Text>Detay bulunamadı.</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={{ height: Platform.OS === "android" ? StatusBar.currentHeight : 0 }} />

      <View style={styles.container}>
        <Header navigation={navigation} getFormattedDate={getFormattedDate} onSearchPress={() => {}} />

        <View style={styles.pageTitleContainer}>
          <Text style={styles.pageTitle}>Haber Detay</Text>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 80 }}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color="#333" />
            <Text style={styles.backText}>Geri</Text>
          </TouchableOpacity>

          {/* --- ÜST REKLAM --- */}
          {adsLoading ? (
            <ActivityIndicator size="small" color="#333" style={{ marginVertical: 10 }} />
          ) : (
            ads.length > 0 && (
              <TouchableOpacity
                style={styles.reklamContainer}
                onPress={() => {
                  const url = ads[currentAdIndex]?.acf?.reklam_linki;
                  if (url) Linking.openURL(url);
                }}
              >
                <Animated.Image
                  source={{ uri: ads[currentAdIndex]?.acf?.reklam_gorseli2 }}
                  style={[styles.reklamImage, { opacity: fadeAnim }]}
                />
              </TouchableOpacity>
            )
          )}

          {haber.resim && <Image source={{ uri: haber.resim }} style={styles.image} />}

          <View style={{
            backgroundColor:"#fff",
            borderTopLeftRadius:30,
            borderTopRightRadius:30,
            marginTop:-30,
            marginHorizontal:6,
            paddingVertical:20
          }}>
            <View style={styles.infoRow}>
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.actionButton} onPress={handleSave}>
                  <Icon name="bookmark-outline" size={22} color="#fff" style={{backgroundColor:"#850016ff", padding:4, borderRadius:20}} />
                  <Text style={styles.actionText}>Kaydet</Text>
                </TouchableOpacity>

                <View style={{height:2,width:"60%",backgroundColor:"green"}} />

                <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
                  <Icon name="share-variant" size={22} color="#fff" style={{backgroundColor:"#ff9f32ff",padding:4, borderRadius:20}} />
                  <Text style={styles.actionText}>Paylaş</Text>
                </TouchableOpacity>
              </View>

              <View style={{marginLeft:10}}>
                <Text style={styles.title}>{haber.baslik}</Text>
                <Text style={styles.date}>{haber.tarih}</Text>
              </View>
            </View>

            {haber.description && (
              <View style={styles.htmlContainer}>
                <RenderHtml contentWidth={SCREEN_WIDTH - 30} source={{ html: haber.description }} baseStyle={{ fontSize: 15, color: '#7e7e7eff', lineHeight: 22 }} />
              </View>
            )}

            {haber.detay && (
              <View style={styles.htmlContainer}>
                <RenderHtml contentWidth={SCREEN_WIDTH - 30} source={{ html: haber.detay }} baseStyle={{color:"#7e7e7eff",lineHeight: 22}} />
              </View>
            )}
          </View>

          {/* --- ALT REKLAM --- */}
          {adsLoading ? (
            <ActivityIndicator size="small" color="#333" style={{ marginVertical: 10 }} />
          ) : (
            ads.length > 0 && (
              <TouchableOpacity
                style={styles.reklamContainer}
                onPress={() => {
                  const url = ads[currentAdIndex]?.acf?.reklam_linki;
                  if (url) Linking.openURL(url);
                }}
              >
                <Animated.Image
                  source={{ uri: ads[currentAdIndex]?.acf?.reklam_gorseli2 }}
                  style={[styles.reklamImage, { opacity: fadeAnim }]}
                />
              </TouchableOpacity>
            )
          )}

          <Footer
            socialLinks={[
              { name: "facebook", url: "https:\/\/www.facebook.com\/akibmedya" },
              { name: "instagram", url: "https:\/\/www.instagram.com\/akibmedya"},
              { name: "youtube", url: "https:\/\/www.youtube.com\/@akibmedya"},
              { name: "x", url: "https:\/\/x.com\/akibmedya"},
            ]}
          />
        </ScrollView>
         </View>
         <TabBar
  navigation={navigation}
  notificationCount={notificationCount} // badge burada
  onClearNotifications={() => setNotificationCount(0)}
/> 
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },
  container: { flex: 1, backgroundColor: '#fff' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  backButton: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, paddingHorizontal: 15, marginTop: 10 },
  backText: { marginLeft: 5, fontSize: 16, color: '#333' },
  image: { width: SCREEN_WIDTH - 30, height: SCREEN_WIDTH * 0.6, borderRadius: 12, marginHorizontal: 15, marginBottom: 15, resizeMode: 'cover' },
  infoRow: { flexDirection: 'row', justifyContent:"center", alignItems: "center", paddingHorizontal:20, marginHorizontal:30 },
  title: { fontSize: 19, fontWeight: 'bold', color: '#333', marginBottom: 2 },
  date: { fontSize: 12, color: '#999' },
  actionRow: { flexDirection: "column", backgroundColor:"#f3d0ee4f", padding:12, alignItems:"center" },
  actionButton: { flexDirection: "column", justifyContent:"center", alignItems: 'center', margin:5 },
  actionText: { fontSize: 14, color: '#333' },
  htmlContainer: { marginBottom: 15, paddingHorizontal: 15 },
  pageTitleContainer: { paddingHorizontal: 15, paddingVertical: 10, backgroundColor: "#f7f7f7", borderBottomWidth: 1, borderBottomColor: "#e0e0e0" },
  pageTitle: { fontSize: 20, fontWeight: "bold", color: "#333" },
  reklamContainer: { marginHorizontal: 15, marginBottom: 15, borderRadius: 12, overflow:'hidden' },
  reklamImage: { width: SCREEN_WIDTH - 30, height: SCREEN_WIDTH * 0.2, resizeMode:'stretch' },
});
