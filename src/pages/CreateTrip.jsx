import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTrip } from "../context/TripContext";
import { geocodeAddress } from "../services/geocoding";
import { MapPin, Plane, ArrowLeft } from "lucide-react";

export default function CreateTrip() {
    const [title, setTitle] = useState("");
    const [hotelQuery, setHotelQuery] = useState("");
    const [airportQuery, setAirportQuery] = useState("");
    const [loading, setLoading] = useState(false);

    const { createTrip } = useTrip();
    const navigate = useNavigate();

    async function handleSubmit(e) {
        e.preventDefault();
        if (!title || !hotelQuery || !airportQuery) return;

        setLoading(true);

        const hotelCoords = await geocodeAddress(hotelQuery);
        const airportCoords = await geocodeAddress(airportQuery);

        if (!hotelCoords || !airportCoords) {
            alert("Endereço não encontrado.");
            setLoading(false);
            return;
        }

        const newTrip = {
            id: crypto.randomUUID(),
            title,
            hotel: {
                address: hotelQuery,
                lat: hotelCoords.lat,
                lon: hotelCoords.lon,
            },
            airport: {
                address: airportQuery,
                lat: airportCoords.lat,
                lon: airportCoords.lon,
            },
            tours: [],
        };

        createTrip(newTrip);
        setLoading(false);
        navigate("/");
    }

    return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 font-sans relative">
            <button
                onClick={() => navigate("/")}
                className="absolute top-4 left-4 p-2 bg-white rounded-full shadow-sm text-gray-600 hover:text-black"
            >
                <ArrowLeft size={20} />
            </button>
            <div className="bg-white w-full max-w-md p-8 rounded-3xl shadow-xl">
                <h1 className="text-2xl font-bold text-center mb-6 text-gray-800">
                    Nova Viagem
                </h1>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">
                            Nome
                        </label>
                        <input
                            className="w-full bg-gray-50 border border-gray-200 p-3 rounded-xl outline-none"
                            placeholder="Ex: Férias em Paris"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1 flex items-center gap-1">
                            <MapPin size={14} /> Hotel
                        </label>
                        <input
                            className="w-full bg-gray-50 border border-gray-200 p-3 rounded-xl outline-none"
                            placeholder="Endereço..."
                            value={hotelQuery}
                            onChange={(e) => setHotelQuery(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1 flex items-center gap-1">
                            <Plane size={14} /> Aeroporto
                        </label>
                        <input
                            className="w-full bg-gray-50 border border-gray-200 p-3 rounded-xl outline-none"
                            placeholder="Endereço..."
                            value={airportQuery}
                            onChange={(e) => setAirportQuery(e.target.value)}
                        />
                    </div>
                    <button
                        disabled={loading}
                        className="w-full bg-black text-white p-4 rounded-xl font-bold text-lg hover:bg-gray-800 transition"
                    >
                        {loading ? "Criando..." : "Criar Viagem"}
                    </button>
                </form>
            </div>
        </div>
    );
}
