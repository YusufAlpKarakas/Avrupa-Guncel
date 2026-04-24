import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Platform,
  Dimensions,
  Linking,
  StatusBar,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';


import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import Header from './Header';
import TabBar from './TabBar';
import Footer from './Footer';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function HomeScreen({ navigation }) {

  /* -------------------- STATE -------------------- */
  const [loading, setLoading] = useState(true);
  const [slider, setSlider] = useState([]);
  const [liste, setListe] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const sliderRef = useRef(null);

  const [photoList, setPhotoList] = useState([]);
  const [photoLoading, setPhotoLoading] = useState(true);
  const [photoPage, setPhotoPage] = useState(1);

  /* ----------- REKLAMLAR ----------- */
  const [headerAds, setHeaderAds] = useState([]);
  const [ikinciAds, setIkinciAds] = useState([]);
  const [ucuncuAds, setUcuncuAds] = useState([]);
  const [adsLoading, setAdsLoading] = useState(true);
  const [notificationCount, setNotificationCount] = useState(0);

  /* -------------------- EFFECT -------------------- */
useEffect(() => {
  fetchData();
  fetchPhotos(1);
  fetchAds();
  loadNotificationCount();
}, []);


  /* -------------------- FONKSİYONLAR -------------------- */

  const getFormattedDate = () => {
    const days = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
    const months = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
    const now = new Date();
    return `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} ${days[now.getDay()]}`;
  };

  const fetchData = async () => {
    try {
      const res = await fetch('https://app.akibmedya.com/mobil_anasayfa/index');
      const json = await res.json();
      if (json.hata === 0) {
        setSlider(json.slider || []);
        const sorted = (json.liste || []).sort(
          (a, b) => new Date(b.tarih) - new Date(a.tarih)
        );
        setListe(sorted);
      }
    } catch (e) {
      console.log('Ana sayfa hata:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchPhotos = async (page) => {
    try {
      const res = await fetch(
        `https://app.akibmedya.com/kategoriler/liste?id=110&sayfa=${page}`
      );
      const json = await res.json();
      if (json.hata === 0 && json.veri) {
        setPhotoList(page === 1 ? json.veri : [...photoList, ...json.veri]);
        setPhotoPage(page + 1);
      }
    } catch (e) {
      console.log('Foto hata:', e);
    } finally {
      setPhotoLoading(false);
    }
  };

  const fetchAds = async () => {
    try {
      const res = await fetch('https://app.akibmedya.com/reklamlar/index');
      const json = await res.json();
      if (json.hata === 0 && json.veri) {
        setHeaderAds(json.veri.header || []);
        setIkinciAds(json.veri.ikinci || []);
        setUcuncuAds(json.veri.ucuncu || []);
      }
    } catch (e) {
      console.log('Reklam hata:', e);
    } finally {
      setAdsLoading(false);
    }
  };

  const handlePress = async (url) => {
    if (!url) return;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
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


  /* ----------- REKLAM ALANI (8 SANİYE DÖNEN) ----------- */
  const ReklamAlanı = ({ data }) => {
    const [index, setIndex] = useState(0);

    useEffect(() => {
      if (!data || data.length <= 1) return;

      const interval = setInterval(() => {
        setIndex(prev => (prev + 1) % data.length);
      }, 8000);

      return () => clearInterval(interval);
    }, [data]);

    if (!data || data.length === 0) return null;

    const item = data[index];

    return (
      <View style={{ marginVertical: 12, alignItems: 'center' }}>
        <TouchableOpacity onPress={() => handlePress(item.link)}>
          <Image
            source={{ uri: item.resim }}
            style={{
              width: SCREEN_WIDTH - 20,
              height: SCREEN_WIDTH * 0.2,
              resizeMode: 'stretch',
              borderRadius: 8
            }}
          />
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const firstThree = liste.slice(0, 3);
  const remaining = liste.slice(3);

  /* -------------------- RENDER -------------------- */
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={{ height: Platform.OS === 'android' ? StatusBar.currentHeight : 0 }} />

      <Header
        navigation={navigation}
        getFormattedDate={getFormattedDate}
      />

      <ScrollView>

        {!adsLoading && <ReklamAlanı data={headerAds} />}

        <FlatList
          ref={sliderRef}
          data={slider}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item, i) => 'slider-' + i}
          onScroll={e =>
            setActiveIndex(
              Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH)
            )
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => navigation.navigate('HaberlerDetay', { id: item.id })}
            >
              <Image source={{ uri: item.resim }} style={styles.sliderImage} />
              <View style={styles.overlay}>
                <Text style={styles.sliderTitle}>{item.baslik}</Text>
              </View>
            </TouchableOpacity>
          )}
        />

        {firstThree.map(item => (
          <TouchableOpacity
            key={item.id}
            style={styles.newsCard}
            onPress={() => navigation.navigate('HaberlerDetay', { id: item.id })}
          >
            <Image source={{ uri: item.resim }} style={styles.newsImage} />
            <Text style={styles.newsTitle}>{item.baslik}</Text>
          </TouchableOpacity>
        ))}

        {!adsLoading && <ReklamAlanı data={ikinciAds} />}

        <Text style={styles.sectionTitle}>Foto Galeri</Text>

        <FlatList
          data={photoList}
          horizontal
          pagingEnabled
          keyExtractor={item => 'photo-' + item.id}
          onEndReached={() => fetchPhotos(photoPage)}
          renderItem={({ item }) => (
            <View style={styles.photoCard}>
              <Image source={{ uri: item.resim }} style={styles.photoImage} />
            </View>
          )}
        />

        {!adsLoading && <ReklamAlanı data={ucuncuAds} />}

{remaining.map((item, index) => (
  <React.Fragment key={item.id}>

    {/* HABER */}
    <TouchableOpacity
      style={styles.newsRow}
      onPress={() => navigation.navigate('HaberlerDetay', { id: item.id })}
    >
      <Image source={{ uri: item.resim }} style={styles.newsRowImage} />
      <Text style={styles.newsRowTitle}>{item.baslik}</Text>
    </TouchableOpacity>

    {/* HER 4 HABERDE BİR REKLAM */}
    {(index + 1) % 4 === 0 && !adsLoading && (
      <ReklamAlanı
        data={Math.floor(index / 4) % 2 === 0 ? ikinciAds : ucuncuAds}
      />
    )}

  </React.Fragment>
))}


        <Footer
          kategoriId={5}
          socialLinks={[
              { name: "facebook", url: "https:\/\/www.facebook.com\/akibmedya" },
              { name: "instagram", url: "https:\/\/www.instagram.com\/akibmedya"},
              { name: "youtube", url: "https:\/\/www.youtube.com\/@akibmedya"},
              { name: "x", url: "https:\/\/x.com\/akibmedya"},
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

/* -------------------- STYLES -------------------- */
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  sliderImage: { width: SCREEN_WIDTH, height: 220 },
  overlay: {
    position: 'absolute',
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    width: '100%',
    padding: 10
  },
  sliderTitle: { color: '#fff', fontWeight: 'bold' },

  newsCard: { margin: 10 },
  newsImage: { height: 200, borderRadius: 10 },
  newsTitle: { fontSize: 16, fontWeight: 'bold', marginTop: 5 },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', margin: 10 },

  photoCard: { width: SCREEN_WIDTH, height: 200 },
  photoImage: { width: '100%', height: '100%' },

  newsRow: { flexDirection: 'row', margin: 10 },
  newsRowImage: { width: 100, height: 70, borderRadius: 6 },
  newsRowTitle: { flex: 1, marginLeft: 10 }
});
