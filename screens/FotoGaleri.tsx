import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  FlatList,
  Image,
  TouchableOpacity,
  Dimensions,
  Alert,
  ActivityIndicator,
  Linking,
  Animated,
  InteractionManager,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import Header from "./Header";
import Footer from "./Footer";
import TabBar from "./TabBar";

const SCREEN_WIDTH = Dimensions.get("window").width;
const BASE_URL = "https://app.akibmedya.com";

export default function FotoGaleri({ navigation, kategori_id = 110 }) {
  const [photoList, setPhotoList] = useState([]);
  const [page, setPage] = useState(1);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [hasMorePhotos, setHasMorePhotos] = useState(true);

  // 🔴 REKLAM STATE’LERİ (Header / Inline / Footer)
  const [headerAds, setHeaderAds] = useState([]);
  const [inlineAds, setInlineAds] = useState([]);
  const [footerAds, setFooterAds] = useState([]);
  const [adsLoading, setAdsLoading] = useState(true);
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const [notificationCount, setNotificationCount] = useState(0);

  const [mergedData, setMergedData] = useState([]);
  const adFadeAnim = useRef(new Animated.Value(1)).current;

  const getFormattedDate = () => {
    const days = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
    const months = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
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
  /* ------------------ FOTOĞRAFLAR ------------------ */
  const fetchPhotos = async (currentPage = 1) => {
    if (loadingPhotos) return;
    if (!hasMorePhotos && currentPage !== 1) return;

    try {
      setLoadingPhotos(true);
      const response = await fetch(`${BASE_URL}/kategoriler/liste?id=${kategori_id}&sayfa=${currentPage}`);
      const json = await response.json();

      if (json?.hata === 0 && Array.isArray(json.veri)) {
        const incoming = json.veri;

        if (incoming.length === 0) {
          setHasMorePhotos(false);
          return;
        }

        const fixedList = incoming.map(item => ({
          ...item,
          resim: item.resim
            ? item.resim.startsWith("http")
              ? item.resim
              : `${BASE_URL}${item.resim}`
            : "https://via.placeholder.com/400x220.png?text=Foto+Yok",
        }));

        setPhotoList(prev => {
          const ids = new Set(prev.map(v => v.id));
          const newItems = fixedList.filter(v => !ids.has(v.id));
          if (newItems.length === 0) {
            setHasMorePhotos(false);
            return prev;
          }
          return [...prev, ...newItems];
        });

        setPage(prev => prev + 1);
      } else {
        setHasMorePhotos(false);
      }
    } catch (err) {
      console.log("Foto Galeri Hatası:", err);
    } finally {
      setLoadingPhotos(false);
      setIsFetchingMore(false);
    }
  };

  /* ------------------ REKLAMLAR ------------------ */
  const fetchAds = async () => {
    try {
      setAdsLoading(true);
      const response = await fetch(`${BASE_URL}/reklamlar/index`);
      const json = await response.json();

      if (json?.hata === 0 && json?.veri) {
        setHeaderAds(json.veri.header || []);
        setInlineAds(json.veri.ikinci || []);
        setFooterAds(json.veri.ucuncu || []);
      }
    } catch (error) {
      console.log("Reklam Hatası:", error);
    } finally {
      setAdsLoading(false);
    }
  };

  /* ------------------ INLINE REKLAM ROTASYONU ------------------ */
  useEffect(() => {
    if (!inlineAds || inlineAds.length < 2) return;

    const interval = setInterval(() => {
      InteractionManager.runAfterInteractions(() => {
        Animated.timing(adFadeAnim, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }).start(() => {
          setCurrentAdIndex(prev => (prev + 1) % inlineAds.length);
          Animated.timing(adFadeAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }).start();
        });
      });
    }, 8000);

    return () => clearInterval(interval);
  }, [inlineAds]);

  /* ------------------ FOTOĞRAF + REKLAM BİRLEŞTİR ------------------ */
  useEffect(() => {
    if (!photoList.length) {
      setMergedData([]);
      return;
    }

    const mixed = [];
    let adPointer = 0;

    photoList.forEach((photo, index) => {
      mixed.push({ type: "photo", data: photo });

      if ((index + 1) % 3 === 0 && inlineAds.length > 0) {
        const adIndex = (currentAdIndex + adPointer) % inlineAds.length;
        adPointer++;
        mixed.push({ type: "ad", data: inlineAds[adIndex] });
      }
    });

    setMergedData(mixed);
  }, [photoList, inlineAds, currentAdIndex]);

  useEffect(() => {
    fetchPhotos(1);
    fetchAds();
  }, []);

  /* ------------------ FOTOĞRAF KAYDET ------------------ */
  const handleSavePhoto = async (item) => {
    try {
      const saved = await AsyncStorage.getItem("kaydedilenFotogaleriler");
      const savedList = saved ? JSON.parse(saved) : [];

      if (savedList.some(x => x.id === item.id)) {
        Alert.alert("Bilgi", "Bu galeri zaten kaydedilmiş.");
        return;
      }

      savedList.push(item);
      await AsyncStorage.setItem("kaydedilenFotogaleriler", JSON.stringify(savedList));
      Alert.alert("Başarılı", "Galeri kaydedildi!");
    } catch {
      Alert.alert("Hata", "Kayıt sırasında hata oluştu.");
    }
  };

  /* ------------------ RENDER ITEM ------------------ */
  const renderItem = ({ item }) => {
    if (item.type === "ad") {
      const ad = item.data || {};
      const imageUrl = ad.acf?.reklam_gorseli2 || ad.resim || "https://via.placeholder.com/400x100?text=Reklam";
      const adLink = ad.acf?.reklam_linki || ad.link || null;

      return (
        <TouchableOpacity
          style={styles.reklamContainer}
          onPress={() => adLink && Linking.openURL(adLink)}
        >
          <Animated.Image
            source={{ uri: imageUrl }}
            style={[styles.adImage, { opacity: adFadeAnim }]}
            resizeMode="cover"
          />
        </TouchableOpacity>
      );
    }

    const photo = item.data;
    return (
      <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate("HaberlerDetay", { id: photo.id })}>
        <View style={styles.photoCard}>
          <Image source={{ uri: photo.resim }} style={styles.photoImage} resizeMode="cover" />
          <View style={styles.darkOverlay} />
          <View style={styles.photoOverlay}>
            <Text style={styles.photoTitle}>{photo.baslik || "Başlık yok"}</Text>
          </View>
          <TouchableOpacity style={styles.saveBtn} onPress={() => handleSavePhoto(photo)}>
            <Icon name="bookmark-outline" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const loadMorePhotos = async () => {
    if (loadingPhotos || isFetchingMore || !hasMorePhotos) return;
    setIsFetchingMore(true);
    await fetchPhotos(page);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={{ height: Platform.OS === "android" ? StatusBar.currentHeight : 0 }} />
      <Header navigation={navigation} getFormattedDate={getFormattedDate} />

      {loadingPhotos && page === 1 ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#555" />
          <Text style={styles.loadingText}>Yükleniyor...</Text>
        </View>
      ) : (
        <FlatList
          data={mergedData}
          renderItem={renderItem}
          keyExtractor={(item, index) =>
            item.type === "photo" ? `photo-${item.data.id}` : `ad-${index}`
          }
          onEndReached={loadMorePhotos}
          onEndReachedThreshold={0.6}
          ListHeaderComponent={() => (
            <View>
              {headerAds[0] && (
                <TouchableOpacity
                  style={styles.reklamContainer}
                  onPress={() => headerAds[0].link && Linking.openURL(headerAds[0].link)}
                >
                  <Image
                    source={{
                      uri: headerAds[0].acf?.reklam_gorseli2 || headerAds[0].resim,
                    }}
                    style={styles.adImage}
                  />
                </TouchableOpacity>
              )}
              <Text style={styles.sectionTitle}>📸 Foto Galeri</Text>
            </View>
          )}
          ListFooterComponent={() => (
            <>
              {footerAds[0] && (
                <TouchableOpacity
                  style={styles.reklamContainer}
                  onPress={() => footerAds[0].link && Linking.openURL(footerAds[0].link)}
                >
                  <Image
                    source={{
                      uri: footerAds[0].acf?.reklam_gorseli2 || footerAds[0].resim,
                    }}
                    style={styles.adImage}
                  />
                </TouchableOpacity>
              )}
              <Footer
                socialLinks={[
              { name: "facebook", url: "https:\/\/www.facebook.com\/akibmedya" },
              { name: "instagram", url: "https:\/\/www.instagram.com\/akibmedya"},
              { name: "youtube", url: "https:\/\/www.youtube.com\/@akibmedya"},
              { name: "x", url: "https:\/\/x.com\/akibmedya"},
                ]}
              />
            </>
          )}
          contentContainerStyle={{ paddingBottom: 120 }}
        />
      )}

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
  loading: { flex: 1, justifyContent: "center", alignItems: "center", marginTop: 50 },
  loadingText: { fontSize: 16, color: "#555", marginTop: 10 },
  sectionTitle: { fontSize: 21, fontWeight: "bold", padding: 15, color: "#333" },
  photoCard: { width: SCREEN_WIDTH, height: 230, marginBottom: 20, backgroundColor: "#000", position: "relative" },
  photoImage: { width: "100%", height: "100%" },
  darkOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.35)" },
  photoOverlay: { position: "absolute", bottom: 15, left: 15, right: 15 },
  photoTitle: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  saveBtn: { position: "absolute", top: 12, right: 12, backgroundColor: "rgba(0,0,0,0.6)", padding: 8, borderRadius: 20 },
  reklamContainer: { marginHorizontal: 15, marginBottom: 15, borderRadius: 12, overflow: "hidden" },
  adImage: { width: SCREEN_WIDTH - 30,height: SCREEN_WIDTH * 0.2,resizeMode: "stretch", },
  fixedTabBar: { position: "absolute", bottom: 0, left: 0, right: 0 },
});
