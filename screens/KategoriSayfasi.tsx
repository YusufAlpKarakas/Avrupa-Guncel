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
import AsyncStorage from "@react-native-async-storage/async-storage";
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
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  // 🔴 REKLAM STATE’LERİ (API UYUMLU)
  const [headerAds, setHeaderAds] = useState([]);
  const [inlineAds, setInlineAds] = useState([]);
  const [footerAds, setFooterAds] = useState([]);
  const [adsLoading, setAdsLoading] = useState(true);
  const [notificationCount, setNotificationCount] = useState(0);

  const isMounted = useRef(true);

  /* ------------------ TARİH ------------------ */
  const getFormattedDate = () => {
    const now = new Date();
    return now.toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  useEffect(() => {
    isMounted.current = true;
    fetchData(1);
    fetchAds();
    return () => {
      isMounted.current = false;
    };
  }, [kategori_id]);

  /* ------------------ HABERLER ------------------ */
  const fetchData = async (sayfa = 1) => {
    if (!kategori_id) return;

    try {
      sayfa === 1 ? setLoading(true) : setLoadingMore(true);

      const response = await fetch(
        `${BASE_URL}/kategoriler/liste?id=${kategori_id}&sayfa=${sayfa}`
      );
      const json = await response.json();

      if (json?.hata === 0 && json?.veri) {
        if (sayfa === 1) setVeri(json.veri);
        else setVeri((prev) => [...prev, ...json.veri]);

        setHasMore(json.veri.length === 5);
      }
    } catch (e) {
      alert("Veri alınamadı");
    } finally {
      if (isMounted.current) {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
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
  /* ------------------ REKLAMLAR (API LOGUNA UYUMLU) ------------------ */
  const fetchAds = async () => {
    try {
      const response = await fetch(`${BASE_URL}/reklamlar/index`);
      const json = await response.json();

      if (json?.hata === 0 && json?.veri) {
        setHeaderAds(json.veri.header || []);
        setInlineAds(json.veri.ikinci || []);
        setFooterAds(json.veri.ucuncu || []);
      }
    } catch (e) {
      console.log("Reklam Hatası:", e);
    } finally {
      setAdsLoading(false);
    }
  };

  /* ------------------ HABER KARTI (AYNI) ------------------ */
  const renderNewsItem = ({ item }) => {
    const imageUrl =
      item.resim && item.resim.startsWith("http")
        ? item.resim
        : `${BASE_URL}${item.resim}`;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() =>
          navigation.navigate("HaberlerDetay", { id: item.id })
        }
      >
        <Image source={{ uri: imageUrl }} style={styles.image} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.title}>{item.baslik}</Text>
          <Text style={styles.date}>{item.tarih}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  /* ------------------ INLINE REKLAM (AYNI TASARIM) ------------------ */
  const AdInline = ({ adIndex }) => {
    if (!inlineAds.length) return null;

    const fadeAnim = useRef(new Animated.Value(1)).current;
    const [currentIndex, setCurrentIndex] = useState(
      adIndex % inlineAds.length
    );

    useEffect(() => {
      if (inlineAds.length < 2) return;

      const interval = setInterval(() => {
        InteractionManager.runAfterInteractions(() => {
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true,
          }).start(() => {
            setCurrentIndex((prev) => (prev + 1) % inlineAds.length);
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 800,
              useNativeDriver: true,
            }).start();
          });
        });
      }, 8000);

      return () => clearInterval(interval);
    }, []);

    const ad = inlineAds[currentIndex];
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
          style={[styles.reklamImage, { opacity: fadeAnim }]}
        />
      </TouchableOpacity>
    );
  };

  /* ------------------ HEADER / FOOTER REKLAMI (AYNI) ------------------ */
  const renderAd = (ad) => {
    if (!ad?.resim) return null;

    const imageUrl = ad.resim.startsWith("http")
      ? ad.resim
      : `${BASE_URL}${ad.resim}`;

    return (
      <TouchableOpacity
        style={styles.reklamContainer}
        onPress={() => ad.link && Linking.openURL(ad.link)}
      >
        <Image source={{ uri: imageUrl }} style={styles.reklamImage} />
      </TouchableOpacity>
    );
  };

  /* ------------------ DATA BİRLEŞTİR (AYNI MANTIK) ------------------ */
  const combinedData = [];
  veri.forEach((item, index) => {
    combinedData.push({ type: "news", data: item });
    if ((index + 1) % 3 === 0)
      combinedData.push({ type: "ad", adIndex: index });
  });

  const renderItem = ({ item }) => {
    if (item.type === "news")
      return renderNewsItem({ item: item.data });
    if (item.type === "ad")
      return <AdInline adIndex={item.adIndex} />;
    return null;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loading}>
        <ActivityIndicator size="large" color="#333" />
        <Text>Yükleniyor...</Text>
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
      />

      <FlatList
        data={combinedData}
        renderItem={renderItem}
        keyExtractor={(item, index) =>
          item.type === "news"
            ? `news-${item.data.id}`
            : `ad-${index}`
        }
        onEndReached={() => {
          if (!loadingMore && hasMore) {
            const nextPage = page + 1;
            setPage(nextPage);
            fetchData(nextPage);
          }
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              setPage(1);
              fetchData(1);
              fetchAds();
            }}
          />
        }
        contentContainerStyle={{ padding: 10, paddingBottom: 80 }}
        ListHeaderComponent={
          <>
            {!adsLoading && renderAd(headerAds[0])}
            <View style={styles.categoryHeader}>
              <Text style={styles.categoryTitle}>{kategori_baslik}</Text>
            </View>
          </>
        }
        ListFooterComponent={
          <View>
            {!adsLoading && renderAd(footerAds[0])}
            {loadingMore && (
              <ActivityIndicator style={{ marginVertical: 15 }} />
            )}
            <Footer
              socialLinks={[
              { name: "facebook", url: "https:\/\/www.facebook.com\/akibmedya" },
              { name: "instagram", url: "https:\/\/www.instagram.com\/akibmedya"},
              { name: "youtube", url: "https:\/\/www.youtube.com\/@akibmedya"},
              { name: "x", url: "https:\/\/x.com\/akibmedya"},
              ]}
            />
          </View>
        }
      />

<TabBar
  navigation={navigation}
  notificationCount={notificationCount} // badge burada
  onClearNotifications={() => setNotificationCount(0)}
/>     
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
    padding: 10,
  },
  image: { width: 100, height: 80, borderRadius: 6 },
  title: { fontSize: 16, fontWeight: "bold", color: "#333" },
  date: { fontSize: 12, color: "#999" },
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
