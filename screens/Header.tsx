import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Platform,Alert } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

type HeaderProps = {
  navigation: any;
  getFormattedDate: () => string;
  onSearchPress?: () => void;
};

export default function Header({ navigation, getFormattedDate, onSearchPress }: HeaderProps) {
  return (
    <>
      {/* Header */}
      <View style={styles.header}>
          <TouchableOpacity
            onPress={() => {
              if (navigation.getParent()?.openDrawer) {
                navigation.getParent().openDrawer(); // Drawer parent varsa aç
              } else {
                Alert.alert('Menü açılamıyor', 'Bu ekran Drawer child’ı değil.');
              }
            }}
          >
            <Icon name="menu" size={28} color="#333" />
          </TouchableOpacity>
          <Image source={require('../assets/yeni-logo.png')} style={styles.logo} />
          <TouchableOpacity onPress={() => navigation.navigate('Aramalar')}>
            <Icon 
              name="magnify" 
              size={28} 
              color="#00028bff" 
              style={{padding:5,backgroundColor:"#424abb25",borderRadius:8}}/>
          </TouchableOpacity>
      </View>

      {/* Hoşgeldiniz ve Tarih */}
      <View style={styles.welcomeContainer}>
        <Text style={styles.welcomeText}>Bugün {getFormattedDate()}</Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingTop:0,
    backgroundColor: '#fff',
    elevation: Platform.OS === 'android' ? 0 : 0,
  },
  logo: {
    width: 250,
    height:50,
    resizeMode: 'contain',
  },
  welcomeContainer: {
    paddingHorizontal: 15,
    paddingVertical: 5,
    backgroundColor: '#f7f7f7',
  },
  welcomeText: {
    fontSize: 14,
    color: '#000000ff',
    fontWeight:"bold"
  },
});
