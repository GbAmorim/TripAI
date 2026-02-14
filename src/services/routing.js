import axios from "axios";

export async function getRouteInfo(origin, destination) {
    try {
        const response = await fetch(
            `https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=full&geometries=geojson`,
        );

        const data = await response.json();

        if (!data.routes || data.routes.length === 0) return null;

        const route = data.routes[0];

        return {
            distance: route.distance / 1000, // km
            duration: route.duration / 60, // minutos
            geometry: route.geometry.coordinates.map((coord) => [
                coord[1], // lat
                coord[0], // lon
            ]),
        };
    } catch (error) {
        console.error("Erro ao buscar rota:", error);
        return null;
    }
}
