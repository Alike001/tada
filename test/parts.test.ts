import assert from 'node:assert/strict'
import { test } from 'node:test'
import { childsName, readParts, toBox, type Word } from '../lib/parts.ts'

const talk = (s: string): Word[] => s.split(' ').map((word, i) => ({ word, start: i * 0.5, end: i * 0.5 + 0.4 }))
const words = talk('This is you, Mummy! And this is me.')

test('boxes are scaled by the longer side', () => {
  assert.deepEqual(toBox([0, 0, 500, 500], 1000, 500), [0, 0, 0.5, 1])
  assert.deepEqual(toBox([100, 100, 200, 300], 1000, 1000)!.map(n => +n.toFixed(3)), [0.1, 0.1, 0.1, 0.2])
})
test('nonsense boxes are refused', () => {
  for (const b of [null, [1, 2, 3], ['a', 1, 2, 3], [5, 5, 5, 5], [NaN, 0, 9, 9], [800, 0, 100, 500]]) assert.equal(toBox(b, 1000, 800), null)
})
test('a name may only use words the child said', () => {
  assert.equal(childsName('mummy', ['you,', 'Mummy!']), 'Mummy')
  assert.equal(childsName('smiling woman', ['This', 'is', 'you,', 'Mummy!']), 'This is you, Mummy')
  assert.equal(childsName(['red', 'roof'], ['The', 'roof', 'is', 'red.']), 'Red roof')
})
test('reads both answer shapes and keeps the order of the talk', () => {
  const a = [{ from: 4, to: 7, name: 'me', box: null }, { from: 0, to: 3, name: 'Mummy', box: [0, 0, 500, 900] }]
  for (const answer of [a, { parts: a }]) assert.deepEqual(readParts(answer, words, 1000, 1000).map(p => [p.name, p.text]), [['Mummy', 'This is you, Mummy!'], ['Me', 'And this is me.']])
})
test('parts never overlap and never run past the talk', () => {
  const p = readParts([{ from: 0, to: 5, name: 'x' }, { from: 3, to: 99, name: 'y' }, { from: 2, to: 4, name: 'z' }], words, 10, 10)
  assert.deepEqual(p.map(q => [q.from, q.to]), [[0, 5], [6, 7]])
  assert.ok(p[0].end <= p[1].start + 1e-9)
})
test('broken answers give no parts instead of a crash', () => {
  for (const a of [null, 'hi', {}, { parts: 3 }, [null], [{ from: 'a', to: 2 }], [{ from: 5, to: 2 }]]) assert.deepEqual(readParts(a, words, 10, 10), [])
})
