import * as migration_20261213_141119_initial from './20261213_141119_initial';

export const migrations = [
  {
    up: migration_20261213_141119_initial.up,
    down: migration_20261213_141119_initial.down,
    name: '20261213_141119_initial'
  },
];
