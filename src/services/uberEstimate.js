export function estimateUber(distanceKm) {
    const baseFare = 5;
    const pricePerKm = 2.2;

    return baseFare + distanceKm * pricePerKm;
}
