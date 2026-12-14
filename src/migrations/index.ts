import * as migration_20261214_071431_initial from './20261214_071431_initial';

export const migrations = [
  {
    up: migration_20261214_071431_initial.up,
    down: migration_20261214_071431_initial.down,
    name: '20261214_071431_initial'
  },
];
