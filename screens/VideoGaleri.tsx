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

export default function VideoGaleri({ navigation, kategori_id = 111 }) {
  const [videoList, setVideoList] = useState([]);
  const [videoPage, setVideoPage] = useState(1);
  const [videoLoading, setVideoLoading] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const [ads, setAds] = useState([]);
  const [adsLoading, setAdsLoading] = useState(true);
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const [mergedData, setMergedData] = useState([]);

  const adFadeAnim = useRef(new Animated.Value(1)).current;

  const getFormattedDate = () => {
    const days = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
    const months = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
    const now = new Date();
    return `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} ${days[now.getDay()]}`;
  };

  const fetchVideos = async (page = 1) => {
    if (videoLoading) return;
    if (!hasMore && page !== 1) return;

    try {
      setVideoLoading(true);
      const response = await fetch(`https://app.akibmedya.com/kategoriler/liste?id=${kategori_id}&sayfa=${page}`);
      const json = await response.json();

      if (json.hata === 0 && Array.isArray(json.veri)) {
        const incoming = json.veri;
        if (incoming.length === 0) {
          setHasMore(false);
          return;
        }

        const fixedList = incoming.map(item => ({
          ...item,
          resim: item.resim || "https://via.placeholder.com/400x220.png?text=Video+Yok",
        }));

        setVideoList(prev => {
          const existingIds = new Set(prev.map(v => v.id));
          const newItems = fixedList.filter(v => !existingIds.has(v.id));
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
      console.log("Video Galeri Hatası:", err.message);
    } finally {
      setVideoLoading(false);
      setIsFetchingMore(false);
    }
  };

  const fetchAds = async () => {
    try {
      setAdsLoading(true);
      const response = await fetch("https://api.avrupaninsesi.com/reklamlar/index");
      const json = await response.json();
      if (json.hata === 0 && Array.isArray(json.veri)) {
        setAds(json.veri);
      }
    } catch (error) {
      console.log("Reklam Hatası:", error);
    } finally {
      setAdsLoading(false);
    }
  };

  useEffect(() => {
    if (!ads || ads.length === 0) return;
    const interval = setInterval(() => {
      InteractionManager.runAfterInteractions(() => {
        Animated.timing(adFadeAnim, { toValue: 0, duration: 800, useNativeDriver: true }).start(() => {
          setCurrentAdIndex(prev => (prev + 1) % ads.length);
          Animated.timing(adFadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }).start();
        });
      });
    }, 8000);
    return () => clearInterval(interval);
  }, [ads]);

  useEffect(() => {
    if (!videoList || videoList.length === 0 || !ads || ads.length === 0) {
      setMergedData([]);
      return;
    }

    const mixed = [];
    let adPointer = 0;

    videoList.forEach((video, index) => {
      mixed.push({ type: "video", data: video });
      if ((index + 1) % 3 === 0) {
        if (ads.length > 0) {
          const adIndex = (currentAdIndex + adPointer) % ads.length;
          adPointer++;
          mixed.push({ type: "ad", data: ads[adIndex] });
        }
      }
    });

    setMergedData(mixed);
  }, [videoList, ads, currentAdIndex]);

  useEffect(() => {
    fetchVideos(1);
    fetchAds();
  }, []);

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
    } catch (e) {
      Alert.alert("Hata", "Kayıt yapılırken bir hata oldu.");
    }
  };

  const renderItem = ({ item }) => {
    if (item.type === "ad") {
      const ad = item.data || {};
      const adImage = ad.acf?.reklam_gorseli2 || ad.resim || "https://via.placeholder.com/400x100?text=Reklam";
      const adLink = ad.acf?.reklam_linki || ad.link || null;

      return (
        <TouchableOpacity
          style={styles.reklamContainer}
          onPress={async () => {
            if (!adLink) return;
            try {
              const can = await Linking.canOpenURL(adLink);
              if (can) Linking.openURL(adLink);
            } catch (e) {
              console.log("Link açılamadı:", e);
            }
          }}
        >
          <Animated.Image
            source={{ uri: adImage }}
            style={[styles.adImage, { opacity: adFadeAnim }]}
            resizeMode="cover"
          />
        </TouchableOpacity>
      );
    }

    const video = item.data || {};
    return (
      <View style={styles.videoCard}>
        <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate("HaberlerDetay", { id: video.id })}>
          <Image source={{ uri: video.resim }} style={styles.videoThumbnail} resizeMode="cover" />
          <View style={styles.playButton}>
            <Icon name="play-circle-outline" size={50} color="#fff" />
          </View>
        </TouchableOpacity>
        <View style={styles.videoOverlay}>
          <Text style={styles.videoTitle}>{video.baslik || "Başlık yok"}</Text>
        </View>
        <TouchableOpacity style={styles.videoSaveBtn} onPress={() => handleSaveVideo(video)}>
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
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", marginTop: 50 }}>
          <ActivityIndicator size="large" color="#555" />
          <Text style={{ fontSize: 16, color: "#555", marginTop: 10 }}>Yükleniyor...</Text>
        </View>
      ) : (
        <FlatList
          data={mergedData}
          renderItem={renderItem}
          keyExtractor={(item, index) =>
            item.type === "video" ? `video-${item.data?.id ?? index}` : `ad-${item.data?.id ?? index}-${index}`
          }
          onEndReached={loadMoreVideos}
          onEndReachedThreshold={0.6}
          ListHeaderComponent={() => (
            <View>
              {ads.length > 0 && (
                <TouchableOpacity
                  style={styles.reklamContainer}
                  onPress={async () => {
                    const adLink = ads[currentAdIndex]?.acf?.reklam_linki || ads[currentAdIndex]?.link || null;
                    if (!adLink) return;
                    try {
                      const can = await Linking.canOpenURL(adLink);
                      if (can) Linking.openURL(adLink);
                    } catch (e) {
                      console.log("Link açılamadı:", e);
                    }
                  }}
                >
                  <Animated.Image
                    source={{ uri: ads[currentAdIndex]?.acf?.reklam_gorseli2 || ads[currentAdIndex]?.resim }}
                    style={[styles.adImage, { opacity: adFadeAnim }]}
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              )}
              <Text style={styles.sectionTitle}>🎬 Video Galeri</Text>
            </View>
          )}
          ListFooterComponent={() => (
            <Footer
              socialLinks={[
                { name: "facebook", url: "https://www.facebook.com/avrupaninsesi" },
                { name: "twitter", url: "https://x.com/avrupaninsesieu" },
                { name: "instagram", url: "https://www.instagram.com/avrupaninsesi" },
                { name: "youtube", url: "https://www.youtube.com/@AvrupannSesi" },
              ]}
            />
          )}
          contentContainerStyle={{ paddingBottom: 100 }}
          removeClippedSubviews
        />
      )}

      <View style={styles.fixedTabBar}>
        <TabBar navigation={navigation} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },
  sectionTitle: { fontSize: 21, fontWeight: "bold", padding: 15, color: "#333" },
  videoCard: { width: SCREEN_WIDTH, height: 230, marginBottom: 20, backgroundColor: "#000", position: "relative" },
  videoThumbnail: { width: "100%", height: "100%" },
  playButton: { position: "absolute", top: "40%", left: "40%" },
  videoOverlay: { position: "absolute", bottom: 15, left: 15, right: 15 },
  videoTitle: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  videoSaveBtn: { position: "absolute", top: 12, right: 12, backgroundColor: "rgba(0,0,0,0.6)", padding: 8, borderRadius: 20 },
  reklamContainer: { marginHorizontal: 15, marginBottom: 15, borderRadius: 12, overflow: "hidden" },
  adImage: { width: SCREEN_WIDTH - 30, height: SCREEN_WIDTH * 0.2 },
  fixedTabBar: { position: "absolute", bottom: 0, left: 0, right: 0 },
});
