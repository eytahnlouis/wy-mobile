import type {MapStyleElement} from "react-native-maps";

/**
 * Style nuit de Google Maps (Android). Sur iOS, Apple Plans ignore ce style
 * et suit de lui-même le mode sombre du système.
 */
export const nightMapStyle: MapStyleElement[] = [
    {elementType: "geometry", stylers: [{color: "#1D231B"}]},
    {elementType: "labels.text.fill", stylers: [{color: "#A9B0A4"}]},
    {elementType: "labels.text.stroke", stylers: [{color: "#12180F"}]},
    {featureType: "poi.park", elementType: "geometry", stylers: [{color: "#22301C"}]},
    {featureType: "road", elementType: "geometry", stylers: [{color: "#343B31"}]},
    {featureType: "road.highway", elementType: "geometry", stylers: [{color: "#4A5344"}]},
    {featureType: "transit", elementType: "geometry", stylers: [{color: "#2A3127"}]},
    {featureType: "water", elementType: "geometry", stylers: [{color: "#0F1E26"}]},
];

export const dayMapStyle: MapStyleElement[] = [];
