import * as migration_20261213_142118_initial from './20261213_142118_initial';

export const migrations = [
  {
    up: migration_20261213_142118_initial.up,
    down: migration_20261213_142118_initial.down,
    name: '20261213_142118_initial'
  },
];
