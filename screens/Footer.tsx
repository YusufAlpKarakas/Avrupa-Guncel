import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Image,
  Linking,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import FontAwesome6 from 'react-native-vector-icons/FontAwesome6';
import { useNavigation } from '@react-navigation/native';

/* ---------------- TYPES ---------------- */

type SocialLink = {
  name: string;
  url: string;
};

type KategoriItem = {
  id: string;
  baslik: string;
  tur: string;
};

type SayfaItem = {
  baslik: string;
  detay: string;
};

type FooterProps = {
  socialLinks: SocialLink[];
};

/* ---------------- COMPONENT ---------------- */

export default function Footer({ socialLinks }: FooterProps) {
  const navigation = useNavigation<any>();

  const [kategoriler, setKategoriler] = useState<KategoriItem[]>([]);
  const [sayfalar, setSayfalar] = useState<SayfaItem[]>([]);
  const [loadingKategori, setLoadingKategori] = useState(true);
  const [loadingSayfa, setLoadingSayfa] = useState(true);

  /* ---------------- SOSYAL MEDYA (DRAWER İLE AYNI) ---------------- */

  const handleSocialPress = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      }
    } catch (err) {
      console.log('Link açılamadı:', err);
    }
  };

  /* ---------------- KATEGORİLER ---------------- */

  const fetchKategoriler = async () => {
    try {
      const res = await fetch('https://app.akibmedya.com/kategoriler/index');
      const json = await res.json();
      if (json.hata === 0) {
        const filtreli = json.veri.filter(
          (item: KategoriItem) =>
            item.tur === '' || item.tur === 'category'
        );
        setKategoriler(filtreli.slice(0, 5));
      }
    } catch (e) {
      console.log(e);
    } finally {
      setLoadingKategori(false);
    }
  };

  /* ---------------- SAYFALAR ---------------- */

  const fetchSayfalar = async () => {
    try {
      const res = await fetch('https://app.akibmedya.com/genel/index');
      const json = await res.json();
      if (json.hata === 0 && json.veri.length > 0) {
        setSayfalar(json.veri[0].sayfalar);
      }
    } catch (e) {
      console.log(e);
    } finally {
      setLoadingSayfa(false);
    }
  };

  useEffect(() => {
    fetchKategoriler();
    fetchSayfalar();
  }, []);

  /* ---------------- UI ---------------- */

  return (
    <View style={styles.footer}>
      <Image
        source={require('../assets/yeni-logo.png')}
        style={styles.logo}
      />

      <Text style={styles.brandDesc}>
        Türkiye'nin en güncel haber kaynağı. Son dakika haberleri,
        politika, ekonomi, spor ve daha fazlası için bizi takip edin.
      </Text>

      {/* SOSYAL MEDYA (ARTIK HATASIZ) */}
      <View style={styles.socialContainer}>
        {socialLinks.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.socialButton}
            onPress={() => handleSocialPress(item.url)}
          >
            {item.name === 'x' ? (
              <FontAwesome6 name="x-twitter" size={26} color="#fff" />
            ) : (
              <Icon name={item.name} size={28} color="#fff" />
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* KATEGORİLER */}
      <View style={styles.section}>
        <Text style={styles.footerTextHeader}>Kategoriler</Text>

        {loadingKategori ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <ScrollView style={{ maxHeight: 150 }}>
            {kategoriler.map(item => (
              <TouchableOpacity
                key={item.id}
                onPress={() =>
                  navigation.navigate('KategoriSayfasi', {
                    kategori_id: item.id,
                    kategori_baslik: item.baslik,
                  })
                }
              >
                <Text style={styles.footerText}>{item.baslik}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {/* BİLGİLER */}
      <View style={styles.section}>
        <Text style={styles.footerTextHeader}>Bilgiler</Text>

        {loadingSayfa ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          sayfalar.map((item, index) => (
            <TouchableOpacity
              key={index}
              onPress={() =>
                navigation.navigate('FooterDetay', {
                  baslik: item.baslik,
                  detay: item.detay,
                })
              }
            >
              <Text style={styles.footerText}>{item.baslik}</Text>
            </TouchableOpacity>
          ))
        )}
      </View>

      <View style={styles.copyRight}>
        <Text style={styles.copyText}>
          © 2024 Akib Medya. Tüm Hakları Saklıdır.
        </Text>
      </View>
    </View>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  footer: {
    paddingVertical: 45,
    paddingHorizontal: 20,
    backgroundColor: 'black',
  },
  brandDesc: {
    color: '#dbd9d9ff',
    fontSize: 16,
    marginVertical: 10,
  },
  socialContainer: {
    flexDirection: 'row',
    marginTop: 10,
  },
  socialButton: {
    marginRight: 10,
  },
  section: {
    marginTop: 20,
  },
  footerTextHeader: {
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#fff',
    fontSize: 19,
  },
  footerText: {
    color: '#dbd9d9ff',
    fontSize: 17,
    marginBottom: 6,
  },
  copyRight: {
    marginTop: 30,
    alignItems: 'center',
  },
  copyText: {
    color: 'grey',
    fontSize: 15,
  },
  logo: {
    width: 150,
    height: 70,
    resizeMode: 'contain',
    marginBottom: 10,
  },
});
