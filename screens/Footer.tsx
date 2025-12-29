import React, { useEffect, useState } from 'react';
import { 
  View, Text, TouchableOpacity, StyleSheet, 
  ActivityIndicator, ScrollView,Image 
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import FontAwesome6 from 'react-native-vector-icons/FontAwesome6';
import { useNavigation } from '@react-navigation/native';

type SocialLink = {
  name: string;
  url: string;
};

type KategoriItem = {
  id: string;
  baslik: string;
  description: string;
  tur: string;
  link: string;
  icerik_sayisi: string;
};

type FooterProps = {
  socialLinks: SocialLink[];
};

export default function Footer({ socialLinks }: FooterProps) {
  const navigation = useNavigation();
  const [kategoriler, setKategoriler] = useState<KategoriItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchKategoriler = async () => {
    try {
      const response = await fetch(`https://api.avrupaninsesi.com/kategoriler/index`);
      const data = await response.json();
      if (data.hata === 0) {
        // "tur" boş veya "category" olan tüm kategorileri al
        const filtreli = data.veri.filter(
          (item: KategoriItem) => item.tur === "" || item.tur === "category"
        );
        setKategoriler(filtreli.slice(0, 5)); // sadece ilk 5 kategori
      }
    } catch (error) {
      console.error("Kategori verileri alınamadı:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKategoriler();
  }, []);

  return (
    <View style={styles.footer}>
          <Image source={require('../assets/akib-favicon.png')} style={styles.logo} />
      <Text style={styles.brandDesc}>
        Türkiye'nin en güncel haber kaynağı. Son dakika haberleri, politika, ekonomi, spor ve daha fazlası için bizi takip edin.
      </Text>
      
      {/* 🔗 Sosyal Medya Linkleri */}
      <View style={styles.socialContainer}>
        {socialLinks.map((item, index) => (
          <TouchableOpacity 
            key={index} 
            onPress={() => navigation.navigate("WebViewScreen", { url: item.url })} 
            style={styles.socialButton}
          >
            {item.name === "twitter" ? (
              <FontAwesome6 name="x-twitter" size={28} color="#fff" />
            ) : (
              <Icon name={item.name} size={30} color="#fff" />
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* 🗂️ Dinamik Kategoriler */}
      <View style={styles.section}>
        <Text style={styles.footerTextHeader}>Kategoriler</Text>
        {loading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <ScrollView style={{ maxHeight: 150 }}>
            {kategoriler.map((item) => (
              <TouchableOpacity 
                key={item.id} 
                onPress={() => navigation.navigate("KategoriSayfasi", { 
                  kategori_id: item.id, 
                  kategori_baslik: item.baslik 
                })}
              >
                <Text style={styles.footerText}>{item.baslik}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {/* ⚙️ Hizmetler */}
      <View style={styles.section}>
        <Text style={styles.footerTextHeader}>Hizmetler</Text>
        <Text style={styles.footerText}>Reklam Ver</Text>
        <Text style={styles.footerText}>İletişim</Text>
        <Text style={styles.footerText}>Hakkımızda</Text>
        <Text style={styles.footerText}>Gizlilik</Text>
        <Text style={styles.footerText}>Kullanım Şartları</Text>
      </View>

      {/* 🔻 Alt Bilgi */}
      <View style={styles.copyRight}>
        <Text style={styles.copyText}>2024 HaberTürk. Tüm Hakları Saklıdır</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { 
    paddingVertical: 45,
    paddingHorizontal: 20, 
    backgroundColor: "black" 
  },
  brandTitle: {
    fontWeight: 'bold', 
    marginBottom: 5, 
    color: "#ff0000ff",
    fontSize: 19
  },
  brandDesc: {
    color: "#dbd9d9ff",
    fontSize: 16
  },
  socialContainer: { 
    flexDirection: "row", 
    padding: 5, 
    marginTop: 10 
  },
  socialButton: { 
    marginHorizontal: 5, 
    marginVertical: 10 
  },
  section: { 
    flexDirection: "column", 
    padding: 5, 
    marginVertical: 10 
  },
  footerTextHeader: { 
    fontWeight: 'bold', 
    marginBottom: 5, 
    color: "#fff",
    fontSize: 19
  },
  footerText: { 
    color: "#dbd9d9ff", 
    fontSize: 17, 
    marginBottom: 5 
  },
  copyRight: { 
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 20 
  },
  copyText: {
    color: "grey",
    fontSize: 17
  },
    logo: {
    width: 150,
    height:60,
    resizeMode: 'contain',
  },
});
