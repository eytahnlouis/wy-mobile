import {useState} from "react";
import {StyleSheet, Text, TouchableOpacity, View} from "react-native";
import {busLineService} from "../api/busLineService";
import useTracking from "../hooks/useTracking";

export default function DestinationDriverController() {


    const [busLine, setBusLine] = useState("");

    const destinations = busLineService.getAll().then(lines => {
        return lines.map(line => ({id: line.id, name: line.name}));
    }).catch(err => {
        console.error("Error fetching bus lines:", err);
        return [];
    });

    const {sendLocation, isConnected} = useTracking({
        busLineId: busLine,
        onBusUpdate: (msg) => console.log("bus update:", msg),
    });

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
        },
    });

    return (
        <View style={styles.container}>
            <TouchableOpacity onPress={() => setBusLine(prev => prev + 1)}>
                <Text>Destination</Text>
            </TouchableOpacity>


        </View>
    );

}
