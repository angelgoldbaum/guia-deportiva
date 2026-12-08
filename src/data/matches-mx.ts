/**
 * Canales por PARTIDO en México, para competiciones que se reparten partido a
 * partido (p. ej. Champions: FOX/FOX One vs HBO Max/TNT). La clave es el id del
 * evento en ESPN. Tiene prioridad sobre la regla general de rights.ts.
 *
 * Fuente: listas de prensa de cada jornada (Heraldo de México, Yahoo Noticias,
 * Diario de México). Los partidos que no aparecen aquí usan la regla general.
 */
import type { Rights } from './rights'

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
  // Champions League · Jornada 6 · miércoles 9 dic 2026
  '401915283': FOX, // Betis vs Como
  '401915367': FOX, // Arsenal vs Real Madrid
  '401915282': HBO, // Slovan Bratislava vs Shakhtar
  '401915281': HBO, // LASK vs Fenerbahce
}
