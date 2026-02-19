
export interface ReadableAddress {
    city: string;
    district: string;
    state: string;
    country: string;
    fullAddress: string;
}

// Rate Limiting & Caching State
const locationCache: Record<string, ReadableAddress> = {};
let lastRequestTime = 0;

export const locationService = {
    async getReadableLocation(lat: number, lng: number): Promise<ReadableAddress> {
        const cacheKey = `${lat.toFixed(5)},${lng.toFixed(5)}`;

        // 1. Check Cache
        if (locationCache[cacheKey]) {
            console.log("📍 Returning cached address");
            return locationCache[cacheKey];
        }

        // 2. Throttle Requests (1 per second)
        const now = Date.now();
        const timeSinceLast = now - lastRequestTime;
        if (timeSinceLast < 1000) {
            console.warn("⏳ Throttling Location Request...");
            // Return a temporary placeholder or wait. For UI responsiveness, we can return a basic coordinate string 
            // OR we could wait. But for smooth UI, let's just use coordinates if we are spamming.
            // Better strategy: Wait for the difference.
            await new Promise(resolve => setTimeout(resolve, 1000 - timeSinceLast));
        }

        lastRequestTime = Date.now();

        try {
            // Using specific format requested by user
            const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1&zoom=18&email=app@neobits.com`;

            const response = await fetch(url, {
                headers: {
                    'Accept': 'application/json'
                    // User-Agent removed as requested to avoid browser blocking
                }
            });

            if (!response.ok) {
                // Return fallback immediately on error to prevent UI hang
                throw new Error(`Nominatim error (${response.status})`);
            }

            const data = await response.json();
            console.log("Reverse geocode response:", data);

            // Safety check for empty response
            if (!data) {
                throw new Error('No data received from geocoding service');
            }

            // Fallback strategy: Use structured address if available, otherwise display_name
            const addr = data.address || {};

            const city = addr.city || addr.town || addr.village || addr.suburb || addr.municipality || 'Unknown';
            const district = addr.state_district || addr.county || addr.district || '';
            const state = addr.state || '';
            const country = addr.country || '';

            // If we have a display_name but no structured city, we use parts of display_name or just the full name
            const fullAddress = data.display_name || [city, district, state, country].filter(p => !!p).join(', ') || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

            const result = {
                city,
                district,
                state,
                country,
                fullAddress
            };

            // 3. Update Cache
            locationCache[cacheKey] = result;
            return result;

        } catch (error) {
            console.error("Reverse geocoding error:", error);
            // On error, return coordinates but don't cache it so we can retry later
            return {
                city: 'Unknown',
                district: '',
                state: '',
                country: '',
                fullAddress: `${lat.toFixed(4)}, ${lng.toFixed(4)}`
            };
        }
    }
};
