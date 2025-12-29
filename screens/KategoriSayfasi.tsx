import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Platform,
  Linking,
  StatusBar,
  SafeAreaView,
  Dimensions,
  Animated,
  InteractionManager,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import Header from "./Header";
import Footer from "./Footer";
import TabBar from "./TabBar";

const BASE_URL = "https://app.akibmedya.com";
const { width: SCREEN_WIDTH } = Dimensions.get("window");

const KategoriSayfasi = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { kategori_id, kategori_baslik } = route.params || {};

  const [veri, setVeri] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [ads, setAds] = useState([]);
  const [adsLoading, setAdsLoading] = useState(true);

  const isMounted = useRef(true);

  const headerFadeAnim = useRef(new Animated.Value(1)).current;
  const footerFadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    isMounted.current = true;
    fetchData(1);
    fetchAds();
    return () => {
      isMounted.current = false;
    };
  }, [kategori_id]);

  const fetchData = async (sayfa = 1) => {
    if (!kategori_id) return;
    try {
      if (sayfa === 1) setLoading(true);
      else setLoadingMore(true);

      const response = await fetch(
        `${BASE_URL}/kategoriler/liste?id=${kategori_id}&sayfa=${sayfa}`
      );
      const json = await response.json();

      if (json.hata === 0 && json.veri) {
        const fixedList = await Promise.all(
          json.veri.map(async (item) => {
            try {
              if (item.resim && item.resim.includes("/wp-json/wp/v2/media/")) {
                const mediaRes = await fetch(item.resim);
                const mediaJson = await mediaRes.json();
                return { ...item, resim: mediaJson.source_url || item.resim };
              } else {
                return {
                  ...item,
                  resim: item.resim?.startsWith("http")
                    ? item.resim
                    : `${BASE_URL}${item.resim}`,
                };
              }
            } catch {
              return item;
            }
          })
        );

        if (sayfa === 1) setVeri(fixedList);
        else setVeri((prev) => [...prev, ...fixedList]);
        setHasMore(fixedList.length === 5);
      } else {
        alert(json.hata_mesaj || "Veri alınamadı");
      }
    } catch (error) {
      alert("Bağlantı hatası: " + error.message);
    } finally {
      if (isMounted.current) {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    }
  };

  // 🔹 Reklamları API’den çek
  const fetchAds = async () => {
    try {
      console.log("Reklam API çağrılıyor...");
      const response = await fetch("https://api.avrupaninsesi.com/reklamlar/index");
      const json = await response.json();

      console.log("Reklam API cevabı:", json);

      if (json.hata === 0 && json.veri) {
        // API’den gelen veri: [{ resim: "...", link: "..." }]
        setAds(json.veri);
      } else {
        console.log("Reklam API hata:", json.hata_mesaj);
      }
    } catch (error) {
      console.log("Reklam Hatası:", error);
    } finally {
      setAdsLoading(false);
      console.log("Reklam yükleme tamamlandı.");
    }
  };

  const loadMore = () => {
    if (loading || loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setPage(nextPage);
    fetchData(nextPage);
  };

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchData(1);
    fetchAds();
  };

  const getFormattedDate = () => {
    const now = new Date();
    return now.toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const renderNewsItem = ({ item }) => {
    const imageUrl =
      item.resim && item.resim.trim() !== ""
        ? item.resim.startsWith("http")
          ? item.resim
          : `${BASE_URL}${item.resim}`
        : null;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate("HaberlerDetay", { id: item.id })}
      >
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.image} />
        ) : (
          <View style={[styles.image, { backgroundColor: "#eee" }]} />
        )}
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.title}>{item.baslik}</Text>
          <Text style={styles.date}>{item.tarih}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  // 🔹 Inline reklam component
  const AdInline = ({ adIndex }) => {
    const fadeAnim = useRef(new Animated.Value(1)).current;
    const [currentIndex, setCurrentIndex] = useState(adIndex % ads.length);

    useEffect(() => {
      if (ads.length < 2) return;
      const interval = setInterval(() => {
        InteractionManager.runAfterInteractions(() => {
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true,
          }).start(() => {
            setCurrentIndex((prev) => (prev + 1) % ads.length);
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 800,
              useNativeDriver: true,
            }).start();
          });
        });
      }, 8000);
      return () => clearInterval(interval);
    }, [ads]);

    const ad = ads[currentIndex];
    if (!ad?.resim) return null;

    return (
      <TouchableOpacity
        style={styles.reklamContainer}
        onPress={async () => {
          const url = ad.link;
          if (url && (await Linking.canOpenURL(url))) Linking.openURL(url);
        }}
      >
        <Animated.Image
          source={{ uri: ad.resim }}
          style={[styles.reklamImage, { opacity: fadeAnim }]}
        />
      </TouchableOpacity>
    );
  };

  // 🔹 Header reklamı
  const renderAdHeader = () => {
    if (adsLoading || !ads.length) return null;
    const ad = ads[0];
    if (!ad?.resim) return null;

    return (
      <TouchableOpacity
        style={styles.reklamContainer}
        onPress={async () => {
          const url = ad.link;
          if (url && (await Linking.canOpenURL(url))) Linking.openURL(url);
        }}
      >
        <Image source={{ uri: ad.resim }} style={styles.reklamImage} />
      </TouchableOpacity>
    );
  };

  // 🔹 Footer reklamı
  const renderAdFooter = () => {
    if (adsLoading || !ads.length) return null;
    const ad = ads[1] || ads[0];
    if (!ad?.resim) return null;

    return (
      <TouchableOpacity
        style={styles.reklamContainer}
        onPress={async () => {
          const url = ad.link;
          if (url && (await Linking.canOpenURL(url))) Linking.openURL(url);
        }}
      >
        <Image source={{ uri: ad.resim }} style={styles.reklamImage} />
      </TouchableOpacity>
    );
  };

  const combinedData = [];
  veri.forEach((item, index) => {
    combinedData.push({ type: "news", data: item });
    if ((index + 1) % 3 === 0) combinedData.push({ type: "ad", adIndex: index });
  });

  const renderItem = ({ item }) => {
    if (item.type === "news") return renderNewsItem({ item: item.data });
    if (item.type === "ad") return <AdInline adIndex={item.adIndex} />;
    return null;
  };

  const renderFooterLoader = () =>
    loadingMore ? (
      <View style={{ paddingVertical: 15 }}>
        <ActivityIndicator size="small" color="#333" />
      </View>
    ) : null;

  if (loading) {
    return (
      <SafeAreaView style={styles.loading}>
        <ActivityIndicator size="large" color="#333" />
        <Text style={{ marginTop: 10, fontSize: 16, color: "#333" }}>
          Yükleniyor...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <View
        style={{
          height: Platform.OS === "android" ? StatusBar.currentHeight : 0,
        }}
      />
      <Header
        navigation={navigation}
        getFormattedDate={getFormattedDate}
        onSearchPress={() => alert("Arama butonuna basıldı")}
      />

      <FlatList
        data={combinedData}
        renderItem={renderItem}
        keyExtractor={(item, index) => `${item.type}-${index}`}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={{ padding: 10, paddingBottom: 80 }}
        ListHeaderComponent={
          <>
            {renderAdHeader()}
            <View style={styles.categoryHeader}>
              <Text style={styles.categoryTitle}>{kategori_baslik}</Text>
            </View>
          </>
        }
        ListFooterComponent={
          <View>
            {renderAdFooter()}
            {renderFooterLoader()}
            <Footer
              socialLinks={[
                {
                  name: "facebook",
                  url: "https://www.facebook.com/avrupaninsesi",
                },
                {
                  name: "twitter",
                  url: "https://x.com/avrupaninsesieu",
                },
                {
                  name: "instagram",
                  url: "https://www.instagram.com/avrupaninsesi",
                },
                {
                  name: "youtube",
                  url: "https://www.youtube.com/@AvrupannSesi",
                },
              ]}
            />
          </View>
        }
      />
      <TabBar navigation={navigation} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: "center", alignItems: "center" },
  card: {
    flexDirection: "row",
    backgroundColor: "#fff",
    marginBottom: 10,
    borderRadius: 8,
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    padding: 10,
  },
  image: { width: 100, height: 80, borderRadius: 6 },
  title: { fontSize: 16, fontWeight: "bold", color: "#333" },
  date: { fontSize: 12, color: "#999", marginVertical: 2 },
  categoryHeader: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: "#f5f5f5",
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#d32f2f",
  },
  reklamContainer: {
    marginHorizontal: 15,
    marginBottom: 15,
    borderRadius: 12,
    overflow: "hidden",
  },
  reklamImage: {
    width: SCREEN_WIDTH - 30,
    height: SCREEN_WIDTH * 0.2,
    resizeMode: "stretch",
  },
});

export default KategoriSayfasi;
