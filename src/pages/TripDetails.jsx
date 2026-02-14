import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTrip } from "../context/TripContext";
import MapView from "../components/MapView";
import { geocodeAddress } from "../services/geocoding";
import { getRouteInfo } from "../services/routing";
import { estimateUber } from "../services/uberEstimate";
import { getNearbyPlaces } from "../services/places";
import {
    ArrowLeft,
    Plus,
    CheckCircle,
    Trash2,
    MapPin,
    ExternalLink,
    Share2,
    Plane,
    ArrowRight,
    X,
    Wallet,
} from "lucide-react";

export default function TripDetails() {
    const { id } = useParams();
    const { trips, toggleTour, updateTrip, removeTour } = useTrip();
    const navigate = useNavigate();

    const trip = trips.find((t) => t.id === id);

    const [tourTitle, setTourTitle] = useState("");
    const [tourAddress, setTourAddress] = useState("");
    const [nearbyPlaces, setNearbyPlaces] = useState([]);
    const [isPanelOpen, setIsPanelOpen] = useState(true);

    const [airportRoute, setAirportRoute] = useState(null);
    const [activeRoute, setActiveRoute] = useState(null);

    useEffect(() => {
        if (trip?.airport && trip?.hotel) {
            getRouteInfo(
                { lat: trip.airport.lat, lon: trip.airport.lon },
                { lat: trip.hotel.lat, lon: trip.hotel.lon },
            ).then(setAirportRoute);
        }
    }, [trip]);

    // 💰 CÁLCULO DO TOTAL ESTIMADO
    const totalUberCost = useMemo(() => {
        let total = 0;

        // 1. Transfer (Ida + Volta)
        if (airportRoute?.distance) {
            const transferPrice = estimateUber(airportRoute.distance);
            total += transferPrice * 2; // Soma Ida e Volta
        }

        // 2. Passeios (Ida + Volta)
        trip?.tours.forEach((tour) => {
            if (tour.distance) {
                const tourPrice = estimateUber(tour.distance);
                total += tourPrice * 2; // Soma Ida e Volta
            }
        });

        return total;
    }, [airportRoute, trip?.tours]);

    if (!trip)
        return (
            <div className="p-8 text-center text-gray-500">Carregando...</div>
        );

    // --- FUNÇÕES ---

    // 🚗 FUNÇÃO UBER HÍBRIDA (App no Celular / Web no PC)
    function openUberCustom(fromObj, toObj) {
        if (!fromObj.lat || !toObj.lat) {
            alert("Coordenadas incompletas.");
            return;
        }

        // Detecta se é dispositivo móvel
        const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

        if (isMobile) {
            // 📱 MOBILE: Usa o protocolo "uber://" para FORÇAR o aplicativo
            // Aqui não usamos JSON, usamos os parâmetros nativos do App
            const params = new URLSearchParams({
                action: "setPickup",

                // ORIGEM
                "pickup[latitude]": fromObj.lat,
                "pickup[longitude]": fromObj.lon,
                "pickup[nickname]": fromObj.address.split(",")[0], // Título (ex: Hotel)
                "pickup[formatted_address]": fromObj.address, // Endereço completo visual

                // DESTINO
                "dropoff[latitude]": toObj.lat,
                "dropoff[longitude]": toObj.lon,
                "dropoff[nickname]": toObj.address.split(",")[0], // Título (ex: Passeio)
                "dropoff[formatted_address]": toObj.address, // Endereço completo visual
            });

            // window.location.href funciona melhor que window.open para Deep Links
            window.location.href = `uber://?${params.toString()}`;
        } else {
            // 💻 COMPUTADOR: Usa a versão Web Avançada (JSON)
            // Mantemos essa porque no navegador Desktop ela é mais precisa
            const pickupData = {
                addressLine1: fromObj.address.split(",")[0],
                addressLine2: fromObj.address,
                source: "SEARCH",
                latitude: Number(fromObj.lat),
                longitude: Number(fromObj.lon),
                provider: "uber_places",
            };

            const dropoffData = {
                addressLine1: toObj.address.split(",")[0],
                addressLine2: toObj.address,
                source: "SEARCH",
                latitude: Number(toObj.lat),
                longitude: Number(toObj.lon),
                provider: "uber_places",
            };

            const pickupEncoded = encodeURIComponent(
                JSON.stringify(pickupData),
            );
            const dropoffEncoded = encodeURIComponent(
                JSON.stringify(dropoffData),
            );
            const uberUrl = `https://m.uber.com/go/product-selection?pickup=${pickupEncoded}&drop[0]=${dropoffEncoded}`;

            window.open(uberUrl, "_blank");
        }
    }

    const showRouteOnMap = (routeType, tourId = null) => {
        if (routeType === "airport") {
            setActiveRoute({
                type: "airport",
                geometry: airportRoute?.geometry,
            });
        } else if (routeType === "tour") {
            const tour = trip.tours.find((t) => t.id === tourId);
            if (tour?.geometry) {
                setActiveRoute({
                    type: "tour",
                    id: tourId,
                    geometry: tour.geometry,
                });
            }
        }
        setIsPanelOpen(false);
    };

    const clearMap = () => {
        setActiveRoute(null);
        setNearbyPlaces([]);
        setIsPanelOpen(true);
    };

    async function addTour(e) {
        e.preventDefault();
        if (!tourTitle.trim() || !tourAddress.trim()) return;

        const coords = await geocodeAddress(tourAddress);
        if (!coords) {
            alert("Endereço não encontrado!");
            return;
        }

        const route = await getRouteInfo(
            { lat: trip.hotel.lat, lon: trip.hotel.lon },
            coords,
        );

        const newTour = {
            id: crypto.randomUUID(),
            title: tourTitle,
            address: tourAddress,
            lat: coords.lat,
            lon: coords.lon,
            distance: route?.distance || null,
            duration: route?.duration || null,
            geometry: route?.geometry || null,
            completed: false,
        };

        updateTrip({ ...trip, tours: [...trip.tours, newTour] });
        setTourTitle("");
        setTourAddress("");
    }

    async function loadPlaces(type, brandName = null) {
        setNearbyPlaces([]);
        const results = await getNearbyPlaces(
            trip.hotel.lat,
            trip.hotel.lon,
            type,
            brandName,
        );
        setNearbyPlaces(results);
        setIsPanelOpen(false);
    }

    function shareOnWhatsApp() {
        let message = `Roteiro: ${trip.title}\n\n`;
        message += `Hotel: ${trip.hotel.address}\n`;
        message += `Aeroporto: ${trip.airport.address}\n`;
        message += `Estimativa Total Uber: R$ ${totalUberCost.toFixed(0)}\n\n`;

        if (trip.tours.length > 0) {
            message += "--- Passeios ---\n";
            trip.tours.forEach((tour, index) => {
                const status = tour.completed ? "(Concluido)" : "(Pendente)";
                message += `${index + 1}. ${tour.title} ${status}\n`;
                message += `End.: ${tour.address}\n\n`;
            });
        }
        window.open(
            `https://wa.me/?text=${encodeURIComponent(message)}`,
            "_blank",
        );
    }

    return (
        <div className="relative w-full h-screen overflow-hidden bg-gray-100 font-sans">
            <MapView
                hotel={trip.hotel}
                airport={trip.airport}
                activeRoute={activeRoute}
                tours={trip.tours}
                nearbyPlaces={nearbyPlaces}
            />

            {(activeRoute || nearbyPlaces.length > 0) && (
                <button
                    onClick={clearMap}
                    className="absolute top-24 right-4 z-20 bg-white text-black p-2 rounded-full shadow-lg hover:bg-gray-100 transition animate-bounce-slow"
                >
                    <X size={20} />
                </button>
            )}

            <div className="absolute top-0 left-0 w-full z-10 p-4 pointer-events-none bg-gradient-to-b from-black/60 to-transparent">
                <div className="flex items-center justify-between text-white pointer-events-auto max-w-md mx-auto">
                    <div className="flex items-center">
                        <button
                            onClick={() => navigate(-1)}
                            className="p-2 bg-white/20 backdrop-blur-md rounded-full hover:bg-white/30 transition"
                        >
                            <ArrowLeft size={20} />
                        </button>
                        <div className="ml-3">
                            <h1 className="text-lg font-bold drop-shadow-md">
                                {trip.title}
                            </h1>
                            <p className="text-xs opacity-90 drop-shadow-md flex items-center gap-1">
                                <MapPin size={10} />{" "}
                                {trip.hotel.address.split(",")[0]}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={shareOnWhatsApp}
                        className="p-2 bg-green-500 rounded-full hover:bg-green-600 transition shadow-lg active:scale-95"
                    >
                        <Share2 size={20} />
                    </button>
                </div>
            </div>

            {!activeRoute && nearbyPlaces.length === 0 && (
                <div className="absolute top-20 left-0 w-full z-10 px-4 pointer-events-none">
                    <div className="pointer-events-auto flex flex-wrap gap-2 justify-start">
                        {[
                            { id: "pharmacy", label: "💊 Farmácia" },
                            { id: "restaurant", label: "🍽 Restaurante" },
                            { id: "supermarket", label: "🛒 Mercado" },
                            {
                                id: "fast_food",
                                label: "🍔 McDonald's",
                                brand: "McDonald's",
                            },
                            { id: "cafe", label: "☕ Café" },
                        ].map((item) => (
                            <button
                                key={item.id}
                                onClick={() => loadPlaces(item.id, item.brand)}
                                className="bg-white shadow-sm border border-gray-200 px-3 py-1.5 rounded-full text-xs font-semibold text-gray-700 active:scale-95 hover:bg-gray-50"
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div
                className={`absolute bottom-0 left-0 w-full z-20 transition-transform duration-300 ease-in-out flex flex-col items-center pointer-events-none ${isPanelOpen ? "h-[75vh]" : "h-[12vh]"}`}
            >
                <div className="w-full max-w-md h-full bg-white rounded-t-3xl shadow-[0_-5px_20px_rgba(0,0,0,0.15)] pointer-events-auto flex flex-col">
                    <div
                        onClick={() => setIsPanelOpen(!isPanelOpen)}
                        className="w-full h-8 flex items-center justify-center cursor-pointer shrink-0 hover:bg-gray-50 rounded-t-3xl transition"
                    >
                        <div className="w-12 h-1.5 bg-gray-300 rounded-full" />
                    </div>

                    <div className="flex-1 overflow-y-auto px-5 pb-5 no-scrollbar">
                        {/* 🛫 LOGÍSTICA & TRANSFER (Restaurado para mostrar as duas vias) */}
                        {isPanelOpen && trip.airport && (
                            <div className="mb-6 border-b border-gray-100 pb-4">
                                <h2 className="text-sm font-bold text-gray-400 uppercase mb-3 flex items-center gap-2">
                                    <Plane size={14} /> Logística & Transfer
                                </h2>
                                <div className="grid gap-3">
                                    {/* 1. Chegada: Aeroporto -> Hotel */}
                                    <div
                                        onClick={() =>
                                            showRouteOnMap("airport")
                                        }
                                        className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm flex justify-between items-center cursor-pointer hover:bg-gray-50 transition"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2 text-sm font-bold text-gray-800">
                                                <span>Aeroporto</span>{" "}
                                                <ArrowRight size={14} />{" "}
                                                <span>Hotel</span>
                                            </div>
                                            {airportRoute ? (
                                                <div className="text-xs text-gray-700 mt-1 flex gap-2">
                                                    <span>
                                                        ⏱{" "}
                                                        {Math.round(
                                                            airportRoute.duration,
                                                        )}{" "}
                                                        min
                                                    </span>
                                                    <span>
                                                        🚗{" "}
                                                        {airportRoute.distance.toFixed(
                                                            1,
                                                        )}{" "}
                                                        km
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-xs">
                                                    Calculando...
                                                </span>
                                            )}
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                openUberCustom(
                                                    {
                                                        lat: trip.airport.lat,
                                                        lon: trip.airport.lon,
                                                        address: "Aeroporto",
                                                    },
                                                    {
                                                        lat: trip.hotel.lat,
                                                        lon: trip.hotel.lon,
                                                        address: "Meu Hotel",
                                                    },
                                                );
                                            }}
                                            className="bg-black text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-gray-800 flex flex-col items-center min-w-[80px]"
                                        >
                                            <span>Uber</span>
                                            {airportRoute && (
                                                <span className="text-[10px] opacity-70 font-normal">
                                                    ~R${" "}
                                                    {estimateUber(
                                                        airportRoute.distance,
                                                    ).toFixed(0)}
                                                </span>
                                            )}
                                        </button>
                                    </div>

                                    {/* 2. Partida: Hotel -> Aeroporto */}
                                    <div
                                        onClick={() =>
                                            showRouteOnMap("airport")
                                        }
                                        className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm flex justify-between items-center cursor-pointer hover:bg-gray-50 transition"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2 text-sm font-bold text-gray-800">
                                                <span>Hotel</span>{" "}
                                                <ArrowRight size={14} />{" "}
                                                <span>Aeroporto</span>
                                            </div>
                                            {airportRoute ? (
                                                <div className="text-xs text-gray-700 mt-1 flex gap-2">
                                                    <span>
                                                        ⏱{" "}
                                                        {Math.round(
                                                            airportRoute.duration,
                                                        )}{" "}
                                                        min
                                                    </span>
                                                    <span>
                                                        🚗{" "}
                                                        {airportRoute.distance.toFixed(
                                                            1,
                                                        )}{" "}
                                                        km
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-xs">
                                                    Calculando...
                                                </span>
                                            )}
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                openUberCustom(
                                                    {
                                                        lat: trip.hotel.lat,
                                                        lon: trip.hotel.lon,
                                                        address: "Meu Hotel",
                                                    },
                                                    {
                                                        lat: trip.airport.lat,
                                                        lon: trip.airport.lon,
                                                        address: "Aeroporto",
                                                    },
                                                );
                                            }}
                                            className="bg-black text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-gray-800 flex flex-col items-center min-w-[80px]"
                                        >
                                            <span>Uber</span>
                                            {airportRoute && (
                                                <span className="text-[10px] opacity-70 font-normal">
                                                    ~R${" "}
                                                    {estimateUber(
                                                        airportRoute.distance,
                                                    ).toFixed(0)}
                                                </span>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {isPanelOpen && (
                            <div className="mb-6">
                                <h2 className="text-lg font-bold text-gray-800 mb-3">
                                    Adicionar Passeio
                                </h2>
                                <form
                                    onSubmit={addTour}
                                    className="bg-gray-50 p-3 rounded-xl border border-gray-100 space-y-2"
                                >
                                    <input
                                        className="w-full bg-transparent p-2 border-b border-gray-200 outline-none text-sm"
                                        placeholder="Nome do local"
                                        value={tourTitle}
                                        onChange={(e) =>
                                            setTourTitle(e.target.value)
                                        }
                                    />
                                    <div className="flex gap-2">
                                        <input
                                            className="w-full bg-transparent p-2 border-b border-gray-200 outline-none text-sm"
                                            placeholder="Endereço..."
                                            value={tourAddress}
                                            onChange={(e) =>
                                                setTourAddress(e.target.value)
                                            }
                                        />
                                        <button
                                            type="submit"
                                            className="bg-black text-white p-2 rounded-lg hover:bg-gray-800"
                                        >
                                            <Plus size={20} />
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}

                        <div className="space-y-4 mb-24">
                            <div className="flex justify-between items-center mb-2">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-semibold text-gray-700">
                                        Seu Roteiro
                                    </h3>
                                    <span className="text-xs bg-gray-100 px-2 py-1 rounded-full text-gray-500">
                                        {trip.tours.length}
                                    </span>
                                </div>
                                {/* Reordenar removido daqui */}
                            </div>

                            {trip.tours.map((tour) => (
                                <div
                                    key={tour.id}
                                    onClick={() =>
                                        showRouteOnMap("tour", tour.id)
                                    }
                                    className={`p-4 rounded-xl border transition-all cursor-pointer hover:border-blue-300 ${activeRoute?.id === tour.id ? "border-blue-500 bg-blue-50" : "bg-white border-gray-200 shadow-sm"}`}
                                >
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex items-center gap-3 overflow-hidden">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    toggleTour(
                                                        trip.id,
                                                        tour.id,
                                                    );
                                                }}
                                                className={`shrink-0 ${tour.completed ? "text-green-500" : "text-gray-300 hover:text-green-500"}`}
                                            >
                                                <CheckCircle
                                                    size={22}
                                                    fill={
                                                        tour.completed
                                                            ? "#dcfce7"
                                                            : "none"
                                                    }
                                                />
                                            </button>
                                            <div>
                                                <h4
                                                    className={`font-bold truncate ${tour.completed ? "line-through text-gray-400" : "text-gray-800"}`}
                                                >
                                                    {tour.title}
                                                </h4>
                                            </div>
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeTour(trip.id, tour.id);
                                            }}
                                            className="text-gray-300 hover:text-red-500"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                    {tour.distance && (
                                        <div className="flex items-center gap-3 mb-3 text-xs text-gray-500 pl-9">
                                            <span>
                                                ⏱ {Math.round(tour.duration)}{" "}
                                                min
                                            </span>
                                            <span>
                                                🚗 {tour.distance.toFixed(1)} km
                                            </span>
                                        </div>
                                    )}

                                    {!tour.completed && tour.distance && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                openUberCustom(
                                                    {
                                                        lat: trip.hotel.lat,
                                                        lon: trip.hotel.lon,
                                                        address:
                                                            trip.hotel.address,
                                                    },
                                                    {
                                                        lat: tour.lat,
                                                        lon: tour.lon,
                                                        address:
                                                            tour.title +
                                                            " " +
                                                            tour.address,
                                                    },
                                                );
                                            }}
                                            className="ml-9 flex items-center justify-center gap-2 bg-black text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-gray-800 shadow-lg w-fit"
                                        >
                                            <span>Ir de Uber</span>
                                            <span className="opacity-70 text-xs font-normal border-l border-white/30 pl-2 ml-1">
                                                ~R${" "}
                                                {estimateUber(
                                                    tour.distance,
                                                ).toFixed(0)}
                                            </span>
                                            <ExternalLink size={14} />
                                        </button>
                                    )}
                                </div>
                            ))}

                            {/* 💰 CARD DE TOTAL ESTIMADO (Soma Transfer + Passeios) */}
                            {totalUberCost > 0 && (
                                <div className="mt-8 bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl p-5 text-white shadow-xl flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-white/10 rounded-full">
                                            <Wallet
                                                size={24}
                                                className="text-green-400"
                                            />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-300 font-medium">
                                                Estimativa Total (Transporte)
                                            </p>
                                            <p className="text-sm opacity-60">
                                                Inclui Transfers + Passeios
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-2xl font-bold text-green-400">
                                            R$ {totalUberCost.toFixed(0)}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
