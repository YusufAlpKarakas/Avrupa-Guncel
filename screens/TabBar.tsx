import React from "react";
import { View, TouchableOpacity, Text, StyleSheet } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

interface TabBarProps {
  navigation: any;
  notificationCount?: number;
}

const TabBar: React.FC<TabBarProps> = ({ navigation, notificationCount = 0 }) => {
  return (
    <View style={styles.tabBar}>
      <TouchableOpacity style={styles.tabItem} onPress={() => navigation.navigate("Home")}>
        <Icon name="home-outline" size={26} color="#333" />
        <Text style={styles.tabText}>Ana Sayfa</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.tabItem} onPress={() => navigation.navigate("VideoGaleri")}>
        <Icon name="newspaper-variant-outline" size={26} color="#333" />
        <Text style={styles.tabText}>Video Galeri</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.tabItem} onPress={() => navigation.navigate("FotoGaleri")}>
        <Icon name="image-outline" size={26} color="#333" />
        <Text style={styles.tabText}>Foto Galeri</Text>
      </TouchableOpacity>

      {/* BİLDİRİM İKONU + BADGE */}
      <TouchableOpacity style={styles.tabItem} onPress={() => navigation.navigate("Bildirimler")}>
<View style={{ position: "relative", justifyContent: "center", alignItems: "center" }}>
  <Icon name="bell-outline" size={26} color="#333" />

  {notificationCount > 0 && (
    <View style={{
      position: "absolute",
      right: -8,
      top: -4,
      backgroundColor: "red",
      borderRadius: 10,
      paddingHorizontal: 5,
      paddingVertical: 1,
      minWidth: 18,
      justifyContent: "center",
      alignItems: "center",
    }}>
      <Text style={{ color: "#fff", fontSize: 10, fontWeight: "bold" }}>
        {notificationCount}
      </Text>
    </View>
  )}
</View>

        <Text style={styles.tabText}>Bildirimler</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.tabItem} onPress={() => navigation.navigate("Kaydedilenler")}>
        <Icon name="bookmark-outline" size={26} color="#333" />
        <Text style={styles.tabText}>Kaydedilenler</Text>
      </TouchableOpacity>
    </View>
  );
};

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

export default TabBar;
