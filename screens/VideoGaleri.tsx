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

export default function VideoGaleri({ navigation, kategori_id = 111 }) {
  const [videoList, setVideoList] = useState([]);
  const [videoPage, setVideoPage] = useState(1);
  const [videoLoading, setVideoLoading] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  // 🔴 REKLAM STATE’LERİ (YENİ API UYUMLU)
  const [headerAds, setHeaderAds] = useState([]);
  const [inlineAds, setInlineAds] = useState([]);
  const [footerAds, setFooterAds] = useState([]);
  const [adsLoading, setAdsLoading] = useState(true);
  const [notificationCount, setNotificationCount] = useState(0);
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const [mergedData, setMergedData] = useState([]);

  const adFadeAnim = useRef(new Animated.Value(1)).current;

  /* ------------------ TARİH ------------------ */
  const getFormattedDate = () => {
    const days = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
    const months = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
    const now = new Date();
    return `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} ${days[now.getDay()]}`;
  };

  /* ------------------ VİDEOLAR ------------------ */
  const fetchVideos = async (page = 1) => {
    if (videoLoading) return;
    if (!hasMore && page !== 1) return;

    try {
      setVideoLoading(true);
      const response = await fetch(
        `${BASE_URL}/kategoriler/liste?id=${kategori_id}&sayfa=${page}`
      );
      const json = await response.json();

      if (json?.hata === 0 && Array.isArray(json.veri)) {
        const incoming = json.veri;

        if (incoming.length === 0) {
          setHasMore(false);
          return;
        }

        const fixedList = incoming.map(item => ({
          ...item,
          resim: item.resim
            ? item.resim.startsWith("http")
              ? item.resim
              : `${BASE_URL}${item.resim}`
            : "https://via.placeholder.com/400x220.png?text=Video+Yok",
        }));

        setVideoList(prev => {
          const ids = new Set(prev.map(v => v.id));
          const newItems = fixedList.filter(v => !ids.has(v.id));
          if (newItems.length === 0) {
            setHasMore(false);
            return prev;
          }
          return [...prev, ...newItems];
        });

        setVideoPage(prev => prev + 1);
      } else {
        setHasMore(false);
      }
    } catch (err) {
      console.log("Video Galeri Hatası:", err);
    } finally {
      setVideoLoading(false);
      setIsFetchingMore(false);
    }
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

  /* ------------------ REKLAMLAR (HEADER / İKİNCİ / ÜÇÜNCÜ) ------------------ */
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

  /* ------------------ DATA BİRLEŞTİR ------------------ */
  useEffect(() => {
    if (!videoList.length) {
      setMergedData([]);
      return;
    }

    const mixed = [];
    let adPointer = 0;

    videoList.forEach((video, index) => {
      mixed.push({ type: "video", data: video });

      if ((index + 1) % 3 === 0 && inlineAds.length > 0) {
        const adIndex = (currentAdIndex + adPointer) % inlineAds.length;
        adPointer++;
        mixed.push({ type: "ad", data: inlineAds[adIndex] });
      }
    });

    setMergedData(mixed);
  }, [videoList, inlineAds, currentAdIndex]);

  useEffect(() => {
    fetchVideos(1);
    fetchAds();
  }, []);

  /* ------------------ VİDEO KAYDET ------------------ */
  const handleSaveVideo = async (item) => {
    try {
      const saved = await AsyncStorage.getItem("kaydedilenVideolar");
      const savedList = saved ? JSON.parse(saved) : [];

      if (savedList.some(x => x.id === item.id)) {
        Alert.alert("Bilgi", "Bu video zaten kaydedilmiş.");
        return;
      }

      savedList.push(item);
      await AsyncStorage.setItem("kaydedilenVideolar", JSON.stringify(savedList));
      Alert.alert("Başarılı", "Video kaydedildi!");
    } catch {
      Alert.alert("Hata", "Kayıt sırasında hata oluştu.");
    }
  };

  /* ------------------ ITEM ------------------ */
  const renderItem = ({ item }) => {
    if (item.type === "ad") {
      const ad = item.data || {};
      if (!ad?.resim) return null;

      const imageUrl = ad.resim.startsWith("http")
        ? ad.resim
        : `${BASE_URL}${ad.resim}`;

      return (
        <TouchableOpacity
          style={styles.reklamContainer}
          onPress={() => ad.link && Linking.openURL(ad.link)}
        >
          <Animated.Image
            source={{ uri: imageUrl }}
            style={[styles.adImage, { opacity: adFadeAnim }]}
            resizeMode="cover"
          />
        </TouchableOpacity>
      );
    }

    const video = item.data;
    return (
      <View style={styles.videoCard}>
        <TouchableOpacity onPress={() => navigation.navigate("HaberlerDetay", { id: video.id })}>
          <Image source={{ uri: video.resim }} style={styles.videoThumbnail} />
          <View style={styles.playButton}>
            <Icon name="play-circle-outline" size={50} color="#fff" />
          </View>
        </TouchableOpacity>

        <View style={styles.videoOverlay}>
          <Text style={styles.videoTitle}>{video.baslik}</Text>
        </View>

        <TouchableOpacity
          style={styles.videoSaveBtn}
          onPress={() => handleSaveVideo(video)}
        >
          <Icon name="bookmark-outline" size={22} color="#fff" />
        </TouchableOpacity>
      </View>
    );
  };

  const loadMoreVideos = async () => {
    if (videoLoading || isFetchingMore || !hasMore) return;
    setIsFetchingMore(true);
    await fetchVideos(videoPage);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={{ height: Platform.OS === "android" ? StatusBar.currentHeight : 0 }} />
      <Header navigation={navigation} getFormattedDate={getFormattedDate} />

      {videoLoading && videoPage === 1 ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#555" />
          <Text style={styles.loadingText}>Yükleniyor...</Text>
        </View>
      ) : (
        <FlatList
          data={mergedData}
          renderItem={renderItem}
          keyExtractor={(item, index) =>
            item.type === "video"
              ? `video-${item.data.id}`
              : `ad-${index}`
          }
          onEndReached={loadMoreVideos}
          onEndReachedThreshold={0.6}
          ListHeaderComponent={() => (
            <View>
              {!adsLoading && headerAds[0] && (
                <TouchableOpacity
                  style={styles.reklamContainer}
                  onPress={() => headerAds[0].link && Linking.openURL(headerAds[0].link)}
                >
                  <Image
                    source={{
                      uri: headerAds[0].resim.startsWith("http")
                        ? headerAds[0].resim
                        : `${BASE_URL}${headerAds[0].resim}`,
                    }}
                    style={styles.adImage}
                  />
                </TouchableOpacity>
              )}
              <Text style={styles.sectionTitle}>🎬 Video Galeri</Text>
            </View>
          )}
          ListFooterComponent={() => (
            <>
              {!adsLoading && footerAds[0] && (
                <TouchableOpacity
                  style={styles.reklamContainer}
                  onPress={() => footerAds[0].link && Linking.openURL(footerAds[0].link)}
                >
                  <Image
                    source={{
                      uri: footerAds[0].resim.startsWith("http")
                        ? footerAds[0].resim
                        : `${BASE_URL}${footerAds[0].resim}`,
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
  videoCard: { width: SCREEN_WIDTH, height: 230, marginBottom: 20, backgroundColor: "#000" },
  videoThumbnail: { width: "100%", height: "100%" },
  playButton: { position: "absolute", top: "40%", left: "40%" },
  videoOverlay: { position: "absolute", bottom: 15, left: 15, right: 15 },
  videoTitle: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  videoSaveBtn: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 8,
    borderRadius: 20,
  },
  reklamContainer: { marginHorizontal: 15, marginBottom: 15, borderRadius: 12, overflow: "hidden" },
  adImage: { width: SCREEN_WIDTH - 30,height: SCREEN_WIDTH * 0.2,resizeMode: "stretch", },
  fixedTabBar: { position: "absolute", bottom: 0, left: 0, right: 0 },
});
