import React, { useEffect, useState, useRef } from 'react'; // useRef eklendi
import { View, Text, StyleSheet, Image, ScrollView, Dimensions, SafeAreaView, TouchableOpacity, Platform, ActivityIndicator } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import RenderHTML from 'react-native-render-html';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const { width } = Dimensions.get('window');

export default function DuyuruDetay() {
  const route = useRoute<any>();
  const navigation = useNavigation();


  const { duyuru, id } = route.params || {};

  const [currentDuyuru, setCurrentDuyuru] = useState(duyuru); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);


  const isMounted = useRef(true);

  useEffect(() => {

    isMounted.current = true;


    return () => {
      isMounted.current = false;
    };
  }, []); 

  useEffect(() => {

    if (duyuru) {
      if (isMounted.current) { 
        setCurrentDuyuru(duyuru);
        setLoading(false);
        setError(null);
      }
      return;
    }

    const fetchDuyuruDetayById = async () => {
      if (!id) {
        if (isMounted.current) { 
          setLoading(false);
          setError("Duyuru ID'si bulunamadı.");
        }
        console.warn("DuyuruDetay: ID parametresi eksik.");
        return;
      }

      if (isMounted.current) { 
        setLoading(true);
        setError(null);
      }

      let rawResponseText = ''; 
      try {
        
        
        
        const apiUrl = `https://app.akibmedya.com/mobil_anasayfa/duyurular`;
        console.log("DuyuruDetay: API çağrısı yapılıyor:", apiUrl); // API çağrısı logu
        const response = await fetch(apiUrl);
        
        
        rawResponseText = await response.text();
        

        if (!response.ok) {
          console.error(`DuyuruDetay: API HTTP Hatası: ${response.status} ${response.statusText} - Yanıt: ${rawResponseText}`);
          throw new Error(`API hatası: ${response.status} ${response.statusText}`);
        }
        
        
        const jsonResponse = JSON.parse(rawResponseText); 
        
        
        
        if (isMounted.current) {
          
          if (jsonResponse && jsonResponse.hata === 0 && Array.isArray(jsonResponse.veri)) { 
            console.log(`DuyuruDetay: Aranan ID: ${id}`); // Aranan ID'yi logla
            
            const foundDuyuru = jsonResponse.veri.find(item => String(item.id) === String(id));
            if (foundDuyuru) {
              setCurrentDuyuru(foundDuyuru);
              console.log("DuyuruDetay: Duyuru başarıyla bulundu:", foundDuyuru.baslik);
            } else {
              setError(`Belirtilen ID (${id}) ile duyuru bulunamadı.`);
              console.warn(`DuyuruDetay: ID ${id} ile duyuru bulunamadı. Mevcut duyurular:`, jsonResponse.veri.map(d => d.id));
            }
          } else {
            setError(jsonResponse.hata_mesaj || "Duyuru listesi alınamadı veya format hatalı.");
            console.error("DuyuruDetay: API yanıt formatı beklenenden farklı veya hata mesajı var.");
          }
        }
      } catch (err) {
        if (isMounted.current) { 
          console.error("DuyuruDetay: Veri çekilirken genel hata:", err);
          
          if (err instanceof SyntaxError) {
              setError(`API yanıtı okunamadı (JSON hatası). Yanıtın başlangıcı: ${rawResponseText.substring(0, 100)}...`);
          } else {
              setError("Duyuru detayı çekilirken bir sorun oluştu. Lütfen tekrar deneyin.");
          }
        }
      } finally {
        if (isMounted.current) { 
          setLoading(false);
        }
      }
    };

    
    if (id) {
      fetchDuyuruDetayById();
    }
  }, [duyuru, id]); 

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0000ff" />
        <Text style={styles.messageText}>Duyuru yükleniyor...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Hata: {error}</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}><Icon name="arrow-left" size={20} color="black" /> Geri Dön</Text>
        </TouchableOpacity>
      </View>
    );
  }

  
  if (!currentDuyuru) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Duyuru detayı bulunamadı.</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}><Icon name="arrow-left" size={20} color="black" /> Geri Dön</Text>
        </TouchableOpacity>
      </View>
    );
  }

  
  return (
    <View style={styles.container}>
      <View style={{
        height: Platform.OS === "android" ? 90 : 100,
        paddingTop: Platform.OS === 'android' ? 30 : 30,
        width: "100%",
        paddingHorizontal: 20, flexDirection: "row", shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 6,
        zIndex: 1,
        backgroundColor: "#fbfbfb",
        alignItems: "center"

      }}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}><Icon name="arrow-left" size={20} color="black" /></Text>
        </TouchableOpacity>
        <Text style={{ fontFamily: "Montserrat-Regular", fontSize: 18 }}>Duyuru Detay</Text>
      </View>
      <ScrollView
        overScrollMode="never"
        contentContainerStyle={styles.scrollContent}
      >
        <View style={{ alignItems: "flex-start" }}>
          <Text style={styles.title}>{currentDuyuru?.baslik}</Text>
          <Text style={styles.date}>{currentDuyuru?.tarih}</Text>
        </View>
        <View style={{ width: "100%", borderBottomWidth: 2, borderBottomColor: "#eee", marginBottom: 40, marginTop: 20 }}></View>

        <Image
          source={currentDuyuru.resim ? { uri: currentDuyuru.resim } : require('../assets/placeholder.jpg')}
          style={styles.image}
        />
        {/* RenderHTML kullanarak duyuru içeriğini gösteriyoruz */}
        <RenderHTML
          contentWidth={width * 0.9}
          source={{ html: currentDuyuru.icerik || "<p>Detay bulunamadı.</p>" }}
          baseStyle={styles.htmlText}
          tagsStyles={{
            p: { marginVertical: 0, lineHeight: 20, textAlign: "left" },
            strong: { fontWeight: 'bold' },
          }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingBottom: 0
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingVertical: 20,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  backButton: {
    marginRight: 10,
    padding: 5,
  },
  backText: {
    fontFamily: "Montserrat-Bold",
    color: 'black',
    fontSize: 18,
    fontWeight: 'bold',
    flexDirection: "row",
    alignItems: "center",
  },
  image: {
    width: width * 1,
    height: 200,
    resizeMode: 'cover',
    marginBottom: 15,
    backgroundColor: "lightgrey"
  },
  title: {
    fontSize: 22,
    fontFamily: 'Montserrat-Bold',
    color: '#333',
    marginBottom: 10,
    textAlign: "left",
  },
  date: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: 'gray',
    marginBottom: 20,
    textAlign: "left",
  },
  description: { // Bu stil artık kullanılmayabilir eğer içerik RenderHTML ile gösteriliyorsa
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: '#444',
    textAlign: 'left',
    lineHeight: 24,
  },
  htmlText: { // RenderHTML için base stil
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: '#444',
    lineHeight: 24,
    textAlign: 'justify',
    paddingHorizontal: 10
  },
  errorText: {
    color: 'red',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 10,
  },
  messageText: { // Yeni eklendi
    marginTop: 10,
    fontSize: 16,
    color: '#333',
  },
});
