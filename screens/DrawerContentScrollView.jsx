import React, { useEffect, useState } from 'react';
import { 
  View, Text, TouchableOpacity, StyleSheet, 
  ScrollView, ActivityIndicator, Alert, Image, Linking,
  SafeAreaView, Platform, StatusBar
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import FontAwesome6 from 'react-native-vector-icons/FontAwesome6';

export default function CustomDrawerContent(props) {
  const navigation = useNavigation();
  const [kategoriler, setKategoriler] = useState([]);
  const [loading, setLoading] = useState(true);

  const socialLinks = [
    { name: "facebook", url: "https://www.facebook.com/avrupaninsesi", color: "#1877F2" },
    { name: "instagram", url: "https://www.instagram.com/avrupaninsesi", color: "#E1306C" },
    { name: "youtube", url: "https://www.youtube.com/@AvrupannSesi", color: "#FF0000" },
    { name: "x", url: "https://x.com/avrupaninsesieu", color: "#000000" },
  ];

  useEffect(() => {
    fetchKategoriler();
  }, []);

  const fetchKategoriler = async () => {
    try {
      const response = await fetch('https://app.akibmedya.com/kategoriler/index');
      const json = await response.json();
      if (json.hata === 0) {
        // tüm kategorileri al
        const allCategories = json.veri || [];
        setKategoriler(allCategories);
      } else {
        Alert.alert("Hata", json.hata_mesaj || "Veri alınamadı");
      }
    } catch (error) {
      Alert.alert("Bağlantı Hatası", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialPress = async (url) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) await Linking.openURL(url);
      else alert("Geçersiz link: " + url);
    } catch (err) {
      alert("Link açılamadı: " + err);
    }
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#d32f2f" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={{ flex: 1 }}>
        {/* Üst Kısım (Logo + Başlık) */}
        <View style={styles.headerContainer}>
          <Image 
            source={require('../assets/akib-favicon.png')} 
            style={styles.logo} 
          />
          <Text style={styles.appName}>Akib Medya</Text>
        </View>

        <ScrollView style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>Kategoriler</Text>
          {kategoriler.map((kategori) => (
            <TouchableOpacity
              key={kategori.id}
              style={styles.item}
              onPress={() => {
                props.navigation.closeDrawer();
                navigation.navigate('KategoriSayfasi', { 
                  kategori_id: kategori.id,
                  kategori_baslik: kategori.baslik
                });
              }}
            >
              <View style={styles.itemLeft}>
                <Icon name="newspaper" size={22} color="#d32f2f" />
                <Text style={styles.itemText}>{kategori.baslik}</Text>
              </View>
              <Icon name="chevron-right" size={22} color="#999" />
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Alt Menü + Sosyal Medya */}
        <View style={styles.footer}>
          <View style={styles.footerRow}>
            {socialLinks.map((link) => (
              <TouchableOpacity
                key={link.name}
                style={styles.socialButton}
                onPress={() => handleSocialPress(link.url)}
              >
                {link.name === "x" ? (
                  <FontAwesome6 name="x-twitter" size={26} color={link.color} />
                ) : (
                  <Icon name={link.name} size={28} color={link.color} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerContainer: {
    backgroundColor: '#d32f2f',
    paddingVertical: 30,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center'
  },
  logo: { width: 50, height: 50, borderRadius: 25, marginRight: 10 },
  appName: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  sectionTitle: { 
    fontSize: 16, 
    fontWeight: '600', 
    marginVertical: 10, 
    paddingHorizontal: 15, 
    color: '#444' 
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  itemLeft: { flexDirection: 'row', alignItems: 'center' },
  itemText: { fontSize: 15, marginLeft: 10, color: '#333' },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#eee',
    padding: 10,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 5,
  },
  socialButton: { padding: 5 },
});
