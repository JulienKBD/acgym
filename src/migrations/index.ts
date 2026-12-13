import * as migration_20261213_144606_initial from './20261213_144606_initial';

export const migrations = [
  {
    up: migration_20261213_144606_initial.up,
    down: migration_20261213_144606_initial.down,
    name: '20261213_144606_initial'
  },
];
