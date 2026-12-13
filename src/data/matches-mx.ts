/**
 * Canales por PARTIDO en México, para competiciones que se reparten partido a
 * partido (p. ej. Champions: FOX/FOX One vs HBO Max/TNT). La clave es el id del
 * evento en ESPN. Tiene prioridad sobre la regla general de rights.ts.
 *
 * Fuente: listas de prensa mexicana de cada jornada o de cada día (Heraldo de
 * México, Yahoo Noticias, De10, agenda diaria de Infobae). Los partidos que no
 * aparecen aquí usan la regla general.
 */
import type { Rights } from './rights'

const PRIME: Rights = { platforms: ['prime'], confidence: 'alta' }
const LEAGUE_PASS_ONLY: Rights = { platforms: [], confidence: 'alta' } // sin TV en México: solo League Pass

const FOX: Rights = { platforms: ['fox', 'foxone'], confidence: 'alta', note: 'Este partido va por FOX / FOX One.' }
const HBO: Rights = { platforms: ['hbomax', 'tnt'], confidence: 'alta', note: 'Este partido va por HBO Max (y TNT Sports / Space).' }

export const MATCH_RIGHTS_MX: Record<string, Rights> = {
  // Champions League · Jornada 6 · martes 8 dic 2026
  '401915290': FOX, // Viking vs Feyenoord
  '401915284': FOX, // Bayern vs Slavia Praga
  '401915371': FOX, // Man United vs RB Leipzig
  '401915287': FOX, // Napoli vs Club Brugge
  '401915372': HBO, // Villarreal vs Sabah
  '401915285': HBO, // Barcelona vs Man City
  '401915286': HBO, // Aston Villa vs PSG
  '401915288': HBO, // Roma vs Sporting
  '401915289': HBO, // AEK Atenas vs Galatasaray
  // Champions League · Jornada 6 · miércoles 9 dic 2026
  '401915283': FOX, // Betis vs Como
  '401915367': FOX, // Arsenal vs Real Madrid
  '401915282': HBO, // Slovan Bratislava vs Shakhtar
  '401915368': FOX, // Dortmund vs Inter
  '401915370': FOX, // Lens vs Bodø/Glimt
  '401915365': FOX, // Stuttgart vs Lille
  '401915281': HBO, // LASK vs Fenerbahce
  '401915369': HBO, // Liverpool vs Porto
  '401915366': HBO, // PSV vs Atlético de Madrid

  // NBA · domingo 13 dic 2026 (agenda Infobae)
  '401910101': PRIME, // Rockets vs Bulls
  '401910098': LEAGUE_PASS_ONLY, // Celtics vs Nets
  '401910099': LEAGUE_PASS_ONLY, // Raptors vs Thunder
  '401910102': LEAGUE_PASS_ONLY, // Clippers vs Spurs
  '401910103': LEAGUE_PASS_ONLY, // Pelicans vs Kings
}
