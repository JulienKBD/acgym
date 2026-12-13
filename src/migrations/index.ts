import * as migration_20261213_113942_socle from './20261213_113942_socle';

export const migrations = [
  {
    up: migration_20261213_113942_socle.up,
    down: migration_20261213_113942_socle.down,
    name: '20261213_113942_socle'
  },
];
