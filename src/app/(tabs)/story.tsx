import { StyleSheet, Text, View } from 'react-native';

export default function HistoriaScreen() {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>Historia</Text>
            <Text style={styles.description}>
                Próximamente, nuevas aventuras.
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#101820',
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        color: '#FFFFFF',
        fontSize: 28,
        fontWeight: 'bold',
    },
    description: {
        color: '#94A3B8',
        fontSize: 16,
        marginTop: 8,
    },
});