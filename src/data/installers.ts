/**
 * Certified Armure installers (30), by city.
 * Phones are kept exactly as written; links are built in lib/links.ts.
 * `facebook` / `instagram`: leave undefined until the client sends them (no icon is shown without a URL).
 * `confirm`: notes the client must check (also listed in the README).
 */

export type CityId = 'islamabad' | 'rawalpindi' | 'lahore' | 'karachi' | 'faisalabad' | 'multan' | 'peshawar' | 'sargodha'

export type Installer = {
  id: string
  name: string
  city: CityId
  address: string
  phones: string[]
  type: 'studio' | 'dealership'
  facebook?: string
  instagram?: string
  confirm?: string[]
}

export type City = {
  id: CityId
  name: string
  /** approximate city centre: used only for the map layout and "Near me", never shown as a location */
  lat: number
  lng: number
}

export const cities: City[] = [
  { id: 'islamabad', name: 'Islamabad', lat: 33.6844, lng: 73.0479 },
  { id: 'rawalpindi', name: 'Rawalpindi', lat: 33.5651, lng: 73.0169 },
  { id: 'lahore', name: 'Lahore', lat: 31.5204, lng: 74.3587 },
  { id: 'karachi', name: 'Karachi', lat: 24.8607, lng: 67.0011 },
  { id: 'faisalabad', name: 'Faisalabad', lat: 31.4504, lng: 73.135 },
  { id: 'multan', name: 'Multan', lat: 30.1575, lng: 71.5249 },
  { id: 'peshawar', name: 'Peshawar', lat: 34.0151, lng: 71.5249 },
  { id: 'sargodha', name: 'Sargodha', lat: 32.074, lng: 72.6861 },
]

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const sameAddress = (other: string) => [`Same address as ${other}; check both are correct.`]

const at = (
  city: CityId,
  name: string,
  type: Installer['type'],
  address: string,
  phone: string,
  confirm?: string[],
): Installer => ({ id: slug(name), name, city, address, phones: [phone], type, ...(confirm ? { confirm } : {}) })

