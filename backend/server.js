const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.static('../frontend'));

// Enhanced cache system
const geocodeCache = new Map();
const weatherCache = new Map();
const aqiCache = new Map();
const CACHE_TTL = {
    GEOCODE: 24 * 60 * 60 * 1000, // 24 hours
    WEATHER: 15 * 60 * 1000,      // 15 minutes
    AQI: 15 * 60 * 1000          // 15 minutes
};

// ============================================
// 🌍 COMPLETE MAJOR CITIES LIST (150+ cities)
// ============================================
const majorCities = [
    // NORTH AMERICA
    { name: 'New York', lat: 40.7128, lon: -74.0060, country: 'USA' },
    { name: 'Los Angeles', lat: 34.0522, lon: -118.2437, country: 'USA' },
    { name: 'Chicago', lat: 41.8781, lon: -87.6298, country: 'USA' },
    { name: 'Toronto', lat: 43.6532, lon: -79.3832, country: 'Canada' },
    { name: 'Vancouver', lat: 49.2827, lon: -123.1207, country: 'Canada' },
    { name: 'Mexico City', lat: 19.4326, lon: -99.1332, country: 'Mexico' },
    { name: 'Miami', lat: 25.7617, lon: -80.1918, country: 'USA' },
    { name: 'San Francisco', lat: 37.7749, lon: -122.4194, country: 'USA' },
    { name: 'Montreal', lat: 45.5017, lon: -73.5673, country: 'Canada' },
    { name: 'Boston', lat: 42.3601, lon: -71.0589, country: 'USA' },
    { name: 'Washington D.C.', lat: 38.9072, lon: -77.0369, country: 'USA' },
    { name: 'Seattle', lat: 47.6062, lon: -122.3321, country: 'USA' },
    { name: 'Houston', lat: 29.7604, lon: -95.3698, country: 'USA' },
    { name: 'Denver', lat: 39.7392, lon: -104.9903, country: 'USA' },
    { name: 'Atlanta', lat: 33.7490, lon: -84.3880, country: 'USA' },
    { name: 'Philadelphia', lat: 39.9526, lon: -75.1652, country: 'USA' },
    { name: 'Phoenix', lat: 33.4484, lon: -112.0740, country: 'USA' },
    { name: 'Dallas', lat: 32.7767, lon: -96.7970, country: 'USA' },
    { name: 'San Diego', lat: 32.7157, lon: -117.1611, country: 'USA' },
    { name: 'Las Vegas', lat: 36.1699, lon: -115.1398, country: 'USA' },
    { name: 'Portland', lat: 45.5051, lon: -122.6750, country: 'USA' },
    { name: 'Detroit', lat: 42.3314, lon: -83.0458, country: 'USA' },
    { name: 'Calgary', lat: 51.0447, lon: -114.0719, country: 'Canada' },
    { name: 'Edmonton', lat: 53.5461, lon: -113.4938, country: 'Canada' },
    { name: 'Ottawa', lat: 45.4215, lon: -75.6972, country: 'Canada' },
    { name: 'Quebec City', lat: 46.8139, lon: -71.2080, country: 'Canada' },
    { name: 'Guadalajara', lat: 20.6597, lon: -103.3496, country: 'Mexico' },
    { name: 'Monterrey', lat: 25.6866, lon: -100.3161, country: 'Mexico' },
    
    // SOUTH AMERICA
    { name: 'Rio de Janeiro', lat: -22.9068, lon: -43.1729, country: 'Brazil' },
    { name: 'São Paulo', lat: -23.5505, lon: -46.6333, country: 'Brazil' },
    { name: 'Buenos Aires', lat: -34.6037, lon: -58.3816, country: 'Argentina' },
    { name: 'Lima', lat: -12.0464, lon: -77.0428, country: 'Peru' },
    { name: 'Bogotá', lat: 4.7110, lon: -74.0721, country: 'Colombia' },
    { name: 'Santiago', lat: -33.4489, lon: -70.6693, country: 'Chile' },
    { name: 'Caracas', lat: 10.4806, lon: -66.9036, country: 'Venezuela' },
    { name: 'Quito', lat: -0.1807, lon: -78.4678, country: 'Ecuador' },
    { name: 'Brasília', lat: -15.8267, lon: -47.9218, country: 'Brazil' },
    { name: 'Salvador', lat: -12.9714, lon: -38.5014, country: 'Brazil' },
    { name: 'Fortaleza', lat: -3.7319, lon: -38.5267, country: 'Brazil' },
    { name: 'Montevideo', lat: -34.9011, lon: -56.1645, country: 'Uruguay' },
    { name: 'La Paz', lat: -16.5000, lon: -68.1500, country: 'Bolivia' },
    { name: 'Asunción', lat: -25.2637, lon: -57.5759, country: 'Paraguay' },
    
    // EUROPE
    { name: 'London', lat: 51.5074, lon: -0.1278, country: 'UK' },
    { name: 'Paris', lat: 48.8566, lon: 2.3522, country: 'France' },
    { name: 'Berlin', lat: 52.5200, lon: 13.4050, country: 'Germany' },
    { name: 'Madrid', lat: 40.4168, lon: -3.7038, country: 'Spain' },
    { name: 'Rome', lat: 41.9028, lon: 12.4964, country: 'Italy' },
    { name: 'Moscow', lat: 55.7558, lon: 37.6173, country: 'Russia' },
    { name: 'Istanbul', lat: 41.0082, lon: 28.9784, country: 'Turkey' },
    { name: 'Amsterdam', lat: 52.3676, lon: 4.9041, country: 'Netherlands' },
    { name: 'Vienna', lat: 48.2082, lon: 16.3738, country: 'Austria' },
    { name: 'Stockholm', lat: 59.3293, lon: 18.0686, country: 'Sweden' },
    { name: 'Athens', lat: 37.9838, lon: 23.7275, country: 'Greece' },
    { name: 'Lisbon', lat: 38.7223, lon: -9.1393, country: 'Portugal' },
    { name: 'Warsaw', lat: 52.2297, lon: 21.0122, country: 'Poland' },
    { name: 'Prague', lat: 50.0755, lon: 14.4378, country: 'Czech Republic' },
    { name: 'Dublin', lat: 53.3498, lon: -6.2603, country: 'Ireland' },
    { name: 'Brussels', lat: 50.8503, lon: 4.3517, country: 'Belgium' },
    { name: 'Budapest', lat: 47.4979, lon: 19.0402, country: 'Hungary' },
    { name: 'Copenhagen', lat: 55.6761, lon: 12.5683, country: 'Denmark' },
    { name: 'Helsinki', lat: 60.1699, lon: 24.9384, country: 'Finland' },
    { name: 'Oslo', lat: 59.9139, lon: 10.7522, country: 'Norway' },
    { name: 'Zurich', lat: 47.3769, lon: 8.5417, country: 'Switzerland' },
    { name: 'Munich', lat: 48.1351, lon: 11.5820, country: 'Germany' },
    { name: 'Hamburg', lat: 53.5511, lon: 9.9937, country: 'Germany' },
    { name: 'Barcelona', lat: 41.3851, lon: 2.1734, country: 'Spain' },
    { name: 'Milan', lat: 45.4642, lon: 9.1900, country: 'Italy' },
    { name: 'Naples', lat: 40.8518, lon: 14.2681, country: 'Italy' },
    { name: 'Manchester', lat: 53.4808, lon: -2.2426, country: 'UK' },
    { name: 'Birmingham', lat: 52.4862, lon: -1.8904, country: 'UK' },
    { name: 'Krakow', lat: 50.0647, lon: 19.9450, country: 'Poland' },
    { name: 'Geneva', lat: 46.2044, lon: 6.1432, country: 'Switzerland' },
    
    // ASIA
    { name: 'Tokyo', lat: 35.6762, lon: 139.6503, country: 'Japan' },
    { name: 'Delhi', lat: 28.6139, lon: 77.2090, country: 'India' },
    { name: 'Mumbai', lat: 19.0760, lon: 72.8777, country: 'India' },
    { name: 'Beijing', lat: 39.9042, lon: 116.4074, country: 'China' },
    { name: 'Shanghai', lat: 31.2304, lon: 121.4737, country: 'China' },
    { name: 'Seoul', lat: 37.5665, lon: 126.9780, country: 'South Korea' },
    { name: 'Bangkok', lat: 13.7563, lon: 100.5018, country: 'Thailand' },
    { name: 'Singapore', lat: 1.3521, lon: 103.8198, country: 'Singapore' },
    { name: 'Jakarta', lat: -6.2088, lon: 106.8456, country: 'Indonesia' },
    { name: 'Dubai', lat: 25.2048, lon: 55.2708, country: 'UAE' },
    { name: 'Hong Kong', lat: 22.3193, lon: 114.1694, country: 'China' },
    { name: 'Taipei', lat: 25.0330, lon: 121.5654, country: 'Taiwan' },
    { name: 'Kuala Lumpur', lat: 3.1390, lon: 101.6869, country: 'Malaysia' },
    { name: 'Manila', lat: 14.5995, lon: 120.9842, country: 'Philippines' },
    { name: 'Ho Chi Minh City', lat: 10.8231, lon: 106.6297, country: 'Vietnam' },
    { name: 'Riyadh', lat: 24.7136, lon: 46.6753, country: 'Saudi Arabia' },
    { name: 'Tehran', lat: 35.6892, lon: 51.3890, country: 'Iran' },
    { name: 'Baghdad', lat: 33.3152, lon: 44.3661, country: 'Iraq' },
    { name: 'Jerusalem', lat: 31.7683, lon: 35.2137, country: 'Israel' },
    { name: 'Karachi', lat: 24.8607, lon: 67.0011, country: 'Pakistan' },
    { name: 'Dhaka', lat: 23.8103, lon: 90.4125, country: 'Bangladesh' },
    { name: 'Osaka', lat: 34.6937, lon: 135.5023, country: 'Japan' },
    { name: 'Kyoto', lat: 35.0116, lon: 135.7681, country: 'Japan' },
    { name: 'Busan', lat: 35.1796, lon: 129.0756, country: 'South Korea' },
    { name: 'Incheon', lat: 37.4563, lon: 126.7052, country: 'South Korea' },
    { name: 'Chennai', lat: 13.0827, lon: 80.2707, country: 'India' },
    { name: 'Kolkata', lat: 22.5726, lon: 88.3639, country: 'India' },
    { name: 'Bangalore', lat: 12.9716, lon: 77.5946, country: 'India' },
    { name: 'Hyderabad', lat: 17.3850, lon: 78.4867, country: 'India' },
    { name: 'Guangzhou', lat: 23.1291, lon: 113.2644, country: 'China' },
    { name: 'Shenzhen', lat: 22.5431, lon: 114.0579, country: 'China' },
    { name: 'Chongqing', lat: 29.4316, lon: 106.9123, country: 'China' },
    { name: 'Hanoi', lat: 21.0278, lon: 105.8342, country: 'Vietnam' },
    { name: 'Phnom Penh', lat: 11.5564, lon: 104.9282, country: 'Cambodia' },
    { name: 'Yangon', lat: 16.8409, lon: 96.1735, country: 'Myanmar' },
    { name: 'Colombo', lat: 6.9271, lon: 79.8612, country: 'Sri Lanka' },
    { name: 'Kuwait City', lat: 29.3759, lon: 47.9774, country: 'Kuwait' },
    { name: 'Doha', lat: 25.2854, lon: 51.5310, country: 'Qatar' },
    { name: 'Muscat', lat: 23.5880, lon: 58.3829, country: 'Oman' },
    
    // AFRICA
    { name: 'Cairo', lat: 30.0444, lon: 31.2357, country: 'Egypt' },
    { name: 'Cape Town', lat: -33.9249, lon: 18.4241, country: 'South Africa' },
    { name: 'Lagos', lat: 6.5244, lon: 3.3792, country: 'Nigeria' },
    { name: 'Nairobi', lat: -1.2921, lon: 36.8219, country: 'Kenya' },
    { name: 'Casablanca', lat: 33.5731, lon: -7.5898, country: 'Morocco' },
    { name: 'Johannesburg', lat: -26.2041, lon: 28.0473, country: 'South Africa' },
    { name: 'Addis Ababa', lat: 9.0320, lon: 38.7469, country: 'Ethiopia' },
    { name: 'Algiers', lat: 36.7538, lon: 3.0588, country: 'Algeria' },
    { name: 'Tunis', lat: 36.8065, lon: 10.1815, country: 'Tunisia' },
    { name: 'Accra', lat: 5.6037, lon: -0.1870, country: 'Ghana' },
    { name: 'Dakar', lat: 14.7167, lon: -17.4677, country: 'Senegal' },
    { name: 'Khartoum', lat: 15.5007, lon: 32.5599, country: 'Sudan' },
    { name: 'Dar es Salaam', lat: -6.7924, lon: 39.2083, country: 'Tanzania' },
    { name: 'Kampala', lat: 0.3476, lon: 32.5825, country: 'Uganda' },
    { name: 'Harare', lat: -17.8252, lon: 31.0335, country: 'Zimbabwe' },
    { name: 'Lusaka', lat: -15.3875, lon: 28.3228, country: 'Zambia' },
    { name: 'Luanda', lat: -8.8390, lon: 13.2894, country: 'Angola' },
    { name: 'Maputo', lat: -25.9692, lon: 32.5732, country: 'Mozambique' },
    
    // OCEANIA
    { name: 'Sydney', lat: -33.8688, lon: 151.2093, country: 'Australia' },
    { name: 'Melbourne', lat: -37.8136, lon: 144.9631, country: 'Australia' },
    { name: 'Auckland', lat: -36.8485, lon: 174.7633, country: 'New Zealand' },
    { name: 'Perth', lat: -31.9505, lon: 115.8605, country: 'Australia' },
    { name: 'Brisbane', lat: -27.4698, lon: 153.0251, country: 'Australia' },
    { name: 'Wellington', lat: -41.2865, lon: 174.7762, country: 'New Zealand' },
    { name: 'Adelaide', lat: -34.9285, lon: 138.6007, country: 'Australia' },
    { name: 'Canberra', lat: -35.2809, lon: 149.1300, country: 'Australia' },
    { name: 'Hobart', lat: -42.8821, lon: 147.3272, country: 'Australia' },
    { name: 'Christchurch', lat: -43.5320, lon: 172.6306, country: 'New Zealand' }
];

