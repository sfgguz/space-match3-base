// Типы тайлов в космической теме. Без внешних картинок: тайл —
// цветной прямоугольник + эмодзи, рисуется через Phaser Graphics/Text,
// поэтому битых ассетов быть не может.
export type ResourceKind = 'energy' | 'metal' | 'crystal';

export interface TileDef {
  type: number;
  emoji: string;
  name: string;
  /** Цвет обводки/эмодзи-фона. */
  color: number;
  /** Цвет заливки плитки. */
  dark: number;
  /** Ресурс, который символизирует тайл (подсказка для игрока;
   *  реальную награду считает сервер из очков, а не из тайлов). */
  resource: ResourceKind;
}

export const TILE_DEFS: TileDef[] = [
  { type: 0, emoji: '💎', name: 'Кристалл', color: 0x22d3ee, dark: 0x0e7490, resource: 'crystal' },
  { type: 1, emoji: '🔩', name: 'Металл', color: 0x94a3b8, dark: 0x475569, resource: 'metal' },
  { type: 2, emoji: '⚡', name: 'Энергия', color: 0xfacc15, dark: 0xa16207, resource: 'energy' },
  { type: 3, emoji: '⭐', name: 'Звезда', color: 0xf5c542, dark: 0x92400e, resource: 'crystal' },
  { type: 4, emoji: '🪐', name: 'Плазма', color: 0x7c5cff, dark: 0x4c1d95, resource: 'energy' },
  { type: 5, emoji: '🧊', name: 'Лёд', color: 0x7dd3fc, dark: 0x0369a1, resource: 'metal' },
];

export function tileDef(type: number): TileDef {
  return TILE_DEFS[type] ?? TILE_DEFS[0];
}
