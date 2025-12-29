import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Platform,
  StatusBar,
  SafeAreaView,
  Linking,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import Header from "./Header";
import TabBar from "./TabBar";
import Footer from "./Footer";

const BASE_URL = "https://api.avrupaninsesi.com";

const socialLinks = [
  { name: "facebook", url: "https://facebook.com" },
  { name: "instagram", url: "https://instagram.com" },
  { name: "youtube", url: "https://youtube.com" },
  { name: "twitter", url: "https://twitter.com" },
  { name: "gmail", url: "mailto:example@gmail.com" },
];

const Aramalar = () => {
  const navigation = useNavigation();
  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const fetchResults = async (arananKelime: string, sayfa = 1) => {
    if (!arananKelime) return;

    try {
      if (sayfa === 1) setLoading(true);

      const response = await fetch(
        `${BASE_URL}/arama/index?kelime=${encodeURIComponent(
          arananKelime
        )}&sayfa=${sayfa}`
      );
      const json = await response.json();
      if (json.hata === 0) {
        const newResults = json.veri || [];
        const uniqueResults =
          sayfa === 1
            ? newResults
            : [...results, ...newResults].filter(
                (v, i, a) => a.findIndex((t) => t.id === v.id) === i
              );

        setResults(uniqueResults);
        setHasMore(newResults.length === 5);
      }
    } catch (err: any) {
      alert("Bağlantı hatası: " + err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onSearch = () => {
    setPage(1);
    fetchResults(searchTerm, 1);
  };

  const loadMore = () => {
    if (loading || !hasMore) return;
    const nextPage = page + 1;
    setPage(nextPage);
    fetchResults(searchTerm, nextPage);
  };

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchResults(searchTerm, 1);
  };

  const handleLinkPress = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        alert("Geçersiz link: " + url);
      }
    } catch (err) {
      alert("Link açılamadı: " + err);
    }
  };

  const renderItem = ({ item, index }: any) => {
    const imageUrl =
      item.resim && item.resim.trim() !== ""
        ? item.resim.startsWith("http")
          ? item.resim
          : `${BASE_URL}${item.resim}`
        : null;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => handleLinkPress(item.url)} // Burada haber URL'si açılıyor
      >
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.image} />
        ) : (
          <View style={[styles.image, { backgroundColor: "#eee" }]} />
        )}
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.title}>{item.baslik}</Text>
          <Text style={styles.date}>{item.tarih}</Text>
          <Text numberOfLines={2} style={styles.description}>
            {item.description}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const getFormattedDate = () => {
    const now = new Date();
    return now.toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <View
        style={{ height: Platform.OS === "android" ? StatusBar.currentHeight : 0 }}
      />
      {/* Header */}
      <Header
        navigation={navigation}
        getFormattedDate={getFormattedDate}
        onSearchPress={() => {}}
      />

      {/* Arama Çubuğu */}
      <View style={styles.searchContainer}>
        <TextInput
          placeholder="Haber ara..."
          value={searchTerm}
          onChangeText={setSearchTerm}
          style={styles.input}
        />
        {searchTerm.length > 0 && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={() => setSearchTerm("")}
          >
            <Text style={{ color: "#aca5a5ff", fontWeight: "bold" }}>X</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={onSearch} style={styles.searchButton}>
          <Text style={{ color: "#fff" }}>Ara</Text>
        </TouchableOpacity>
      </View>

      {/* Sonuçlar */}
      {loading && page === 1 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#d32f2f" />
          <Text style={{ marginTop: 10 }}>Sayfa yükleniyor...</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          renderItem={renderItem}
          keyExtractor={(item, index) => `${item.id ?? index}-${index}`}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={{ padding: 10, paddingBottom: 80 }}
          ListEmptyComponent={
            !loading && (
              <View style={{ alignItems: "center", marginTop: 20 }}>
                <Text>Sonuç bulunamadı.</Text>
              </View>
            )
          }
          ListFooterComponent={
          <Footer
            socialLinks={[
              { name: "facebook", url: "https://www.facebook.com/avrupaninsesi" },
              { name: "twitter", url: "https://x.com/avrupaninsesieu" }, // X yerine twitter icon
              { name: "instagram", url: "https://www.instagram.com/avrupaninsesi" },
              { name: "youtube", url: "https://www.youtube.com/@AvrupannSesi" }
            ]}
          />          }
        />
      )}

      {/* TabBar */}
      <TabBar navigation={navigation} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  searchContainer: {
    flexDirection: "row",
    padding: 10,
    backgroundColor: "#f7f7f7",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 40,
    backgroundColor: "#fff",
  },
  searchButton: {
    marginLeft: 10,
    backgroundColor: "#d32f2f",
    paddingHorizontal: 15,
    justifyContent: "center",
    borderRadius: 8,
  },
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
  description: { fontSize: 13, color: "#666" },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  clearButton: {
    position: "absolute",
    right: 80, // Ara butonunun soluna denk gelecek
    top: 15,
    height: 30,
    width: 30,
    borderRadius: 15,
    backgroundColor: "#d6c9c96c",
    justifyContent: "center",
    alignItems: "center",
  },
});

export default Aramalar;
