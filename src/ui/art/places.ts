import type { Mood } from '../sound/audio'

/** The pictures there are, and what each kind of place sounds like. */
const MOODS = {
  kitchen: 'kitchen',
  bedroom: 'home',
  room: 'night',
  shop: 'home',
  club: 'club',
  hall: 'hall',
  city: 'hall',
  street: 'outside',
  green: 'outside',
  college: 'hall',
  services: 'night',
  car: 'night',
} as const satisfies Record<string, Mood>
export type SceneName = keyof typeof MOODS

/** Which picture each location in world.json uses. */
export const PLACES: Record<string, SceneName> = {
  'mikes-house': 'kitchen', 'sams-kitchen': 'bedroom', 'walk-home': 'street', 'sams-bedroom': 'bedroom', 'chess-club': 'club',
  'community-hall': 'hall', 'gareds-car': 'car', 'sams-house': 'street', school: 'college', 'alterations-shop': 'shop', 'bus-stop': 'street',
  'leisure-centre': 'hall', road: 'car', 'village-hall': 'hall', 'school-hall': 'hall', 'library-green': 'green', college: 'college',
  'sams-room': 'room', services: 'services', hotel: 'hall', 'city-hall': 'city', 'hotel-room': 'bedroom',
}

export const sceneOf = (location: string): SceneName => PLACES[location] ?? 'street'
export const moodOf = (location: string): Mood => MOODS[sceneOf(location)]
