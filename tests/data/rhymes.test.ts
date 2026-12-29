import { describe, expect, it } from 'vitest'
import { LETTERS } from '../../src/art/alphabet'
import { SPRITES } from '../../src/art/sprites'
import { DAYS } from '../../src/data/days'
import { levels } from '../../src/data/levels'
import { rhymeOf, RHYMES, signName } from '../../src/data/rhymes'

describe('road signs', () => {
  const signs = Object.values(RHYMES).flat(2)

  it('has a rhyme for every level', () => {
    expect(Object.keys(RHYMES).map(Number)).toEqual(DAYS)
    for (const level of levels) {
      const rhyme = rhymeOf(level)
      expect(RHYMES[level.day][rhyme]).toHaveLength(4)
      for (let sign = 0; sign < 4; sign++) expect(SPRITES[signName(level.day, rhyme, sign)]).toBeDefined()
    }
  })

  it('only uses letters that can be painted', () => {
    const missing = [...new Set(signs.join('').replace(/\s/g, ''))].filter(letter => !(letter in LETTERS) && !(letter.toUpperCase() in LETTERS))
    expect(missing).toEqual([])
  })

  it('is short enough to read on the run', () => {
    for (const sign of signs) {
      const lines = sign.split('\n')
      expect(lines.length).toBeLessThanOrEqual(2)
      for (const line of lines) expect(line.length).toBeLessThanOrEqual(12)
    }
  })
})
