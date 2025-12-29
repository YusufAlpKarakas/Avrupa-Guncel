import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, Image, TouchableOpacity,
  FlatList, ActivityIndicator, Platform, Dimensions,
  TextInput, Linking, StatusBar, SafeAreaView, ScrollView, Alert,Animated
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from "@react-native-async-storage/async-storage";
import Header from './Header';
import TabBar from './TabBar';
import Footer from './Footer';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function HomeScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [slider, setSlider] = useState([]);
  const [liste, setListe] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchMode, setSearchMode] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const sliderRef = useRef<FlatList>(null);
  const [photoList, setPhotoList] = useState([]);
  const [photoLoading, setPhotoLoading] = useState(true);
  const [photoPage, setPhotoPage] = useState(1);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  // --- Yeni: Reklamlar ---
  const [ads, setAds] = useState([]);
  const [adsLoading, setAdsLoading] = useState(true);
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const sliderAdIndex = (currentAdIndex - 1 + ads.length) % ads.length;
  const fadeAnim = useRef(new Animated.Value(1)).current;


  useEffect(() => { 
    fetchData(); 
    fetchAds();
  }, []);

  useEffect(() => {
    if (!adsLoading && ads.length > 1) {
      const interval = setInterval(() => {
        setCurrentAdIndex(prev => (prev - 1 + ads.length) % ads.length);
      }, 8000); // 8 saniye
      return () => clearInterval(interval);
    }
  }, [adsLoading, ads]);

  useEffect(() => {
  Animated.sequence([
    Animated.timing(fadeAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
  ]).start();
}, [sliderAdIndex]);

  const fetchData = async () => {
    try {
      const response = await fetch("https://app.akibmedya.com//mobil_anasayfa/index");
      const json = await response.json();
      if (json.hata === 0) {
        setSlider(json.slider || []);
        const sortedList = (json.liste || []).sort((a, b) => new Date(b.tarih) - new Date(a.tarih));
        setListe(sortedList);
      } else { alert(json.hata_mesaj || "Veri alınamadı."); }
    } catch (error) { alert("Bağlantı Hatası: " + error.message); }
    finally { setLoading(false); }
  };

  const fetchPhotos = async (page = 1) => {
    try {
      const response = await fetch(`https://app.akibmedya.com/kategoriler/liste?id=110&sayfa=${page}`);
      const json = await response.json();
      if (json.hata === 0 && json.veri) {
        const fixedList = await Promise.all(json.veri.map(async item => {
          try {
            const mediaRes = await fetch(item.resim);
            const mediaJson = await mediaRes.json();
            return { ...item, resim: mediaJson.source_url || item.resim };
          } catch (e) {
            return { ...item };
          }
        }));
        if (page === 1) setPhotoList(fixedList);
        else setPhotoList(prev => [...prev, ...fixedList]);
        setPhotoPage(page + 1);
      }
    } catch (error) {
      console.log("Foto Galeri Hata:", error.message);
    } finally {
      setPhotoLoading(false);
    }
  };

  // --- Reklamları çek ---
const fetchAds = async () => {
  try {
    console.log("Reklam API çağrılıyor...");
    const response = await fetch("https://api.avrupaninsesi.com/reklamlar/index");
    const json = await response.json();

    console.log("Reklam API cevabı:", json);

    if (json.hata === 0 && json.veri) {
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

  useEffect(() => { fetchPhotos(1); }, []);

  const getFormattedDate = () => {
    const days = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
    const months = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
    const now = new Date();
    return `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} ${days[now.getDay()]}`;
  };

  const handleScroll = (event) => {
    const slide = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setActiveIndex(slide);
  };

  const searchNews = async () => {
    if (!searchText.trim()) { alert("Lütfen bir kelime girin."); return; }
    setLoading(true);
    try {
      const response = await fetch(`https://app.akibmedya.com//arama/index?kelime=${encodeURIComponent(searchText)}&sayfa=1`);
      const json = await response.json();
      if (json.hata === 0) setSearchResults(json.veri || []);
      else alert(json.hata_mesaj || "Arama sonuçları alınamadı.");
    } catch (error) { alert("Bağlantı Hatası: " + error.message); }
    finally { setLoading(false); }
  };

  const renderSliderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.newsSliderCard}
      onPress={() => navigation.navigate("HaberlerDetay", { id: item.id })}
      activeOpacity={0.8}
    >
      <Image source={{ uri: item.resim }} style={styles.newsSliderImage} />
      <View style={styles.overlay}>
        {item.kategori && (
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{item.kategori}</Text>
          </View>
        )}
        <Text style={styles.newsSliderDate}>{item.tarih}</Text>
        <Text style={styles.newsSliderTitle}>{item.baslik}</Text>
        <Text style={styles.newsSliderSummary} numberOfLines={2}>{item.ozet}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderNewsItemKategoriStyle = ({ item }) => (
    <TouchableOpacity
      style={styles.newsCardKategori}
      onPress={() => navigation.navigate("HaberlerDetay", { id: item.id })}
    >
      <Image source={{ uri: item.resim }} style={styles.newsImageKategori} />
      <View style={{ flex: 1, marginLeft: 10,flexDirection:"column",justifyContent:"space-between" }}>
        {item.kategori && <Text style={styles.categoryTextKategori}>{item.kategori}</Text>}
        <Text style={styles.newsTitleKategori}>{item.baslik}</Text>
        <Text style={styles.newsDateKategori}>{item.tarih}</Text>
      </View>
    </TouchableOpacity>
  );

  const handlePress = async (url) => {
    const supported = await Linking.canOpenURL(url);
    if (supported) await Linking.openURL(url);
    else alert('Link açılamıyor: ' + url);
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#333" />
      </View>
    );
  }

  const firstThree = liste.slice(0, 3);
  const remaining = liste.slice(3);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={{ height: Platform.OS === "android" ? StatusBar.currentHeight : 0 }} />
      <View style={styles.container}>
        <Header navigation={navigation} getFormattedDate={getFormattedDate} onSearchPress={() => setSearchMode(!searchMode)} />

        {searchMode && (
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Haberlerde ara..."
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={searchNews}
              returnKeyType="search"
            />
            <TouchableOpacity onPress={searchNews} style={styles.searchBtn}>
              <Icon name="magnify" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        )}

        <ScrollView contentContainerStyle={{ paddingBottom: 50 }}>

{!adsLoading && ads.length > 0 && (
  <TouchableOpacity
    onPress={() => {
const index = (currentAdIndex - 0 + ads.length) % ads.length;
const url = ads[index]?.link;
if (url) handlePress(url);
    }}
    style={{ marginVertical: 12, alignItems: 'center' }}
  >
<Image
  source={{ uri: ads[(currentAdIndex - 0 + ads.length) % ads.length]?.resim }}
  style={{ width: SCREEN_WIDTH - 20, height: SCREEN_WIDTH * 0.2, resizeMode: 'stretch', borderRadius: 8 }}
/>
  </TouchableOpacity>
)}

          {/* Slider */}
          <FlatList
            ref={sliderRef}
            data={slider}
            renderItem={renderSliderItem}
            keyExtractor={(item, index) => "slider-" + index}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
          />
          <View style={styles.pagination}>
            {slider.map((_, index) => (
              <View key={index} style={[styles.dot, { backgroundColor: activeIndex === index ? '#FF6347' : '#ccc' }]} />
            ))}
          </View>

          {/* --- Slider altı reklam --- */}


          {/* İlk 3 Haber */}
          {firstThree.map((item, index) => (
            <TouchableOpacity
              key={"haber-ilk-" + index}
              style={styles.newsCardFull}
              onPress={() => navigation.navigate("HaberlerDetay", { id: item.id })}
            >
              <Image source={{ uri: item.resim }} style={styles.newsImageFull} />
              <View style={styles.newsTextContainer}>
                {item.kategori && (
                  <View style={styles.categoryBadgeFull}>
                    <Text style={styles.categoryTextFull}>{item.kategori}</Text>
                  </View>
                )}
                <Text style={styles.newsTitleFull}>{item.baslik}</Text>
                <Text style={styles.newsSummaryFull}>{item.ozet}</Text>
              </View>
            </TouchableOpacity>
          ))}
{!adsLoading && ads.length > 0 && (
  <TouchableOpacity
    onPress={() => {
const index = (currentAdIndex - 2 + ads.length) % ads.length;
const url = ads[index]?.link;
if (url) handlePress(url);
    }}
    style={{ marginVertical: 12, alignItems: 'center' }}
  >
<Image
  source={{ uri: ads[(currentAdIndex - 2 + ads.length) % ads.length]?.resim }}
  style={{ width: SCREEN_WIDTH - 20, height: SCREEN_WIDTH * 0.2, resizeMode: 'stretch', borderRadius: 8 }}
/>
  </TouchableOpacity>
)}

          {/* Foto Galeri */}
          <View style={{ paddingVertical: 10 }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 10, paddingHorizontal: 10 }}>Foto Galeri</Text>
            {photoLoading && <ActivityIndicator size="small" color="#333" />}
            <FlatList
              data={photoList}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => 'photo-' + item.id}
              onEndReached={() => fetchPhotos(photoPage)}
              onEndReachedThreshold={0.5}
              onScroll={(event) => {
                const slideIndex = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                setActivePhotoIndex(slideIndex);
              }}
              scrollEventThrottle={16}
              renderItem={({ item }) => (
                <View style={styles.photoCard}>
                  <Image source={{ uri: item.resim }} style={{ width: SCREEN_WIDTH, height: 200, resizeMode: 'cover' }} />
                  <View style={[styles.photoDarkOverlay, { backgroundColor: 'rgba(0,0,0,0.4)' }]} />
                  <View style={styles.photoOverlay}>
                    <Text style={styles.photoTitle}>{item.baslik || item.description || "Başlık yok"}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.photoSaveBtn}
                    onPress={async () => {
                      try {
                        const saved = await AsyncStorage.getItem("kaydedilenFotogaleriler");
                        let savedList = saved ? JSON.parse(saved) : [];
                        if (savedList.some((savedItem) => savedItem.id === item.id)) {
                          Alert.alert("Bilgi", "Bu galeri zaten kaydedilmiş.");
                          return;
                        }
                        savedList.push(item);
                        await AsyncStorage.setItem("kaydedilenFotogaleriler", JSON.stringify(savedList));
                        Alert.alert("Başarılı", "Galeri kaydedildi!");
                      } catch (e) {
                        Alert.alert("Hata", "Kaydetme işlemi başarısız oldu.");
                      }
                    }}
                  >
                    <Icon name="bookmark-outline" size={22} color="#fff" style={{ borderRadius: 20 }} />
                  </TouchableOpacity>
                </View>
              )}
            />
            <View style={styles.photoPagination}>
              {photoList.map((_, index) => (
                <View key={index} style={[styles.photoDot, { backgroundColor: activePhotoIndex === index ? '#FF6347' : '#ccc' }]} />
              ))}
            </View>
          </View>
{!adsLoading && ads.length > 0 && (
  <TouchableOpacity
    onPress={() => {
const index = (currentAdIndex - 3 + ads.length) % ads.length;
const url = ads[index]?.link;
if (url) handlePress(url);
    }}
    style={{ marginVertical: 12, alignItems: 'center' }}
  >
<Image
  source={{ uri: ads[(currentAdIndex - 3 + ads.length) % ads.length]?.resim }}
  style={{ width: SCREEN_WIDTH - 20, height: SCREEN_WIDTH * 0.2, resizeMode: 'stretch', borderRadius: 8 }}
/>
  </TouchableOpacity>
)}

          {/* Kalan Haberler */}
          {remaining.map((item, index) => (
            <View key={"haber-kalan-" + index}>
              {renderNewsItemKategoriStyle({ item })}
            </View>
          ))}
{!adsLoading && ads.length > 0 && (
  <TouchableOpacity
    onPress={() => {
const index = (currentAdIndex - 4 + ads.length) % ads.length;
const url = ads[index]?.link;
if (url) handlePress(url);
    }}
    style={{ marginVertical: 12, alignItems: 'center' }}
  >
<Image
  source={{ uri: ads[(currentAdIndex - 4 + ads.length) % ads.length]?.resim }}
  style={{ width: SCREEN_WIDTH - 20, height: SCREEN_WIDTH * 0.2, resizeMode: 'stretch', borderRadius: 8 }}
/>
  </TouchableOpacity>
)}


          {/* Footer */}
          <Footer
            socialLinks={[
              { name: "facebook", url: "https://www.facebook.com/avrupaninsesi" },
              { name: "twitter", url: "https://x.com/avrupaninsesieu" },
              { name: "instagram", url: "https://www.instagram.com/avrupaninsesi" },
              { name: "youtube", url: "https://www.youtube.com/@AvrupannSesi" }
            ]}
            kategoriId={5}
          />
        </ScrollView>
