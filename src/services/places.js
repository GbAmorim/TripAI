export async function getNearbyPlaces(lat, lon, type, brandName = null) {
    const radius = 1500; // 1.5km

    // Correção: Supermercados usam 'shop', outros usam 'amenity'
    let tagKey = "amenity";
    if (type === "supermarket") tagKey = "shop";

    // Filtro base
    let filter = `node["${tagKey}"="${type}"](around:${radius},${lat},${lon});`;

    // Se tiver nome de marca (Ex: McDonald's), filtra pelo nome (case insensitive)
    if (brandName) {
        filter = `node["${tagKey}"="${type}"]["name"~"${brandName}",i](around:${radius},${lat},${lon});`;
    }

    const query = `
        [out:json];
        (
          ${filter}
        );
        out;
    `;

    try {
        const response = await fetch(
            "https://overpass-api.de/api/interpreter",
            {
                method: "POST",
                body: query,
            },
        );

        if (!response.ok) throw new Error("Erro na Overpass API");
        const data = await response.json();

        return data.elements.map((el) => ({
            id: el.id,
            name: el.tags?.name || "Local sem nome",
            lat: el.lat,
            lon: el.lon,
            type,
        }));
    } catch (error) {
        console.error("Erro ao buscar locais:", error);
        return [];
    }
}