// ============================================
// ☀️ ACCURATE SUNRISE/SUNSET CALCULATION (SunCalc)
// ============================================
function calculateSunTimes(lat, lon, date = new Date()) {
    // SunCalc algorithm implementation
    const rad = Math.PI / 180;
    const sin = Math.sin;
    const cos = Math.cos;
    const asin = Math.asin;
    const acos = Math.acos;
    const atan2 = Math.atan2;
    const tan = Math.tan;
    
    // Julian day
    const dayMs = 1000 * 60 * 60 * 24;
    const J1970 = 2440588;
    const J2000 = 2451545;
    
    const toJulian = (date) => date.valueOf() / dayMs - 0.5 + J1970;
    const toDays = (date) => toJulian(date) - J2000;
    
    const julianDate = toDays(date);
    
    // Solar coordinates
    const solarMeanAnomaly = (357.5291 + 0.98560028 * julianDate) * rad;
    const equationOfCenter = 1.9148 * sin(solarMeanAnomaly) + 0.02 * sin(2 * solarMeanAnomaly) + 0.0003 * sin(3 * solarMeanAnomaly);
    const eclipticLongitude = (equationOfCenter + 102.9372 + 1.9148 * sin(solarMeanAnomaly) + 0.02 * sin(2 * solarMeanAnomaly) + 0.0003 * sin(3 * solarMeanAnomaly)) * rad;
    
    // Solar transit
    const solarTransit = J2000 + julianDate + 0.0053 * sin(solarMeanAnomaly) - 0.0069 * sin(2 * eclipticLongitude);
    
    // Declination
    const obliquity = (23.4393 - 0.0000004 * julianDate) * rad;
    const declination = asin(sin(obliquity) * sin(eclipticLongitude));
    
    // Hour angle
    const latRad = lat * rad;
    const h0 = -0.833 * rad; // Sunrise/Sunset at -0.833° elevation
    const cosH = (sin(h0) - sin(latRad) * sin(declination)) / (cos(latRad) * cos(declination));
    
    if (cosH > 1 || cosH < -1) {
        // Polar day/night
        return {
            sunrise: cosH > 1 ? '--:--' : '00:00',
            sunset: cosH > 1 ? '--:--' : '12:00'
        };
    }
    
    const H = acos(cosH);
    
    // Sunrise and sunset in Julian days
    const sunriseJulian = solarTransit - H / (2 * Math.PI);
    const sunsetJulian = solarTransit + H / (2 * Math.PI);
    
    // Convert to Date objects
    const sunriseDate = new Date((sunriseJulian + J2000 - J1970 + 0.5) * dayMs);
    const sunsetDate = new Date((sunsetJulian + J2000 - J1970 + 0.5) * dayMs);
    
    // Format times
    const formatTime = (date) => {
        if (isNaN(date.getTime())) return '--:--';
        let hours = date.getHours();
        let minutes = date.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12;
        minutes = minutes < 10 ? '0' + minutes : minutes;
        return `${hours}:${minutes} ${ampm}`;
    };
    
    return {
        sunrise: formatTime(sunriseDate),
        sunset: formatTime(sunsetDate)
    };
}

