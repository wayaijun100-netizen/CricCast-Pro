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

const { fixtures, report, nextRound, alter } = require('./web/competition')
function cup(n = 4) {
  let d = example()
  d.matches = []
  d.active = -1
  d.teams = Array.from({ length: n }, (_, j) => ({
    ...structuredClone(d.teams[j % 2]),
    name: 'Team ' + j,
    code: 'C' + j,
  }))
  return d
}
const schedule = (d, pool, teams) =>
  d.matches.push(...fixtures(d, { title: 'Cup', venue: 'Oval', pool, teams, overs: 1 }))
function play(m, runs = 4, reply = 2) {
  const first = newInnings(0),
    second = newInnings(1, runs + 1)
  first.balls = [{ r: runs }]
  second.balls = [{ r: reply }]
  second.closed = true
  m.innings = [first, second]
  m.pending = false
}
test('Round robin covers every pair once, even with a bye', () => {
  for (const n of [2, 3, 4, 5, 8, 11]) {
    let d = cup(n)
    schedule(
      d,
      'A',
      d.teams.map((t, j) => j),
    )
    assert.equal(d.matches.length, (n * (n - 1)) / 2)
    assert.equal(new Set(d.matches.map((m) => m.teams.slice().sort().join('-'))).size, d.matches.length)
    assert.throws(() => schedule(d, 'A', [0, 1]))
    assert.throws(() => schedule(d, 'B', [0, 1]))
  }
})
test('Separate group standings with aggregate final stats and archive retention', () => {
  let d = cup()
  schedule(d, 'A', [0, 1])
  schedule(d, 'B', [2, 3])
  assert.throws(() => nextRound(report(d, 'Cup'), 1))
  play(d.matches[0])
  play(d.matches[1])
  const before = report(d, 'Cup')
  assert.equal(before.standings.length, 2)
  assert.deepEqual(nextRound(before, 1), { round: 'Final', pairs: [[0, 2]] })
  const final = { ...d.matches[0], teams: [0, 2], round: 'Final', pool: '', stage: 'Final' }
  play(final, 6, 4)
  d.matches.push(final)
  alter(d, 'matches', 0, 'archive')
  const after = report(d, 'Cup')
  assert.deepEqual(before.standings, after.standings)
  assert.equal(after.players.get('0:0').r, 10)
  assert.equal(after.players.get('0:0').apps, 2)
  assert.equal(after.tables['Team form'][1][1], 2)
  assert.equal(after.tables['Match results'].length, 4)
  alter(d, 'matches', 0, 'delete')
  assert.equal(report(d, 'Cup').players.get('0:0').r, 6)
})
test('Progression seeds quarterfinals, semifinals and final', () => {
  const d = cup(8)
  for (let j = 0; j < 4; j++) schedule(d, 'ABCD'[j], [j * 2, j * 2 + 1])
  d.matches.forEach((m) => play(m))
  for (let round of ['Quarterfinal', 'Semifinal', 'Final']) {
    let step = nextRound(report(d, 'Cup'), 2)
    assert.equal(step.round, round)
    for (let teams of step.pairs) {
      let m = { ...d.matches[0], teams, round, pool: '' }
      play(m)
      d.matches.push(m)
    }
  }
  assert.throws(() => nextRound(report(d, 'Cup'), 2))
})
test('Ties need a confirmed seeding', () => {
  let d = cup()
  schedule(d, 'A', [0, 1])
  schedule(d, 'B', [2, 3])
  play(d.matches[0], 1, 1)
  play(d.matches[1])
  assert.throws(() => nextRound(report(d, 'Cup'), 1))
})
test('Linked teams are protected. Removing an earlier unused team preserves both sides', () => {
  let d = cup()
  schedule(d, 'B', [1, 3])
  play(d.matches[0])
  alter(d, 'teams', 1, 'archive')
  alter(d, 'matches', 0, 'archive')
  assert.throws(() => alter(d, 'teams', 1, 'delete'))
  let before = report(d, 'Cup').tables
  alter(d, 'teams', 0, 'delete')
  assert.deepEqual(d.matches[0].teams, [0, 2])
  assert.deepEqual(report(d, 'Cup').tables, before)
  alter(d, 'teams', 0, 'restore')
  assert.equal(d.teams[0].archived, false)
})
test('Deleting an earlier match keeps the same active match. Empty workspaces stay idle', () => {
  let d = cup()
  schedule(d, 'A', [0, 1])
  schedule(d, 'B', [2, 3])
  d.active = 1
  let active = d.matches[1]
  alter(d, 'matches', 0, 'delete')
  assert.equal(d.matches[d.active], active)
  alter(d, 'matches', 0, 'archive')
  assert.equal(d.active, -1)
  assert.ok(d.output.idle)
  assert.equal(d.bar, false)
  alter(d, 'matches', 0, 'restore')
  assert.equal(d.active, -1)
  d.active = 0
  alter(d, 'matches', 0, 'delete')
  assert.equal(d.matches.length, 0)
  assert.equal(d.active, -1)
})
test('Old matches default to League and fielding is counted when available', () => {
  let d = example(),
    m = d.matches[0]
  const r = report(d, m.title)
  assert.equal(r.standings[0].pool, '')
  assert.equal(r.tables.Fielding.length, 1)
  m.innings[0].balls.find((b) => b.out === 'Caught').fielder = 0
  assert.equal(report(d, m.title).players.get('1:0').catch, 1)
})