export const installers: Installer[] = [
  // Faisalabad
  at('faisalabad', 'Detailing Hub', 'studio', 'Commercial Market, F-Block, Eden Valley, Faisalabad', '0311-2200767'),

  // Islamabad
  at('islamabad', 'Usmanz Autoplex', 'studio', 'Street 12, Golra NPF, E-11/4, Islamabad', '0333-6831109'),
  at('islamabad', 'Prestige Detailing Islamabad', 'studio', 'Block B, Multi Gardens, B-17, Islamabad', '0313-1510060'),
  at('islamabad', 'Shift Car Studio', 'studio', 'SB Marketing Road, G-9 Markaz, G-9, Islamabad', '0311-1069873'),
  at('islamabad', 'Perfection Auto Care', 'studio', 'Plot No 215, I-10/3 Main Service Road East, Islamabad', '0322-5056398'),
  at('islamabad', 'Hyundai Blue Islamabad', 'dealership', '782/73 Golra Road, H-13, Islamabad', '051-8911555', sameAddress('Auto Aesthetics')),
  at('islamabad', 'Auto Aesthetics', 'studio', '782/73 Golra Road, H-13, Islamabad', '0329-5195600', sameAddress('Hyundai Blue Islamabad')),
  at('islamabad', 'Metropolis Car Care (MCC)', 'studio', 'Industrial Area, Potohar Road, I-9, Islamabad', '0335-5828168'),

  // Karachi
  at('karachi', 'Automotive Technologies Pvt Ltd', 'dealership', 'Haval Yazdani ATPL, Sector 5, Korangi, Karachi', '0330-2009902'),
  at('karachi', 'Restor FX Karachi', 'studio', 'Mall Shopping Centre, 7th Commercial Lane, Zamzama, DHA Phase 5, Karachi', '0310-1111889'),
  at('karachi', 'GWM Creek', 'dealership', 'Deh Dih Tapo, 245/1 Ibrahim Hyderi Road, Korangi Creek, Karachi', '0320-8104820', sameAddress('LifeStyle Performance')),
  at('karachi', 'LifeStyle Performance', 'studio', 'Deh Dih Tapo, 245/1 Ibrahim Hyderi Road, Korangi Creek, Karachi', '0303-3009900', sameAddress('GWM Creek')),
  at('karachi', 'Hyundai Shahrah e Faisal', 'dealership', '159 Shahrah e Faisal Road, Bangalore Town, Darwaish Colony, Karachi', '0304-2226765'),

  // Lahore
  at('lahore', 'Maxshine Auto Care', 'studio', 'E-38, Tipu Sultan Lane, Street 6, Cavalry Ground, Lahore Cantt', '0322-4355842'),
  at('lahore', 'Haval Club', 'dealership', 'Haval Club Service, 12-Q, Gulberg 2, Lahore', '0336-0733332'),
  at('lahore', 'Hyundai Premium', 'dealership', '17 KM Multan Road, opposite Shahpur Kanjra Cattle Market Gate, Kot Gujra, Lahore', '0345-4478080'),
  at('lahore', 'Platinum Motor Works', 'studio', 'Service Lane, Ring Road, behind Karak Khel, State Life Interchange, DHA, Lahore', '0321-4973232'),
  at('lahore', 'Toyota Walton Motors', 'dealership', 'Main Walton Road, Lahore', '0333-4505365'),
  at('lahore', 'Upgrade Auto Detailing', 'studio', 'Opposite Lahoriya Restaurant, Main Sutlej Avenue, Plot 99 C 2, Punjab Govt Employees Society Phase 1, Lahore', '0339-0001744'),

  // Multan
  at('multan', 'Auto Aeon Detailing & Car Wash', 'studio', '9 Star Arcade, Shop No. 20, Bosan Road, opposite DHA Gate, Multan', '0300-8633772'),
  at('multan', 'Toyota Multan Motors', 'dealership', 'Bosan Road, Multan', '0300-0605370'),
  at('multan', 'Gulistan Car Studio', 'studio', 'House 3, Gulistan Colony, Old Bahawalpur Road, Multan', '0300-6344556'),

  // Peshawar
  at('peshawar', 'Ali Auto Detailing', 'studio', 'Ali CNG Byco Filling Station, Bara Gate, Bara Road, Peshawar', '0333-9608536'),

  // Rawalpindi
  at('rawalpindi', 'Gloss Treatment Auto', 'studio', '22/A, C-Block, Satellite Town, Rawalpindi', '0333-5112962'),
  at('rawalpindi', 'Restor FX Center Pakistan', 'studio', 'Main Airport Road, near Bank Alfalah, Fazal Town, Service Road, Rawalpindi', '0345-8500438'),
  at('rawalpindi', 'Mobil AutoSpa', 'studio', 'Peshawar Road, Naseerabad, Rawalpindi', '0332-3060166'),
  at('rawalpindi', 'Top Care Branch I', 'studio', 'Plot No 8, Defence Road, near Askari 14 Gate No 2, Rawalpindi', '0334-0590954'),
  at('rawalpindi', 'Top Care Branch II', 'studio', 'Main GT Road, opposite Al-Shifa Eye Hospital, Rawalpindi', '0334-0590954'),
  at('rawalpindi', 'Carbographics', 'studio', 'Opposite Byco petrol pump, adjacent Gulrez Colony Gate No. 3, near High Court Road, Rawalpindi', '0321-9255779'),

  // Sargodha
  at('sargodha', 'Auto Tech', 'studio', 'Railway Road, Sargodha', '0300-8600960'),
]

export const cityById = (id: CityId) => cities.find((c) => c.id === id)!

/** Nearest city centre by straight-line (great-circle) distance. Runs on the device; nothing is sent anywhere. */
export function nearestCity(lat: number, lng: number): City {
  const rad = Math.PI / 180
  const dist = (c: City) => {
    const dLat = (c.lat - lat) * rad
    const dLng = (c.lng - lng) * rad
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat * rad) * Math.cos(c.lat * rad) * Math.sin(dLng / 2) ** 2
    return 2 * Math.asin(Math.sqrt(a))
  }
  return cities.reduce((best, c) => (dist(c) < dist(best) ? c : best))
}

/** Installers in a city, studios and dealerships together, alphabetical. */
export const installersIn = (city: CityId) =>
  installers.filter((i) => i.city === city).sort((a, b) => a.name.localeCompare(b.name))
