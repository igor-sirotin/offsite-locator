import { indexAirports, indexRoutes } from '../src/lib/data.js'

const VISA = {
  DE: { DE: 'c', FR: 'f', IN: 'e' },
  IN: { DE: 'r', FR: 'r', IN: 'c', TH: 'a' },
  US: { DE: 'f', FR: 'f', US: 'c', IN: 'e' },
}

const route = (iata, min) => ({ iata, min })

export const data = {
  visa: (passport, destination) => VISA[passport]?.[destination],
  airports: indexAirports([
    ['BER', 'Berlin', 'DE', 52.37, 13.5],
    ['BOM', 'Mumbai', 'IN', 19.09, 72.87],
    ['CDG', 'Paris (Roissy-en-France)', 'FR', 49.01, 2.55],
    ['JFK', 'New York', 'US', 40.64, -73.78],
    ['LGW', 'Crawley, West Sussex', 'GB', 51.15, -0.19],
    ['LHR', 'London', 'GB', 51.47, -0.46],
    ['ORY', 'Paris (Orly)', 'FR', 48.73, 2.36],
    ['YXU', 'London', 'CA', 43.04, -81.15],
  ]),
  routes: indexRoutes({
    BER: { city_name: 'Berlin', routes: [route('CDG', 105), route('LHR', 120)] },
    CDG: { city_name: 'Paris', routes: [route('BER', 100), route('JFK', 510), route('BOM', 0)] },
    LGW: { city_name: 'London', routes: [route('BER', 115)] },
    LHR: { city_name: 'London', routes: [route('BER', 115), route('JFK', 480)] },
    ORY: { city_name: 'Paris', routes: [] },
  }),
  safety: { DE: 80, FR: 60 },
  cost: { DE: 40, FR: 50 },
}

export const person = (name, residence, citizenships, airports, id = 0) => ({ id, name, residence, citizenships, airports })
