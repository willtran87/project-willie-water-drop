import { describe, it, expect } from 'vitest'
import { getQuestions, getTimeLimit, pickQuestion, QUESTION_COUNT } from '../../src/data/trivia'
import { levels } from '../../src/data/levels'

const questions = levels.flatMap(level => getQuestions(level.id))

describe('trivia', () => {
  it('has three questions for every level, and none for bonus runs', () => {
    for (const level of levels) expect(getQuestions(level.id)).toHaveLength(level.isBonus ? 0 : 3)
    expect(QUESTION_COUNT).toBe(75)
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

  it('gives longer questions more time', () => {
    const [shortest, longest] = [Math.min, Math.max].map(pick => {
      const lengths = questions.map(({ question, options }) => [question, ...options].join(' ').split(' ').length)
      return questions[lengths.indexOf(pick(...lengths))]
    })
    expect(getTimeLimit(shortest)).toBeGreaterThanOrEqual(15)
    expect(getTimeLimit(longest)).toBeGreaterThan(getTimeLimit(shortest))
    for (const question of questions) expect(getTimeLimit(question) % 5).toBe(0)
  })
})
