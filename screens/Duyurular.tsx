import React, { useEffect, useState } from 'react';
import { decode } from 'html-entities';
import {
    View,
    Text,
    TextInput,
    Modal,
    TouchableOpacity,
    StyleSheet,
    Dimensions,
    SafeAreaView,
    ScrollView,
    Image,
    Platform,
    ActivityIndicator,
    KeyboardAvoidingView,
    TouchableWithoutFeedback,
    Button,
    Keyboard
} from 'react-native';
import { useRoute, useNavigation, NavigationProp } from '@react-navigation/native';
import RenderHTML from 'react-native-render-html';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const { width, height } = Dimensions.get('window');

type RootStackParamList = {
    DuyuruDetay: { duyuru: Duyuru };
  
};

export interface Duyuru {
    id?: number;
    baslik?: string;
    tarih?: string;
    mevcut?: number | string;
    kapasite?: number | string;

}

export default function Duyurular() {
    const navigation = useNavigation<NavigationProp<RootStackParamList>>();
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [duyurular, setDuyurular] = useState<Duyuru[]>([]);

    const stripHtmlTags = (html) => {
        if (typeof html !== 'string') return '';

        const withoutTags = html.replace(/<[^>]*>?/gm, ''); // HTML tag'lerini temizle
        const decoded = decode(withoutTags); // HTML karakterlerini çöz

        return decoded.split('\n').map((line, index) => (
            <Text key={index} style={{ marginBottom: 15, fontSize: 16, lineHeight: 24, fontFamily: "Montserrat-Regular" }}>
                {line.trim()}
            </Text>
        ));
    };

    const openDuyuru = (index: number) => {
        navigation.navigate("DuyuruDetay", { duyuru: duyurular[index] })

    };

    const onClose = () => setModalVisible(false);

    const [modalVisible, setModalVisible] = useState(false);



    useEffect(() => {
        fetch('https://app.akibmedya.com/mobil_anasayfa/duyurular')
            .then(res => res.json())
            .then(duyurular => {
                setDuyurular(duyurular.veri || []);
                setLoading(false);
            })
            .catch(err => {
                console.error('Duyuru API hatası:', err);
                setError('Veri alınamadı');
                setLoading(false);
            });
    }, []);


    if (loading) return <ActivityIndicator size="large" style={styles.loader} />;
    if (error) return <Text style={styles.error}>{error}</Text>;

    return (
        <View style={styles.container}>





            {/* Üst Başlık */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Icon name="arrow-left" size={24} color="black" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Duyurular</Text>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>


                {Array.isArray(duyurular) ? (
                    duyurular.map((item, index) => {
                        if (!item) return null;
                        const mevcut = Number(item?.mevcut) || 0;
                        const kapasite = Number(item?.kapasite) || 0;
                        const dolulukOrani = kapasite > 0 ? (mevcut / kapasite) * 100 : 0;


                        return (
                            <TouchableOpacity
                                key={item?.id?.toString() || Math.random().toString()}
                                onPress={() => openDuyuru(index)}

                            >
                                <View style={{ alignItems: "flex-start", width: width - 20, marginBottom: 10, }}>

                                    <Text style={{ fontFamily: "Montserrat-Bold", paddingHorizontal: 10, fontSize: 16, paddingBottom: 10, paddingTop: 20 }}>{item?.baslik || 'İsim yok'}</Text>

                                    <Text style={{ fontFamily: "Montserrat-Regular", paddingHorizontal: 10, fontSize: 14, paddingBottom: 20 }}>{item?.tarih || " Adres Bulunamadı"}</Text>





                                    <View style={styles.separator} />

                                </View>






                            </TouchableOpacity>

                        );
                    })
                ) : (
                    <Text>Yükleniyor...</Text>
                )}








            </ScrollView>




        </View>



    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "rgb(243, 242, 242)",
        paddingBottom: 0,

    },
    header: {
        height: Platform.OS === 'android' ? 90 : 100,
        paddingTop: Platform.OS === 'android' ? 30 : 30,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fbfbfb',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 6,
        zIndex: 1,
    },
    backButton: {
        marginRight: 10,
    },
    headerTitle: {
        fontFamily: 'Montserrat-Regular',
        fontSize: 18,
    },
    scrollContent: {
        alignItems: 'center',
        paddingHorizontal: 20,
    },

    title: {
        fontSize: 22,
        fontFamily: 'Montserrat-Bold',
        color: '#333',
        marginBottom: 10,
        textAlign: 'center',
    },
    date: {
        fontSize: 14,
        fontFamily: 'Montserrat-Regular',
        color: 'gray',
        marginBottom: 20,
    },
    separator: {
        width: '100%',
        borderBottomWidth: 2,
        borderBottomColor: "rgba(0, 0, 0, 0.06)",
        marginBottom: 0,
    },
    error: {
        color: 'red',
        fontSize: 16,
        textAlign: 'center',
        marginTop: 20,
    },
    loader: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },


    modalContainer: {
        flex: 1,
        justifyContent: "center",
        backgroundColor: "rgba(0,0,0,0.5)",
    },
    modalContent: {
        backgroundColor: "#fff",
        width: width * 0.9,
        marginHorizontal: 20,
        borderRadius: 20,
        padding: 20,
        maxHeight: "80%",
    },


});
