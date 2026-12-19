/** Округлення координат перед публікацією. Реальний крок сітки визначається PUBLIC_COORD_PRECISION і має збігатися із серверною проєкцією профілю. */

/**
 * Публічні координати округлюються до кроку 1 / 50 = 0,02°: приблизно 2,2 км
 * з півночі на південь; відстань по довготі залежить від широти.
 * Такий самий розрахунок використовується у functions/src/discovery.ts.
 */
export const PUBLIC_COORD_PRECISION = 50;

export const coarseCoordinate = (n: number): number => Math.round(n * PUBLIC_COORD_PRECISION) / PUBLIC_COORD_PRECISION;
