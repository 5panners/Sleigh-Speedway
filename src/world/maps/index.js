// Map registry. Sleigh Speedway is Christmas-only: add a festive circuit by creating a definition module (candy.js shows
// every hook it uses; Vehicle Sim's maps document the rest) and listing it here.
import candy from './candy.js';

export const MAPS = { [candy.id]: candy };
export const DEFAULT_MAP = 'candy';   // Candy Cane Lane
