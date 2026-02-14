import { useTrip } from "../context/TripContext";
import { Link, useNavigate } from "react-router-dom";
import { Plus, MapPin, Trash2, ArrowRight, Calendar } from "lucide-react";
import { MapContainer, TileLayer } from "react-leaflet"; // Vamos usar o mapa de fundo estático
import "leaflet/dist/leaflet.css";

export default function Home() {
    const { trips, deleteTrip } = useTrip();
    const navigate = useNavigate();

    return (
        <div className="relative w-full h-screen overflow-hidden bg-gray-100 font-sans">
            {/* 🗺 MAPA DE FUNDO (Estático e Decorativo) */}
            <div className="absolute inset-0 z-0 opacity-60 grayscale-[50%]">
                <MapContainer
                    center={[-23.55052, -46.633309]} // Centro genérico (SP) ou onde preferir
                    zoom={12}
                    zoomControl={false}
                    attributionControl={false}
                    className="w-full h-full pointer-events-none" // Mapa não interativo
                >
                    <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png" />
                </MapContainer>
            </div>

            {/* HEADER FLUTUANTE */}
            <div className="absolute top-0 left-0 w-full z-10 p-6 bg-gradient-to-b from-black/80 to-transparent pt-12 pb-20">
                <h1 className="text-3xl font-bold text-white mb-1">
                    Minhas Viagens
                </h1>
                <p className="text-white/80 text-sm">
                    Seus próximos destinos planejados
                </p>
            </div>

            {/* LISTA DE VIAGENS (Sobreposta ao Mapa) */}
            <div className="absolute bottom-0 left-0 w-full h-[75vh] z-20 overflow-y-auto pb-24 px-4 bg-gradient-to-t from-gray-100 via-gray-100/90 to-transparent pt-10 no-scrollbar">
                {trips.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-500 mt-10">
                        <div className="w-16 h-16 bg-white/50 rounded-full flex items-center justify-center mb-4 backdrop-blur-sm">
                            <MapPin size={24} className="opacity-50" />
                        </div>
                        <p className="font-medium">Nenhum roteiro criado.</p>
                        <p className="text-sm opacity-70">
                            Toque no + para começar sua aventura.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {trips.map((trip) => (
                            <div
                                key={trip.id}
                                onClick={() => navigate(`/viagem/${trip.id}`)}
                                className="relative bg-white rounded-3xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-white/50 active:scale-[0.98] transition-all cursor-pointer group hover:shadow-lg"
                            >
                                {/* Badge de Paradas */}
                                <div className="absolute top-4 right-4 bg-black text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1">
                                    <MapPin size={10} /> {trip.tours.length}
                                </div>

                                <h2 className="text-xl font-bold text-gray-800 mb-1 pr-12">
                                    {trip.title}
                                </h2>

                                <div className="flex flex-col gap-2 mt-3">
                                    <div className="flex items-start gap-2 text-sm text-gray-500">
                                        <div className="mt-0.5 min-w-[16px]">
                                            <MapPin
                                                size={14}
                                                className="text-green-600"
                                            />
                                        </div>
                                        <span className="leading-tight">
                                            {trip.hotel.address.split(",")[0]}
                                        </span>
                                    </div>
                                    {trip.airport && (
                                        <div className="flex items-start gap-2 text-sm text-gray-500">
                                            <div className="mt-0.5 min-w-[16px]">
                                                <MapPin
                                                    size={14}
                                                    className="text-blue-600"
                                                />
                                            </div>
                                            <span className="leading-tight">
                                                {
                                                    trip.airport.address.split(
                                                        ",",
                                                    )[0]
                                                }
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* Rodapé do Card */}
                                <div className="mt-5 pt-4 border-t border-gray-100 flex justify-between items-center">
                                    <span className="text-xs font-semibold text-blue-600 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                                        Ver detalhes <ArrowRight size={12} />
                                    </span>

                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            deleteTrip(trip.id);
                                        }}
                                        className="text-gray-300 hover:text-red-500 p-2 -mr-2 transition-colors"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* BOTÃO FLUTUANTE (FAB) */}
            <Link
                to="/criar"
                className="fixed bottom-6 right-6 bg-black text-white w-16 h-16 rounded-full shadow-2xl hover:bg-gray-800 transition active:scale-90 flex items-center justify-center z-50 hover:rotate-90 duration-300"
            >
                <Plus size={32} />
            </Link>
        </div>
    );
}
