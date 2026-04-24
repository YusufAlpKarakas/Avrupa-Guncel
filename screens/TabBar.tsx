import React from "react";
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import AsyncStorage from '@react-native-async-storage/async-storage';

interface TabBarProps {
  navigation: any;
  notificationCount: number;
  onClearNotifications: () => void;
}


const TabBar: React.FC<TabBarProps> = ({
  navigation,
  notificationCount,
  onClearNotifications,
}) => {
    console.log("🔔 TABBAR notificationCount:", notificationCount);

  return (
    <View style={styles.tabBar}>
      {/* ANA SAYFA */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => navigation.navigate("Home")}
      >
        <Icon name="home-outline" size={26} color="#333" />
        <Text style={styles.tabText}>Ana Sayfa</Text>
      </TouchableOpacity>

      {/* VİDEO GALERİ */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => navigation.navigate("VideoGaleri")}
      >
        <Icon
          name="newspaper-variant-outline"
          size={26}
          color="#333"
        />
        <Text style={styles.tabText}>Video Galeri</Text>
      </TouchableOpacity>

      {/* FOTO GALERİ */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => navigation.navigate("FotoGaleri")}
      >
        <Icon name="image-outline" size={26} color="#333" />
        <Text style={styles.tabText}>Foto Galeri</Text>
      </TouchableOpacity>

      {/* 🔔 BİLDİRİMLER */}
<TouchableOpacity
  style={styles.tabItem}
  onPress={() => {
    onClearNotifications?.(); // 🔒 badge sıfırlanıyor
    navigation.navigate("Bildirimler");
  }}
>
  <View style={styles.iconWrapper}>
    <Icon name="bell-outline" size={26} color="#333" />
    {notificationCount > 0 && (
      <View style={styles.badge}>
        <Text style={styles.badgeText}>
          {notificationCount > 99 ? "99+" : notificationCount}
        </Text>
      </View>
    )}
  </View>
  <Text style={styles.tabText}>Bildirimler</Text>
</TouchableOpacity>


      {/* KAYDEDİLENLER */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => navigation.navigate("Kaydedilenler")}
      >
        <Icon
          name="bookmark-outline"
          size={26}
          color="#333"
        />
        <Text style={styles.tabText}>Kaydedilenler</Text>
      </TouchableOpacity>
    </View>
  );
};

export default TabBar;
const styles = StyleSheet.create({
  tabBar: {
    height: 90,
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
    backgroundColor: "#fff",
    position: "absolute",
    bottom: 0,
    width: "100%",
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tabText: {
    fontSize: 12,
    color: "#333",
    marginTop: 2,
  },
  iconWrapper: {
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  badge: {
    position: "absolute",
    top: -5,
    right: -10,
    backgroundColor: "red",
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 10,
    minWidth: 18,
    alignItems: "center",
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
});
