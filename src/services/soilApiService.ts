import { SoilData, SoilDetails } from '../../types';

const ISRIC_BASE = 'https://rest.isric.org';
const METEO_BASE = 'https://api.open-meteo.com';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function fetchWithRetry(url: string, retries = 3): Promise<any> {
    for (let i = 0; i < retries; i++) {
        try {
            const response = await fetch(url, {
                headers: {
                    'Accept': 'application/json'
                }
            });
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            return await response.json();
        } catch (err) {
            if (i === retries - 1) throw err;
            await delay(1000 * (i + 1));
        }
    }
}

const calculateSoilTexture = (sand: number, silt: number, clay: number): string => {
    if (clay >= 40) return 'Clay';
    if (sand >= 50) {
        if (clay >= 20) return 'Sandy Clay';
        return 'Sandy';
    }
    if (silt >= 50) return 'Silty';
    if (clay >= 27 && clay < 40 && sand < 20) return 'Silty Clay Loam';
    if (clay >= 27 && clay < 40 && sand >= 20 && sand <= 45) return 'Clay Loam';
    if (clay >= 27 && clay < 40 && sand > 45) return 'Sandy Clay Loam';
    return 'Loamy';
};

export const soilApiService = {
    async getSoilProperties(lat: number, lng: number): Promise<Partial<SoilData>> {
        const url = `${ISRIC_BASE}/soilgrids/v2.0/properties/query?lat=${lat}&lon=${lng}&property=phh2o&property=nitrogen&property=soc&property=cec&property=clay&property=sand&property=silt&depth=0-5cm&value=mean`;
        const data = await fetchWithRetry(url);

        const getVal = (prop: string) => {
            const layer = data.properties?.layers?.find((l: any) => l.name === prop);
            if (layer && layer.depths && layer.depths.length > 0) {
                return layer.depths[0].values['mean'] || 0;
            }
            return 0;
        };

        const ph = (getVal('phh2o') || 0) / 10;
        const clay = (getVal('clay') || 0) / 10;
        const sand = (getVal('sand') || 0) / 10;
        const silt = (getVal('silt') || 0) / 10;
        const organicCarbon = (getVal('soc') || 0) / 10;
        const nitrogen = getVal('nitrogen') || 0;
        const cec = (getVal('cec') || 0) / 10;

        return {
            pH: parseFloat(ph.toFixed(1)),
            nitrogen: nitrogen,
            organicCarbon: parseFloat(organicCarbon.toFixed(1)),
            cec: parseFloat(cec.toFixed(1)),
            clay: Math.round(clay),
            sand: Math.round(sand),
            silt: Math.round(silt),
            texture: calculateSoilTexture(sand, silt, clay)
        };
    },

    async getSoilClassification(lat: number, lng: number): Promise<string> {
        const url = `${ISRIC_BASE}/soilgrids/v2.0/properties/query?lat=${lat}&lon=${lng}&property=ocd&depth=0-5cm&value=mean`; // Fallback to a valid property to avoid 404
        try {
            await fetchWithRetry(url);
            return 'Unknown'; // Taxonomy endpoint is broken/deprecated, returning Unknown
        } catch (e) {
            return 'Unknown';
        }
    },

    async getElevationData(lat: number, lng: number): Promise<{ elevation: number; slope: number }> {
        // Fetch a small grid to estimate slope
        const offset = 0.0003; // ~33m
        const latitudes = [lat, lat + offset, lat - offset, lat, lat];
        const longitudes = [lng, lng, lng, lng + offset, lng - offset];

        const url = `${METEO_BASE}/v1/elevation?latitude=${latitudes.join(',')}&longitude=${longitudes.join(',')}`;
        const data = await fetchWithRetry(url);

        const elevations = data.elevation;
        const center = elevations[0];
        const north = elevations[1];
        const south = elevations[2];
        const east = elevations[3];
        const west = elevations[4];

        // Slope calculation (percentage)
        const dist = 66.6; // approx distance in meters for 2 * 0.0003 offset
        const slopeNS = Math.abs(north - south) / dist;
        const slopeEW = Math.abs(east - west) / dist;
        const totalSlope = Math.sqrt(Math.pow(slopeNS, 2) + Math.pow(slopeEW, 2)) * 100;

        return {
            elevation: center,
            slope: parseFloat(totalSlope.toFixed(2))
        };
    },

    async fetchFullSoilIntelligence(userId: string, lat: number, lng: number): Promise<SoilData> {
        const [props, classification, terrain] = await Promise.all([
            this.getSoilProperties(lat, lng),
            this.getSoilClassification(lat, lng),
            this.getElevationData(lat, lng)
        ]);

        return {
            userId,
            lat,
            lng,
            pH: props.pH || 0,
            nitrogen: props.nitrogen || 0,
            organicCarbon: props.organicCarbon || 0,
            cec: props.cec || 0,
            clay: props.clay || 0,
            sand: props.sand || 0,
            silt: props.silt || 0,
            texture: props.texture || 'Unknown',
            soilTypeWRB: classification,
            elevation: terrain.elevation,
            slopeEstimate: terrain.slope,
            createdAt: new Date().toISOString()
        };
    }
};
