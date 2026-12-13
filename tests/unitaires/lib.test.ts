import { describe, expect, test } from 'vitest'
import { difference, formaterPrix, UNITES } from '@/lib/prix'
import { afficherTelephone, lireTelephone } from '@/lib/telephone'
import {
  afficherDate,
  afficherMoment,
  afficherHeure,
  instantReunion,
  jourDeSemaine,
  jourReunion,
  lireHeure,
  minutes,
} from '@/lib/temps'
import { enAdresse } from '@/lib/texte'

describe('prix', () => {
  test.each([
    [34.9, '34,90 €'],
    [25, '25 €'],
    [0, '0 €'],
    [1234.5, '1 234,50 €'],
  ])('%d s’affiche « %s »', (prix, attendu) => {
    expect(formaterPrix(prix)).toBe(attendu)
  })

  test('l’écart entre deux prix tombe juste, au centime', () => {
    expect(difference(49.9, 39.9)).toBe(10)
    expect(difference(39.9, 34.9)).toBe(5)
    expect(difference(20.3, 20.1)).toBe(0.2)
  })

  test('chaque unité a son libellé', () => {
    expect(UNITES).toEqual({
      mois: '/ mois',
      semaine: '/ semaine',
      seance: '/ séance',
      unique: 'une seule fois',
    })
  })
})

describe('téléphone', () => {
  test.each([
    ['0262 10 03 89', '+262262100389'],
    ['02 62 10 03 89', '+262262100389'],
    ['0692123456', '+262692123456'],
    ['0693.12.34.56', '+262693123456'],
    ['06-92-12-34-56', '+262692123456'],
    ['+262 692 12 34 56', '+262692123456'],
    ['+262 (0)692 12 34 56', '+262692123456'],
    ['00262692123456', '+262692123456'],
    ['0639 12 34 56', '+262639123456'],
    // Beaucoup de nouveaux arrivants gardent leur numéro de métropole.
    ['06 12 34 56 78', '+33612345678'],
    ['+33 7 12 34 56 78', '+33712345678'],
  ])('« %s » est compris', (saisie, attendu) => {
    expect(lireTelephone(saisie)).toBe(attendu)
  })

  test.each([
    '',
    'bonjour',
    '0692 12 34 5',
    '0692 12 34 567',
    '01 23 45 67 89',
    '+262 123 45 67 89',
    '+1 202 555 0100',
    '0692 12 34 56 ; DROP TABLE',
  ])('« %s » est refusé', (saisie) => {
    expect(lireTelephone(saisie)).toBeNull()
  })

  test('se relit comme on l’écrit ici', () => {
    expect(afficherTelephone('+262262100389')).toBe('0262 10 03 89')
    expect(afficherTelephone('+262692123456')).toBe('0692 12 34 56')
    expect(afficherTelephone('+33612345678')).toBe('06 12 34 56 78')
  })

  test('se comprend toujours une fois affiché : c’est sous cette forme qu’il est rangé', () => {
    for (const numero of ['+262262100389', '+262692123456', '+262639123456', '+33612345678']) {
      expect(lireTelephone(afficherTelephone(numero))).toBe(numero)
    }
  })
})

describe('heures', () => {
  test.each([
    ['18:30', '18:30'],
    ['18h30', '18:30'],
    ['18 h 30', '18:30'],
    ['18H', '18:00'],
    ['9h', '09:00'],
    ['9', '09:00'],
    ['930', '09:30'],
    ['1830', '18:30'],
    ['00:00', '00:00'],
    ['24h', '00:00'],
  ])('« %s » devient %s', (saisie, attendu) => {
    expect(lireHeure(saisie)).toBe(attendu)
  })

  test.each(['', 'midi', '25h', '18h60', '24h30', '12345', '18:3'])(
    '« %s » est refusé',
    (saisie) => {
      expect(lireHeure(saisie)).toBeNull()
    },
  )

  test('se compte en minutes et s’affiche à la française', () => {
    expect(minutes('18:30')).toBe(1110)
    expect(afficherHeure('18:30')).toBe('18h30')
    expect(afficherHeure('04:00')).toBe('4h')
    expect(afficherHeure('00:00')).toBe('minuit')
  })
})

describe('dates à La Réunion (UTC+4 toute l’année)', () => {
  test('le jour change à minuit heure de La Réunion, pas à minuit UTC', () => {
    expect(jourReunion(new Date('2026-12-13T19:59:59Z'))).toBe('2026-12-13')
    expect(jourReunion(new Date('2026-12-13T20:00:00Z'))).toBe('2026-12-14')
  })

  test('une heure du club devient un instant précis, été comme hiver', () => {
    expect(instantReunion('2026-12-13', '18:30').toISOString()).toBe('2026-12-13T14:30:00.000Z')
    expect(instantReunion('2026-07-01', '02:00').toISOString()).toBe('2026-06-30T22:00:00.000Z')
  })

  test('jour de la semaine', () => {
    expect(jourDeSemaine('2026-12-13')).toBe('dimanche')
    expect(jourDeSemaine('2026-12-14')).toBe('lundi')
  })
})

describe('dates et heures en toutes lettres', () => {
  test.each([
    ['2026-12-14', '22:14', '22h14'],
    ['2026-12-14', '00:05', '0h05'],
    ['2026-12-14', '04:00', '4h'],
    ['2026-12-14', '00:00', '0h'],
  ])('le %s à %s : « %s »', (jour, heure, attendu) => {
    expect(afficherMoment(instantReunion(jour, heure))).toBe(attendu)
  })

  test('le premier du mois s’écrit « 1er »', () => {
    expect(afficherDate('2027-01-01')).toBe('1er janvier')
    expect(afficherDate('2026-08-31')).toBe('31 août')
  })
})

describe('adresse d’une page', () => {
  test.each([
    ["S'entraîner à 4h", 's-entrainer-a-4h'],
    ['Œufs & protéines : le vrai / faux', 'oeufs-proteines-le-vrai-faux'],
    ['  -- Déjà là ! --  ', 'deja-la'],
    ['💪', ''],
  ])('« %s » → « %s »', (titre, attendu) => {
    expect(enAdresse(titre)).toBe(attendu)
  })

  test('reste courte, sans couper sur un tiret', () => {
    const longue = enAdresse('mot '.repeat(60))
    expect(longue.length).toBeLessThanOrEqual(80)
    expect(longue).toMatch(/mot$/)
  })
})