<TabBar 
  navigation={navigation} 
/>      
</View>
    </SafeAreaView>
  );
}

// --- Stil dosyası ---
const styles = StyleSheet.create({
  safeArea: { flex:1, backgroundColor:"#fff" },
  container: { flex: 1, backgroundColor: '#fff' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // Slider
  newsSliderCard: { width: SCREEN_WIDTH, borderRadius: 12, overflow: 'hidden' },
  newsSliderImage: { width: '100%', height: SCREEN_WIDTH * 0.6, resizeMode: 'cover' },
  overlay: { position: 'absolute', bottom: 0, width: '100%', backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 14, paddingVertical: 10 },
  newsSliderDate: { fontSize: 12, color: '#fff', marginBottom: 4 },
  newsSliderTitle: { fontSize: 15, fontWeight: 'bold', color: '#fff', marginBottom: 0 },
  newsSliderSummary: { fontSize: 14, color: '#fff' },
  pagination: { flexDirection: 'row', justifyContent: 'center', marginTop: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, marginHorizontal: 4 },

  categoryBadge: { position: 'absolute', top: 10, left: 10, backgroundColor: '#FF6347', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  categoryText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },

  newsCardFull: { marginBottom: 25,marginHorizontal:10, marginTop:10,backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden', elevation: 3 },
  newsImageFull: { width: SCREEN_WIDTH, height: 220, resizeMode: 'cover' },
  newsTextContainer: { paddingHorizontal: 15, paddingVertical: 12 },
  newsTitleFull: { fontSize: 14, fontWeight: 'bold', color: "#333", marginBottom: 6 },
  newsSummaryFull: { fontSize: 14, color: "#666" },

  newsCardKategori: { flexDirection: "row", backgroundColor: "#fff", alignItems:"center", margin:10, borderRadius: 8, overflow: "hidden", elevation: 2, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, padding: 10 },
  newsImageKategori: { width: 100, height: 80, borderRadius: 6 },
  categoryTextKategori: { fontSize: 12, color: '#FF6347', fontWeight: 'bold', marginBottom: 3 },
  newsTitleKategori: { fontSize: 16, fontWeight: "bold", color: "#333"},
  newsDateKategori: { fontSize: 12, color: "#999", marginVertical: 2},
  newsDescKategori: { fontSize: 12, color: "#666"},

  searchContainer: { flexDirection: "row", padding: 10, backgroundColor: "#fff", alignItems: "center" },
  searchInput: { flex: 1, borderWidth: 1, borderColor: "#ccc", borderRadius: 8, paddingHorizontal: 10, height: 40 },
  searchBtn: { marginLeft: 8, backgroundColor: "#333", padding: 8, borderRadius: 8 },

  photoCard: { width: SCREEN_WIDTH, height: 200, borderRadius: 12, overflow: 'hidden', marginVertical: 10 },
  photoDarkOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  photoOverlay: { position: 'absolute', bottom: 10, left: 10, right: 10 },
  photoTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  photoDesc: { fontSize: 14, color: '#fff' },
  photoPagination: { flexDirection: 'row', justifyContent: 'center', marginTop: 8 },
  photoDot: { width: 8, height: 8, borderRadius: 4, marginHorizontal: 4 },
  photoSaveBtn: { position: 'absolute', top: 10, right: 10, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, backgroundColor:"#9c9c9cff", padding:4 },
});
