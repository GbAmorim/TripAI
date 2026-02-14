import { createContext, useContext, useEffect, useState } from "react";

const TripContext = createContext();

export function TripProvider({ children }) {
    // 1. Inicializa lendo do localStorage
    const [trips, setTrips] = useState(() => {
        try {
            const stored = localStorage.getItem("trips");
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error("Erro ao ler do localStorage:", error);
            return [];
        }
    });

    // 2. Salva automaticamente quando muda
    useEffect(() => {
        try {
            localStorage.setItem("trips", JSON.stringify(trips));
        } catch (error) {
            console.error("Erro ao salvar no localStorage:", error);
        }
    }, [trips]);

    function createTrip(newTrip) {
        setTrips((prev) => [...prev, newTrip]);
    }

    function deleteTrip(tripId) {
        setTrips((prev) => prev.filter((trip) => trip.id !== tripId));
    }

    function updateTrip(updatedTrip) {
        setTrips((prev) =>
            prev.map((trip) =>
                trip.id === updatedTrip.id ? updatedTrip : trip,
            ),
        );
    }

    function removeTour(tripId, tourId) {
        setTrips((prevTrips) =>
            prevTrips.map((trip) =>
                trip.id === tripId
                    ? {
                          ...trip,
                          tours: trip.tours.filter(
                              (tour) => tour.id !== tourId,
                          ),
                      }
                    : trip,
            ),
        );
    }

    function toggleTour(tripId, tourId) {
        setTrips((prev) =>
            prev.map((trip) => {
                if (trip.id !== tripId) return trip;
                return {
                    ...trip,
                    tours: trip.tours.map((tour) =>
                        tour.id === tourId
                            ? { ...tour, completed: !tour.completed }
                            : tour,
                    ),
                };
            }),
        );
    }

    return (
        <TripContext.Provider
            value={{
                trips,
                createTrip,
                updateTrip,
                deleteTrip,
                toggleTour,
                removeTour,
            }}
        >
            {children}
        </TripContext.Provider>
    );
}

export function useTrip() {
    return useContext(TripContext);
}
