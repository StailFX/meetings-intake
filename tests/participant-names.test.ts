import { participantNames } from '../src/participantNames'

test('participantNames trims entries and removes case-insensitive duplicates', () => {
  expect(participantNames('Анна, АННА,  анна , Олег')).toEqual(['Анна', 'Олег'])
})

test('participantNames ignores empty entries', () => {
  expect(participantNames(' Анна, ,  ,Олег ')).toEqual(['Анна', 'Олег'])
})