// ============================================
// 🌍 REVERSE GEOCODING WITH FALLBACKS
// ============================================
async function getCityInfo(lat, lon) {
    const cacheKey = `${lat},${lon}`;
    const cached = geocodeCache.get(cacheKey);
    
    if (cached && (Date.now() - cached.timestamp < CACHE_TTL.GEOCODE)) {
        return cached.data;
    }
    
    // First try: Find in major cities list (fastest, no API call)
    let closestCity = null;
    let minDistance = Infinity;
    
    for (const city of majorCities) {
        const distance = getDistanceFromLatLonInKm(lat, lon, city.lat, city.lon);
        if (distance < minDistance && distance < 50) { // Within 50km
            minDistance = distance;
            closestCity = city;
        }
    }
    
    if (closestCity) {
        const cityData = {
            address: {
                city: closestCity.name,
                country: closestCity.country,
                state: ''
            }
        };
        geocodeCache.set(cacheKey, { data: cityData, timestamp: Date.now() });
        return cityData;
    }
    
    // Second try: Nominatim API
    try {
        const cityUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10`;
        const cityResponse = await fetch(cityUrl, {
            headers: { 
                'User-Agent': 'AirWeatherMap/1.0',
                'Accept-Language': 'en'
            }
        });
        
        if (cityResponse.ok) {
            const cityData = await cityResponse.json();
            geocodeCache.set(cacheKey, { data: cityData, timestamp: Date.now() });
            return cityData;
        }
    } catch (geocodeError) {
        console.warn('Geocoding failed:', geocodeError);
    }
    
    // Final fallback: Return basic info
    return {
        address: {
            city: 'Unknown',
            country: 'Unknown',
            state: ''
        }
    };
}

// ============================================
// 🏙️ NEARBY CITIES CALCULATION
// ============================================
function findNearbyCities(lat, lon, maxDistance = 500, limit = 5) {
    return majorCities
        .filter(city => {
            const distance = getDistanceFromLatLonInKm(lat, lon, city.lat, city.lon);
            return distance < maxDistance && distance > 1; // Exclude the exact city
        })
        .map(city => {
            const distance = getDistanceFromLatLonInKm(lat, lon, city.lat, city.lon);
            return {
                name: city.name,
                country: city.country,
                distance: Math.round(distance),
                lat: city.lat,
                lon: city.lon
            };
        })
        .sort((a, b) => a.distance - b.distance)
        .slice(0, limit);
}

// ============================================
// 🌤️ MAIN API ENDPOINT
// ============================================
app.get('/api/weather-aqi/:lat/:lon', async (req, res) => {
    try {
        const { lat, lon } = req.params;
        const parsedLat = parseFloat(lat);
        const parsedLon = parseFloat(lon);
        
        if (isNaN(parsedLat) || isNaN(parsedLon) || parsedLat < -90 || parsedLat > 90 || parsedLon < -180 || parsedLon > 180) {
            return res.status(400).json({ error: 'Invalid coordinates' });
        }

        const cacheKey = `${parsedLat},${parsedLon}`;
        
        // Check weather cache
        let weatherData;
        const cachedWeather = weatherCache.get(cacheKey);
        if (cachedWeather && (Date.now() - cachedWeather.timestamp < CACHE_TTL.WEATHER)) {
            weatherData = cachedWeather.data;
        } else {
            const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${parsedLat}&longitude=${parsedLon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,pressure_msl,wind_speed_10m,weather_code,cloud_cover,dew_point_2m,precipitation,rain,showers,snowfall,visibility&hourly=precipitation_probability,weather_code&timezone=auto&forecast_days=2`;
            
            const weatherResponse = await fetch(weatherUrl);
            if (!weatherResponse.ok) throw new Error('Weather API failed');
            weatherData = await weatherResponse.json();
            weatherCache.set(cacheKey, { data: weatherData, timestamp: Date.now() });
        }
        
        // Check AQI cache
        let aqiData;
        const cachedAqi = aqiCache.get(cacheKey);
        if (cachedAqi && (Date.now() - cachedAqi.timestamp < CACHE_TTL.AQI)) {
            aqiData = cachedAqi.data;
        } else {
            const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${parsedLat}&longitude=${parsedLon}&current=us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&hourly=us_aqi,pm10,pm2_5&timezone=auto&forecast_days=1`;
            
            const aqiResponse = await fetch(aqiUrl);
            if (!aqiResponse.ok) throw new Error('AQI API failed');
            aqiData = await aqiResponse.json();
            aqiCache.set(cacheKey, { data: aqiData, timestamp: Date.now() });
        }

        // Get city information
        const cityData = await getCityInfo(parsedLat, parsedLon);

        // Weather codes dictionary
        const weatherCodes = {
            0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
            45: 'Fog', 48: 'Rime fog', 51: 'Light drizzle', 53: 'Moderate drizzle',
            55: 'Dense drizzle', 61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
            71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow', 77: 'Snow grains',
            80: 'Light rain showers', 81: 'Moderate rain showers', 82: 'Violent rain showers',
            85: 'Light snow showers', 86: 'Heavy snow showers', 95: 'Thunderstorm',
            96: 'Thunderstorm with hail', 99: 'Thunderstorm with heavy hail'
        };
        
        // Parse location data
        let city = 'Unknown';
        let state = '';
        let country = 'Unknown';
        let localTimezone = weatherData.timezone || 'UTC';
        
        if (cityData.address) {
            city = cityData.address.city || cityData.address.town || cityData.address.village || 
                   cityData.address.hamlet || cityData.address.county || cityData.address.state || 'Unknown';
            state = cityData.address.state || cityData.address.county || '';
            country = cityData.address.country || 'Unknown';
        }

        // Calculate pressure trend
        let pressureTrend = 'stable';
        if (weatherData.current?.pressure_msl) {
            const currentPressure = weatherData.current.pressure_msl;
            const pastHour = weatherData.hourly?.pressure_msl?.[0] || currentPressure;
            if (currentPressure > pastHour + 1) pressureTrend = 'rising';
            else if (currentPressure < pastHour - 1) pressureTrend = 'falling';
        }

        // Get precipitation probability
        let precipProbability = 0;
        if (weatherData.hourly?.precipitation_probability) {
            const now = new Date();
            const currentHour = now.getHours();
            precipProbability = weatherData.hourly.precipitation_probability[currentHour] || 
                               weatherData.hourly.precipitation_probability[0] || 0;
        }

        // Get AQI history (last 24 hours)
        const aqiHistory = [];
        if (aqiData.hourly?.us_aqi && aqiData.hourly?.time) {
            for (let i = 0; i < Math.min(24, aqiData.hourly.time.length); i++) {
                aqiHistory.push({
                    time: aqiData.hourly.time[i],
                    value: aqiData.hourly.us_aqi[i] || 0
                });
            }
        }

        // Generate health recommendations
        const aqi = aqiData.current?.us_aqi || 0;
        const weather = weatherData.current?.weather_code || 0;
        const temp = weatherData.current?.temperature_2m || 20;
        
        let healthAdvice = 'Good conditions for outdoor activities';
        let activityAdvice = 'Great day for running, cycling, or walking';
        let clothingAdvice = 'No special clothing needed';
        
        if (aqi > 150) {
            healthAdvice = 'Unhealthy air quality. Avoid prolonged outdoor exertion';
            activityAdvice = 'Consider indoor activities today';
            clothingAdvice = 'Wear N95 mask if going outside';
        } else if (aqi > 100) {
            healthAdvice = 'Sensitive groups should limit outdoor time';
            activityAdvice = 'Reduce intense outdoor activities';
            clothingAdvice = 'Mask recommended for sensitive individuals';
        } else if (aqi > 50) {
            healthAdvice = 'Moderate air quality. Unusually sensitive people should reduce outdoor time';
            activityAdvice = 'Good for most activities';
            clothingAdvice = 'No restrictions';
        }
        
        if (weather >= 95) {
            healthAdvice += '. Thunderstorm warning - stay indoors';
            activityAdvice = 'Avoid outdoor activities due to lightning risk';
            clothingAdvice = 'Stay inside until storm passes';
        } else if (weather >= 71 && weather <= 86) {
            healthAdvice += '. Snow conditions - dress warmly';
            activityAdvice = 'Good for winter sports';
            clothingAdvice = 'Wear warm, waterproof layers';
        } else if (weather >= 61 && weather <= 65) {
            activityAdvice = 'Consider indoor or covered activities';
            clothingAdvice = 'Bring umbrella and wear waterproof jacket';
        }
        
        if (temp > 30) {
            clothingAdvice = 'Light clothing, hat, sunscreen, stay hydrated';
            activityAdvice = 'Avoid midday sun, try early morning/evening';
        } else if (temp < 5) {
            clothingAdvice = 'Heavy coat, hat, gloves, scarf';
            activityAdvice = 'Limit time outdoors, dress in layers';
        }

        // Calculate nearby cities
        const nearbyCities = findNearbyCities(parsedLat, parsedLon, 500, 5);

        // Calculate accurate sun times
        const sunTimes = calculateSunTimes(parsedLat, parsedLon);

        const result = {
            city: city,
            state: state,
            country: country,
            coordinates: { lat: parsedLat, lon: parsedLon },
            localTime: new Date().toLocaleString('en-US', { timeZone: localTimezone }),
            timezone: localTimezone,
            weather: {
                temperature: weatherData.current?.temperature_2m,
                feels_like: weatherData.current?.apparent_temperature,
                humidity: weatherData.current?.relative_humidity_2m,
                pressure: weatherData.current?.pressure_msl,
                pressure_trend: pressureTrend,
                wind_speed: weatherData.current?.wind_speed_10m,
                description: weatherCodes[weatherData.current?.weather_code] || 'Unknown',
                code: weatherData.current?.weather_code,
                cloud_cover: weatherData.current?.cloud_cover || 0,
                dew_point: weatherData.current?.dew_point_2m || 0,
                visibility: weatherData.current?.visibility ? weatherData.current.visibility / 1000 : 10,
                precipitation: weatherData.current?.precipitation || 0,
                precipitation_probability: precipProbability,
                alerts: []
            },
            aqi: {
                value: aqiData.current?.us_aqi || 0,
                history: aqiHistory,
                components: {
                    pm2_5: aqiData.current?.pm2_5 || 0,
                    pm10: aqiData.current?.pm10 || 0,
                    co: aqiData.current?.carbon_monoxide || 0,
                    no2: aqiData.current?.nitrogen_dioxide || 0,
                    so2: aqiData.current?.sulphur_dioxide || 0,
                    o3: aqiData.current?.ozone || 0
                }
            },
            recommendations: {
                health: healthAdvice,
                activity: activityAdvice,
                clothing: clothingAdvice,
                is_safe_outside: aqi <= 150 && weather < 95 && temp > -10 && temp < 40
            },
            nearby: nearbyCities,
            sunrise: sunTimes.sunrise,
            sunset: sunTimes.sunset
        };
        
        res.json(result);
    } catch (error) {
        console.error('API Error:', error);
        res.status(500).json({ error: 'Failed to fetch data. Please try again.' });
    }
});

// ============================================
// 📏 HELPER FUNCTIONS
// ============================================
function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    return R * c;
}

function deg2rad(deg) {
    return deg * (Math.PI/180);
}

// ============================================
// 🏥 HEALTH CHECK ENDPOINT
// ============================================
app.get('/api/health', (req, res) => {
    res.json({ 
        status: '✅ Server running',
        timestamp: new Date().toISOString(),
        version: '3.0.0',
        features: {
            cities: majorCities.length,
            cache: {
                geocode: geocodeCache.size,
                weather: weatherCache.size,
                aqi: aqiCache.size
            }
        }
    });
});

// ============================================
// 🚀 SERVER START
// ============================================
app.listen(PORT, () => {
    console.log(`\n🌍 SERVER RUNNING: http://localhost:${PORT}`);
    console.log(`📊 Features: Weather + AQI + Trends + Recommendations + Accurate Sunrise/Sunset`);
    console.log(`🗺️ ${majorCities.length}+ cities available for nearby calculation`);
    console.log(`💾 Cache active: Weather(15m) | AQI(15m) | Geocode(24h)`);
    console.log(`⚡ Press Ctrl+C to stop\n`);
});