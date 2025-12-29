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

export default function FotoGaleri({ navigation, kategori_id = 110 }) {
  const [photoList, setPhotoList] = useState([]);
  const [page, setPage] = useState(1);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [hasMorePhotos, setHasMorePhotos] = useState(true);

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

  const fetchPhotos = async (currentPage = 1) => {
    if (loadingPhotos) return;
    if (!hasMorePhotos && currentPage !== 1) return;
    try {
      setLoadingPhotos(true);
      const response = await fetch(`https://app.akibmedya.com/kategoriler/liste?id=${kategori_id}&sayfa=${currentPage}`);
      const json = await response.json();

      if (json.hata === 0 && Array.isArray(json.veri)) {
        const incoming = json.veri;
        if (incoming.length === 0) {
          setHasMorePhotos(false);
          return;
        }
        const fixedList = incoming.map((item) => ({
          ...item,
          resim: item.resim || "https://via.placeholder.com/400x220.png?text=Foto+Yok",
        }));

        setPhotoList((prev) => {
          const existingIds = new Set(prev.map((v) => v.id));
          const newItems = fixedList.filter((v) => !existingIds.has(v.id));
          if (newItems.length === 0) {
            setHasMorePhotos(false);
            return prev;
          }
          return [...prev, ...newItems];
        });
        setPage((prev) => prev + 1);
      } else {
        setHasMorePhotos(false);
      }
    } catch (err) {
      console.log("Foto Galeri Hatası:", err.message);
    } finally {
      setLoadingPhotos(false);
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
    if (!ads || ads.length < 2) return;
    const interval = setInterval(() => {
      InteractionManager.runAfterInteractions(() => {
        Animated.timing(adFadeAnim, { toValue: 0, duration: 800, useNativeDriver: true }).start(() => {
          setCurrentAdIndex((prev) => (prev + 1) % ads.length);
          Animated.timing(adFadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }).start();
        });
      });
    }, 8000);
    return () => clearInterval(interval);
  }, [ads]);

  // Fotoğraf ve reklamları birleştirme
  useEffect(() => {
    if (!photoList || photoList.length === 0 || !ads || ads.length === 0) {
      setMergedData([]);
      return;
    }

    const mixed = [];
    let adPointer = 1; // 0 header için ayrıldı

    photoList.forEach((photo, index) => {
      mixed.push({ type: "photo", data: photo });

      if ((index + 1) % 3 === 0 && ads.length > 1) {
        let nextAdIndex;
        do {
          nextAdIndex = adPointer % ads.length;
          adPointer++;
        } while (nextAdIndex === 0);

        const ad = ads[nextAdIndex];
        mixed.push({ type: "ad", data: ad });
      }
    });

    setMergedData(mixed);
  }, [photoList, ads]);

  useEffect(() => {
    fetchPhotos(1);
    fetchAds();
  }, []);

  const handleSavePhoto = async (item) => {
    try {
      const saved = await AsyncStorage.getItem("kaydedilenFotogaleriler");
      const savedList = saved ? JSON.parse(saved) : [];
      if (savedList.some((x) => x.id === item.id)) {
        Alert.alert("Bilgi", "Bu galeri zaten kaydedilmiş.");
        return;
      }
      savedList.push(item);
      await AsyncStorage.setItem("kaydedilenFotogaleriler", JSON.stringify(savedList));
      Alert.alert("Başarılı", "Galeri kaydedildi!");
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
          <Animated.Image source={{ uri: adImage }} style={[styles.adImage, { opacity: adFadeAnim }]} resizeMode="cover" />
        </TouchableOpacity>
      );
    }

    const photo = item.data || {};
    return (
      <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate("HaberlerDetay", { id: photo.id })}>
        <View style={styles.photoCard}>
          <Image source={{ uri: photo.resim }} style={styles.photoImage} resizeMode="cover" />
          <View style={styles.darkOverlay} />
          <View style={styles.photoOverlay}>
            <Text style={styles.photoTitle}>{photo.baslik ? String(photo.baslik) : "Başlık yok"}</Text>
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
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", marginTop: 50 }}>
          <ActivityIndicator size="large" color="#555" />
          <Text style={{ fontSize: 16, color: "#555", marginTop: 10 }}>Yükleniyor...</Text>
        </View>
      ) : (
        <FlatList
          data={mergedData}
          renderItem={renderItem}
          keyExtractor={(item, index) => 
            item.type === "photo" 
              ? `photo-${item.data?.id ?? index}` 
              : `ad-${item.data?.id ?? index}-${index}`
          }
          onEndReached={loadMorePhotos}
          onEndReachedThreshold={0.6}
          ListHeaderComponent={() => (
            <View>
              {ads[0] && (
                <TouchableOpacity
                  style={styles.reklamContainer}
                  onPress={async () => {
                    const adLink = ads[0]?.acf?.reklam_linki || ads[0]?.link || null;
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
                    source={{ uri: ads[0]?.acf?.reklam_gorseli2 || ads[0]?.resim || "https://via.placeholder.com/400x100?text=Reklam" }}
                    style={[styles.adImage, { opacity: adFadeAnim }]}
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              )}
              <Text style={styles.sectionTitle}>📸 Foto Galeri</Text>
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
  photoCard: { width: SCREEN_WIDTH, height: 230, marginBottom: 20, backgroundColor: "#000", position: "relative" },
  photoImage: { width: "100%", height: "100%" },
  darkOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.35)" },
  photoOverlay: { position: "absolute", bottom: 15, left: 15, right: 15 },
  photoTitle: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  saveBtn: { position: "absolute", top: 12, right: 12, backgroundColor: "rgba(0,0,0,0.6)", padding: 8, borderRadius: 20 },
  reklamContainer: { marginHorizontal: 15, marginBottom: 15, borderRadius: 12, overflow: "hidden" },
  adImage: { width: SCREEN_WIDTH - 30, height: SCREEN_WIDTH * 0.2 },
  fixedTabBar: { position: "absolute", bottom: 0, left: 0, right: 0 },
});
