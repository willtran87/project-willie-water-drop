import { describe, it, expect } from 'vitest'
import { getQuestions, pickQuestion, QUESTION_COUNT } from '../../src/data/trivia'
import { BOSS_INFO } from '../../src/data/bosses'
import { levels } from '../../src/data/levels'

const questions = levels.flatMap(level => getQuestions(level.id))

describe('trivia', () => {
  it('has three questions for every level, another after a boss, and none for bonus runs', () => {
    for (const level of levels) expect(getQuestions(level.id)).toHaveLength(level.isBonus ? 0 : level.boss ? 4 : 3)
    expect(QUESTION_COUNT).toBe(80)
  })

  it('has ids that say which level they are from, and never asks the same thing twice', () => {
    for (const level of levels) {
      expect(getQuestions(level.id).map(({ id }) => id)).toEqual(getQuestions(level.id).map((_, i) => `${level.id}-${i + 1}`))
    }
    expect(new Set(questions.map(({ question }) => question)).size).toBe(questions.length)
  })

  it('has four different answers to each question, one of them right, and a fact', () => {
    for (const { options, correctIndex, fact } of questions) {
      expect(new Set(options).size).toBe(4)
      expect(options[correctIndex]).toBeDefined()
      expect(fact).toMatch(/\.$/)
    }
  })

  it('asks what the player has not answered yet, then each in turn', () => {
    const ask = (answered: string[], turn = 0) => pickQuestion(11, answered, turn)?.id
    expect(ask([])).toBe('11-1')
    expect(ask(['11-1', '11-3'])).toBe('11-2')
    const all = ['11-1', '11-2', '11-3']
    expect([4, 5, 6].map(turn => ask(all, turn)).sort()).toEqual(all)
    expect(pickQuestion(16, [], 0)).toBeUndefined()
  })

  it('asks about a boss first, while he is still in view', () => {
    expect(pickQuestion(15, [], 0)?.question).toContain('Drippy')
    expect(pickQuestion(15, ['15-1'], 3)?.id).toBe('15-4')
    expect(pickQuestion(15, ['15-4'], 0)?.id).toBe('15-1')
    expect(pickQuestion(15, ['15-1', '15-4'], 0)?.id).toBe('15-2')
    for (const { id, boss } of levels) if (boss) expect(pickQuestion(id, [], 0)?.question).toContain(BOSS_INFO[boss].name)
  })
})
