import React from 'react';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { StyleSheet } from 'react-native';

// Sayfalar
import Home from './screens/Home';
import HaberlerDetay from './screens/HaberlerDetay';
import CustomDrawerContent from './screens/DrawerContentScrollView';
import Duyurular from './screens/Duyurular';
import DuyuruDetay from './screens/DuyuruDetay';
import Bildirimler from './screens/Bildirimler';
import KategoriSayfasi from './screens/KategoriSayfasi';
import Kaydedilenler from './screens/Kaydedilenler';
import FotoGaleri from './screens/FotoGaleri';
import Haberler from './screens/VideoGaleri';
import Aramalar from './screens/Aramalar';
import { useNotification } from './src/notification/useNotification';
import VideoGaleri from './screens/VideoGaleri';
import FooterDetay from './screens/FooterDetay';
const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

// Drawer içinde Stack açarak tüm ekranları Drawer child yapıyoruz
function DrawerStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={Home} />
      <Stack.Screen name="HaberlerDetay" component={HaberlerDetay} />
      <Stack.Screen name="Duyurular" component={Duyurular} />
      <Stack.Screen name="DuyuruDetay" component={DuyuruDetay} />
      <Stack.Screen name="KategoriSayfasi" component={KategoriSayfasi} />
      <Stack.Screen name="Bildirimler" component={Bildirimler} />
      <Stack.Screen name="Kaydedilenler" component={Kaydedilenler} />
      <Stack.Screen name="FotoGaleri" component={FotoGaleri} />
      <Stack.Screen name="VideoGaleri" component={VideoGaleri} />
      <Stack.Screen name="Aramalar" component={Aramalar} />
      <Stack.Screen name="FooterDetay" component={FooterDetay} />
    </Stack.Navigator>
  );
}

// Ana Drawer
function DrawerScreens() {
  return (
    <Drawer.Navigator
      initialRouteName="Anasayfa"
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        drawerPosition: 'left',
        drawerStyle: { backgroundColor: "rgb(236, 236, 236)", width: 320 },
        drawerActiveTintColor: '#f0f',
        drawerInactiveTintColor: '#ccc',
        drawerActiveBackgroundColor: '#f3e5f5',
        drawerItemStyle: {
          borderRadius: 6,
          marginVertical: 5,
          marginHorizontal: 5
        },
        headerShown: false
      }}
    >
      <Drawer.Screen
        name="Anasayfa"
        component={DrawerStack}
        options={{
          drawerIcon: ({ color, size }) => (
            <Icon name="home" color={"#333"} size={30} />
          ),
        }}
      />
      <Drawer.Screen
        name="Kategori Sayfası"
        component={DrawerStack}
        options={{
          drawerIcon: ({ color, size }) => (
            <Icon name="map-marker-path" color={"rgb(212, 0, 0)"} size={30} />
          ),
        }}
      />
      <Drawer.Screen
        name="Duyurular"
        component={DrawerStack}
        options={{
          drawerIcon: ({ color, size }) => (
            <Icon name="bullhorn" color={"rgb(255, 187, 0)"} size={30} />
          ),
        }}
      />
      {/* ✅ Kaydedilenler Drawer menüsüne eklendi */}
      <Drawer.Screen
        name="Kaydedilenler"
        component={DrawerStack}
        options={{
          drawerIcon: ({ color, size }) => (
            <Icon name="bookmark-outline" color={"#333"} size={30} />
          ),
        }}
      />
    </Drawer.Navigator>
  );
}
const linking = {
  prefixes: ['https://avrupaninsesi.com'],
  config: {
    screens: {
      Anasayfa: {
        screens: {
          HaberlerDetay: 'haber/:slug',
        },
      },
    },
  },
};

// Ana uygulama bileşeni
export default function App() {
  const navigationRef = useNavigationContainerRef();
  
  useNotification()


  return (
    <NavigationContainer ref={navigationRef} linking={linking}>
      <DrawerScreens />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  deviceListContainer: {
    padding: 10,
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  deviceListTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  deviceItem: {
    backgroundColor: '#f9f9f9',
    padding: 10,
    borderRadius: 5,
    marginBottom: 5,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  deviceText: {
    fontSize: 14,
  },
  errorText: {
    color: 'red',
    marginBottom: 10,
  },
});
