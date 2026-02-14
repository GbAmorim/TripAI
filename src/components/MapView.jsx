import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    Polyline,
    useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";

const createIcon = (color) =>
    new L.Icon({
        iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
        shadowUrl:
            "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
    });

const airportIcon = new L.Icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/723/723955.png",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
});

const icons = {
    hotel: createIcon("green"),
    tour: createIcon("blue"),
    completed: createIcon("grey"),
    pharmacy: createIcon("red"),
    restaurant: createIcon("orange"),
    supermarket: createIcon("violet"),
    fast_food: createIcon("gold"),
    cafe: createIcon("yellow"),
};

function AutoFitBounds({ hotel, airport, activeRoute, nearbyPlaces }) {
    const map = useMap();
    useEffect(() => {
        if (!hotel?.lat) return;
        const points = [[hotel.lat, hotel.lon]];

        // Se tiver rota ativa, foca nela (Hotel + Destino)
        if (activeRoute) {
            if (activeRoute.type === "airport" && airport) {
                points.push([airport.lat, airport.lon]);
            } else if (activeRoute.geometry) {
                // A geometria já contém os pontos da rota
                map.fitBounds(activeRoute.geometry, { padding: [50, 50] });
                return;
            }
        } else {
            // Visão Geral (Hotel + Aeroporto)
            if (airport) points.push([airport.lat, airport.lon]);
        }

        nearbyPlaces?.forEach((p) => p.lat && points.push([p.lat, p.lon]));

        if (points.length > 0) map.fitBounds(points, { padding: [50, 50] });
    }, [hotel, airport, activeRoute, nearbyPlaces, map]);
    return null;
}

export default function MapView({
    hotel,
    airport,
    activeRoute,
    tours = [],
    nearbyPlaces = [],
}) {
    if (!hotel?.lat) return null;

    return (
        <div className="absolute inset-0 w-full h-full z-0">
            <MapContainer
                center={[hotel.lat, hotel.lon]}
                zoom={13}
                zoomControl={false}
                className="w-full h-full"
            >
                <TileLayer
                    attribution="&copy; OpenStreetMap"
                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                />

                <AutoFitBounds
                    hotel={hotel}
                    airport={airport}
                    activeRoute={activeRoute}
                    nearbyPlaces={nearbyPlaces}
                />

                {/* 🏠 Hotel (Sempre visível) */}
                <Marker position={[hotel.lat, hotel.lon]} icon={icons.hotel}>
                    <Popup>
                        🏠 <strong>Seu Hotel</strong>
                    </Popup>
                </Marker>

                {/* ✈️ Aeroporto (Sempre visível) */}
                {airport && (
                    <Marker
                        position={[airport.lat, airport.lon]}
                        icon={airportIcon}
                    >
                        <Popup>
                            ✈️ <strong>{airport.address}</strong>
                        </Popup>
                    </Marker>
                )}

                {/* 〰️ ROTA ATIVA (Única visível) */}
                {activeRoute?.geometry && (
                    <Polyline
                        positions={activeRoute.geometry}
                        pathOptions={{
                            color:
                                activeRoute.type === "airport"
                                    ? "black"
                                    : "#2563eb",
                            weight: 5,
                            dashArray:
                                activeRoute.type === "airport"
                                    ? "10, 10"
                                    : null,
                            opacity: 0.8,
                        }}
                    />
                )}

                {/* Locais Próximos (Filtros) */}
                {nearbyPlaces.map((place) => (
                    <Marker
                        key={`place-${place.id}`}
                        position={[place.lat, place.lon]}
                        icon={icons[place.type] || icons.tour}
                    >
                        <Popup>{place.name}</Popup>
                    </Marker>
                ))}

                {/* Marcadores dos Passeios (Apenas marcadores, sem rota) */}
                {tours.map(
                    (tour) =>
                        tour.lat && (
                            <Marker
                                key={`tour-${tour.id}`}
                                position={[tour.lat, tour.lon]}
                                icon={
                                    tour.completed
                                        ? icons.completed
                                        : icons.tour
                                }
                            >
                                <Popup>
                                    <strong>{tour.title}</strong>
                                </Popup>
                            </Marker>
                        ),
                )}
            </MapContainer>
        </div>
    );
}
