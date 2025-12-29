import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  SafeAreaView,
  ScrollView,
  Platform,
  StatusBar,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import Footer from "./Footer";
import Header from "./Header";
import TabBar from "./TabBar";

// HTML entity decode fonksiyonu
const decodeHtml = (html: string) => {
  if (!html) return "";
  return html.replace(/&#(\d+);/g, (_, num) => String.fromCharCode(num));
};

export default function Kaydedilenler({ navigation }) {
  const [newsList, setNewsList] = useState([]);
  const [galleryList, setGalleryList] = useState([]);
  const [videoList, setVideoList] = useState([]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadSaved();
    });
    return unsubscribe;
  }, [navigation]);

  const loadSaved = async () => {
    try {
      const savedNews = await AsyncStorage.getItem("kaydedilenler");
      const savedGallery = await AsyncStorage.getItem("kaydedilenFotogaleriler");
      const savedVideos = await AsyncStorage.getItem("kaydedilenVideolar");

      let newsList = savedNews ? JSON.parse(savedNews) : [];
      let galleryList = savedGallery ? JSON.parse(savedGallery) : [];
      let videoList = savedVideos ? JSON.parse(savedVideos) : [];

      // 🔹 En fazla 15 haber
      if (newsList.length > 15) {
        newsList = newsList.slice(-15);
        await AsyncStorage.setItem("kaydedilenler", JSON.stringify(newsList));
      }

      // 🔹 En fazla 15 fotogaleri
      if (galleryList.length > 15) {
        galleryList = galleryList.slice(-15);
        await AsyncStorage.setItem("kaydedilenFotogaleriler", JSON.stringify(galleryList));
      }

      // 🔹 En fazla 15 video
      if (videoList.length > 15) {
        videoList = videoList.slice(-15);
        await AsyncStorage.setItem("kaydedilenVideolar", JSON.stringify(videoList));
      }

      // Fotogaleri resimlerini düzelt
      galleryList = await Promise.all(
        galleryList.map(async (item) => {
          try {
            if (item.resim && item.resim.includes("/wp-json/wp/v2/media/")) {
              const mediaRes = await fetch(item.resim);
              const mediaJson = await mediaRes.json();
              return { ...item, resim: mediaJson.source_url || item.resim };
            }
            return item;
          } catch (e) {
            console.log("Galeri resmi alınamadı:", e.message);
            return item;
          }
        })
      );

      setNewsList(newsList);
      setGalleryList(galleryList);
      setVideoList(videoList);
    } catch (e) {
      Alert.alert("Hata", "Kaydedilenler yüklenemedi.");
    }
  };

  const removeItem = async (id, type) => {
    try {
      const key =
        type === "haber"
          ? "kaydedilenler"
          : type === "galeri"
          ? "kaydedilenFotogaleriler"
          : "kaydedilenVideolar";

      const saved = await AsyncStorage.getItem(key);
      let savedList = saved ? JSON.parse(saved) : [];

      const updatedList = savedList.filter((item) => item.id !== id);
      await AsyncStorage.setItem(key, JSON.stringify(updatedList));

      if (type === "haber") setNewsList(updatedList);
      else if (type === "galeri") setGalleryList(updatedList);
      else setVideoList(updatedList);

      Alert.alert(
        "Silindi",
        `${
          type === "haber"
            ? "Haber"
            : type === "galeri"
            ? "Fotogaleri"
            : "Video"
        } kaydedilenlerden çıkarıldı.`
      );
    } catch (e) {
      Alert.alert("Hata", "Silme işlemi başarısız oldu.");
    }
  };

  const getFormattedDate = () => {
    const days = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
    const months = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
    const now = new Date();
    return `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} ${days[now.getDay()]}`;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={{ height: Platform.OS === "android" ? StatusBar.currentHeight : 0 }} />

      <View style={styles.container}>
        <Header
          navigation={navigation}
          getFormattedDate={getFormattedDate}
          onSearchPress={() => Alert.alert("Arama", "Arama butonuna tıklandı.")}
        />

        <View style={styles.pageTitleContainer}>
          <Text style={styles.pageTitle}>Kaydedilenler</Text>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
          {/* Haberler */}
          <Text style={styles.sectionTitle}>Haberler</Text>
          {newsList.length === 0 ? (
            <Text style={styles.empty}>Henüz kaydedilen haber yok.</Text>
          ) : (
            newsList.map((item) => (
              <View key={item.id} style={styles.card}>
                <TouchableOpacity
                  style={{ flexDirection: "row", flex: 1 }}
                  onPress={() =>
                    navigation.navigate("HaberlerDetay", { id: item.id })
                  }
                >
                  {item.resim && (
                    <Image source={{ uri: item.resim }} style={styles.image} />
                  )}
                  <View style={styles.textContainer}>
                    <Text style={styles.title}>{decodeHtml(item.baslik)}</Text>
                    <Text style={styles.date}>{item.tarih}</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.removeBtn}
                  onPress={() => removeItem(item.id, "haber")}
                >
                  <Text style={styles.removeText}>Çıkar</Text>
                </TouchableOpacity>
              </View>
            ))
          )}

          {/* Fotogaleriler */}
          <Text style={styles.sectionTitle}>Fotogaleriler</Text>
          {galleryList.length === 0 ? (
            <Text style={styles.empty}>Henüz kaydedilen fotogaleri yok.</Text>
          ) : (
            galleryList.map((item) => (
              <View key={item.id} style={styles.card}>
                <TouchableOpacity
                  style={{ flexDirection: "row", flex: 1 }}
                  onPress={() =>
                    navigation.navigate("FotoGaleriDetay", { id: item.id })
                  }
                >
                  {item.resim && (
                    <Image source={{ uri: item.resim }} style={styles.image} />
                  )}
                  <View style={styles.textContainer}>
                    <Text style={styles.title}>{decodeHtml(item.baslik)}</Text>
                    <Text style={styles.date}>{item.tarih}</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.removeBtn}
                  onPress={() => removeItem(item.id, "galeri")}
                >
                  <Text style={styles.removeText}>Çıkar</Text>
                </TouchableOpacity>
              </View>
            ))
          )}

          {/* Videolar */}
          <Text style={styles.sectionTitle}>Video Galeri</Text>
          {videoList.length === 0 ? (
            <Text style={styles.empty}>Henüz kaydedilen video yok.</Text>
          ) : (
            videoList.map((item) => (
              <View key={item.id} style={styles.card}>
                <TouchableOpacity
                  style={{ flexDirection: "row", flex: 1 }}
                  onPress={() => navigation.navigate("VideoGaleriDetay", { id: item.id })}
                >
                  {item.resim && (
                    <Image source={{ uri: item.resim }} style={styles.image} />
                  )}
                  <View style={styles.textContainer}>
                    <Text style={styles.title}>{item.baslik || "Başlık yok"}</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.removeBtn}
                  onPress={() => removeItem(item.id, "video")}
                >
                  <Text style={styles.removeText}>Çıkar</Text>
                </TouchableOpacity>
              </View>
            ))
          )}

          <Footer
            socialLinks={[
              { name: "facebook", url: "https://www.facebook.com/avrupaninsesi" },
              { name: "twitter", url: "https://x.com/avrupaninsesieu" },
              { name: "instagram", url: "https://www.instagram.com/avrupaninsesi" },
              { name: "youtube", url: "https://www.youtube.com/@AvrupannSesi" }
            ]}
          />
        </ScrollView>

        <View style={styles.fixedTabBar}>
          <TabBar navigation={navigation} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },
  container: { flex: 1, backgroundColor: "#fff" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    marginHorizontal: 15,
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    overflow: "hidden",
    elevation: 2,
  },
  image: { width: 90, height: 90, resizeMode: "cover" },
  textContainer: { flex: 1, padding: 10 },
  title: { fontSize: 16, fontWeight: "bold", color: "#333" },
  date: { fontSize: 12, color: "#666", marginTop: 4 },
  empty: { textAlign: "center", marginVertical: 10, fontSize: 15, color: "#888" },
  removeBtn: {
    backgroundColor: "#d32f2f",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
  },
  removeText: { color: "#fff", fontWeight: "bold", fontSize: 13 },
  pageTitleContainer: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: "#f7f7f7",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  pageTitle: { fontSize: 20, fontWeight: "bold", color: "#333" },
  sectionTitle: { fontSize: 18, fontWeight: "600", marginVertical: 10, marginLeft: 15, color: "#222" },
  fixedTabBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
});
