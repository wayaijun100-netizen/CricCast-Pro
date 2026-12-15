const { test } = require('node:test'),
  assert = require('node:assert/strict')
const { example, calc, newInnings, outcome, rate, overs } = require('./web/engine')
const sim = (balls, options = {}, target = 0) => {
  let d = example(),
    m = { ...d.matches[0], ...options }
  return calc(
    m,
    { ...newInnings(0, target), balls: balls.map((v) => (typeof v === 'number' ? { r: v } : v)) },
    d.teams,
  )
}
test('Sample match reconstructs from history', () => {
  let d = example(),
    m = d.matches[0],
    s = calc(m, m.innings[0], d.teams)
  assert.equal(s.score, '118/3')
  assert.equal(s.ov, '12.4')
  assert.equal(s.crr, '9.32')
})
test('Wide with additional run changes ends, does not count a ball', () => {
  let s = sim([{ kind: 'Wd', r: 1 }])
  assert.equal(s.r, 2)
  assert.equal(s.l, 0)
  assert.equal(s.x, 1)
  assert.equal(s.q.r, 2)
})
test('No-ball hit for six and next free hit', () => {
  let s = sim([{ kind: 'Nb', r: 6 }])
  assert.equal(s.p.r, 6)
  assert.equal(s.q.r, 7)
  assert.equal(s.p.b, 1)
  assert.equal(s.l, 0)
  assert.equal(s.free, true)
  assert.throws(() =>
    sim([
      { kind: 'Nb', r: 0 },
      { r: 0, out: 'Caught', next: 2 },
    ]),
  )
  assert.equal(sim([{ kind: 'Nb', r: 0 }, { kind: 'Wd', r: 0 }, 0]).free, false)
})
test('Byes and leg byes', () => {
  let s = sim([
    { kind: 'B', r: 2 },
    { kind: 'Lb', r: 1 },
  ])
  assert.equal(s.r, 3)
  assert.equal(s.q.r, 0)
  assert.equal(s.extras, 3)
  assert.equal(s.l, 2)
})
test('Over end and odd runs both swap strike', () => {
  let s = sim([0, 0, 0, 0, 0, 1])
  assert.equal(s.x, 0)
  assert.equal(s.ov, '1.0')
  assert.equal(s.newOver, true)
})
test('Custom over and win calculation', () => {
  let s = sim([4, 1, 2], { bpo: 3, overs: 1 }, 8)
  assert.equal(s.done, true)
  assert.equal(outcome(s), 'Match tied')
  assert.equal(s.crr, '7.00')
  assert.match(outcome(sim([6], {}, 5)), /10 wicket/)
  assert.match(outcome(sim([1], { bpo: 1, overs: 1 }, 5)), /3 run/)
})
test('Run out at non-striker end is not a bowler wicket', () => {
  let s = sim([{ r: 0, out: 'Run out', other: true, next: 2 }])
  assert.equal(s.y, 2)
  assert.equal(s.w, 1)
  assert.equal(s.q.w, 0)
})
test('Three bowler wickets in a row trigger a hat trick', () => {
  let s = sim([2, 3, 4].map((next) => ({ r: 0, out: 'Bowled', next })))
  assert.equal(s.q.w, 3)
  assert.ok(s.events.includes('Hat-trick'))
})
test('Super over ends at two wickets', () => {
  let s = sim(
    [
      { r: 0, out: 'Bowled', next: 2 },
      { r: 0, out: 'LBW' },
    ],
    { super: true, overs: 1 },
  )
  assert.equal(s.done, true)
})
test('Half century, partnership and maiden events', () => {
  let s = sim([...Array(8).fill(6), 2], { bpo: 12 })
  assert.deepEqual(s.events, ['50 runs', '50 partnership'])
  assert.ok(sim(Array(6).fill(0)).events.includes('Maiden over'))
})
test('Fifty over replay stays consistent', () => {
  let s = sim(Array(300).fill(2), { overs: 50 })
  assert.equal(s.done, true)
  assert.equal(s.r, 600)
  assert.equal(s.ov, '50.0')
  assert.equal(
    s.batters.reduce((x, p) => x + p.r, 0),
    s.r,
  )
})
test('Cannot replay a ball beyond a completed chase or over', () => {
  assert.throws(() => sim([6, 1], {}, 4))
  assert.throws(() => sim([1, 2], { bpo: 1, overs: 1 }))
})
