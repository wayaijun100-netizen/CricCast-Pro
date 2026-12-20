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

const Cups = require('./web/cups')
function managed(type = 'groups', n = 8, groups = 2, qualify = 2) {
  const d = cup(n + 1),
    c = {
      id: 'T1',
      title: 'Cup',
      venue: 'Ground',
      type,
      capacity: n,
      qualify,
      draw: Array.from({ length: type === 'groups' ? groups : 1 }, () => []),
      withdrawn: [],
      rounds: [],
      points: 3,
      tie: 1,
      overs: 1,
      bpo: 6,
      limit: 1,
      pp: 0,
      wide: 1,
      nb: 1,
      free: true,
    }
  d.cups = [c]
  for (let j = 0; j < n; j++) Cups.addTeam(d, c, j, j % c.draw.length)
  return { c, d }
}
test('Cloned rosters, mixed groups and incremental scheduling preserve identities', () => {
  const { d, c } = managed()
  const old = d.teams[0].players[0].name
  d.teams[c.draw[0][0]].players[0].name = 'Captain'
  assert.equal(d.teams[0].players[0].name, old)
  Cups.mix(c, () => 0.47)
  assert.deepEqual(
    c.draw.map((g) => g.length),
    [4, 4],
  )
  assert.equal(new Set(c.draw.flat()).size, 8)
  d.matches.push(...Cups.schedule(d, c))
  assert.equal(d.matches.length, 12)
  assert.equal(Cups.schedule(d, c).length, 0)
  c.capacity++
  Cups.addTeam(d, c, 8, 0)
  assert.equal(Cups.schedule(d, c).length, 4)
  assert.throws(() => Cups.proposal(d, c), /remaining/)
})
test('Groups carry runs into the final without altering group standings', () => {
  const { d, c } = managed()
  d.matches.push(...Cups.schedule(d, c))
  d.matches.forEach((m) => play(m))
  const before = report(d, c.title),
    p = Cups.proposal(d, c)
  assert.equal(p.name, 'Semifinal')
  assert.deepEqual(p.pairs, [
    [before.standings[0].list[0].id, before.standings[1].list[1].id],
    [before.standings[1].list[0].id, before.standings[0].list[1].id],
  ])
  Cups.approve(d, c, p)
  d.matches.slice(-2).forEach((m) => play(m))
  const final = Cups.proposal(d, c)
  assert.equal(final.name, 'Final')
  Cups.approve(d, c, final)
  play(d.matches.at(-1), 6, 1)
  assert.equal(Cups.proposal(d, c).champion, final.pairs[0][0])
  const r = report(d, c.title)
  assert.equal(r.played.length, 15)
  assert.deepEqual(r.standings, before.standings)
  assert.equal(r.players.get(final.pairs[0][0] + ':0').apps, 5)
  assert.ok(Cups.awards(r)['Most runs'])
})
test('Straight knockout and byes yield one champion and n-1 games', () => {
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 11, 13, 16, 25, 32, 45, 64]) {
    const { d, c } = managed('knockout', n)
    for (let k = 0; k < 7; k++) {
      const p = Cups.proposal(d, c)
      if (p.champion != null) {
        assert.equal(p.champion, d.matches.at(-1).teams[0])
        break
      }
      Cups.approve(d, c, p)
      for (let m of d.matches.filter((m) => m.pending)) play(m)
    }
    assert.equal(d.matches.length, n - 1)
  }
})
test('Walkovers, abandoned games, withdrawal, and index shifts preserve official outcomes', () => {
  const { d, c } = managed('single', 4)
  d.matches.push(...Cups.schedule(d, c))
  const id = c.draw[0][0]
  for (const m of d.matches)
    m.decision = m.teams.includes(id)
      ? { winner: id, reason: 'Walkover' }
      : { winner: null, reason: 'Abandoned' }
  const r = report(d, c.title)
  assert.equal(r.players.size, 0)
  assert.equal(r.standings[0].list[0].pts, 9)
  assert.equal(r.standings[0].list[1].pts, 2)
  assert.equal(r.standings[0].list[0].nrr, 0)
  assert.equal(Cups.proposal(d, c).champion, id)
  c.withdrawn.push(id)
  assert.ok(Cups.proposal(d, c).ties)
  alter(d, 'teams', 0, 'delete')
  assert.equal(c.withdrawn[0], id - 1)
  assert.equal(report(d, c.title).standings[0].list[0].pts, 9)
})
test('Qualifier 2 uses the loser of qualifier 1 and winner of eliminator', () => {
  const { d, c } = managed('playoffs', 5)
  d.matches.push(...Cups.schedule(d, c))
  d.matches.forEach((m) => play(m))
  let p = Cups.proposal(d, c)
  const [[a, b], [x]] = p.pairs
  Cups.approve(d, c, p)
  d.matches.slice(-2).forEach((m) => play(m))
  p = Cups.proposal(d, c)
  assert.deepEqual(p.pairs, [[b, x]])
  Cups.approve(d, c, p)
  play(d.matches.at(-1), 1, 4)
  p = Cups.proposal(d, c)
  assert.equal(p.name, 'Final')
  assert.deepEqual(p.pairs, [[a, x]])
})
test('Double league reverses the fixture and requires all results', () => {
  const { d, c } = managed('double', 5)
  d.matches.push(...Cups.schedule(d, c))
  assert.equal(d.matches.length, 20)
  assert.equal(new Set(d.matches.map((m) => m.teams.join(','))).size, 20)
  assert.equal(Cups.schedule(d, c).length, 0)
  assert.throws(() => Cups.proposal(d, c))
  d.matches.forEach((m) => play(m))
  assert.ok(Cups.proposal(d, c).ties)
})
test('Manual league and direct semifinals handle tied knockout rulings', () => {
  const { d, c } = managed('manual', 4)
  for (let pair of [c.draw[0].slice(0, 2), c.draw[0].slice(2)])
    d.matches.push(Cups.fixture(c, pair, 'League', 'Match'))
  d.matches.forEach((m) => play(m))
  assert.equal(Cups.proposal(d, c).name, 'Final')
  const { d: knockout, c: semi } = managed('semi', 4)
  Cups.approve(knockout, semi, Cups.proposal(knockout, semi))
  const [a, b] = knockout.matches
  play(a, 4, 4)
  play(b)
  assert.throws(() => Cups.proposal(knockout, semi), /winner/)
  a.decision = { winner: a.teams[1], reason: 'Tie-break' }
  assert.deepEqual(Cups.proposal(knockout, semi).pairs, [[a.teams[1], b.teams[0]]])
})

const fixtureInput = ([a, b], overrides = {}) => ({
  a,
  b,
  stage: 'Morning game',
  venue: 'West Oval',
  overs: '10',
  when: '2027-01-12T09:30',
  ...overrides,
})
test('Generated fixtures can change pool, opponents, venue and time without affecting other games', () => {
  const { d, c } = managed()
  d.matches.push(...Cups.schedule(d, c))
  const other = structuredClone(d.matches.slice(1))
  const pair = c.draw[1].slice(0, 2).reverse()
  const game = Cups.saveFixture(d, c, 0, fixtureInput(pair))
  assert.equal(game, d.matches[0])
  assert.deepEqual(d.matches.slice(1), other)
  assert.deepEqual(game.teams, pair)
  assert.equal(game.pool, 'B')
  assert.equal(game.overs, 10)
  assert.equal(game.venue, 'West Oval')
  Cups.saveFixture(d, c, 1, fixtureInput(c.draw[0], { when: '2027-01-12T08:30', stage: 'First game' }))
  const table = report(d, c.title).tables['Upcoming matches']
  assert.deepEqual(table[1].slice(-2), ['West Oval', '2027-01-12 08:30'])
  assert.equal(table[2][0], 'Morning game')
  const live = report(d, c.title).onAirSchedule
  assert.equal(live[2][1], pair.map((id) => d.teams[id].code).join(' vs '))
  assert.equal(table[2][1], pair.map((id) => d.teams[id].name).join(' vs '))
  const all = [...d.matches, ...Cups.schedule(d, c)]
  assert.equal(new Set(all.map((m) => m.stage)).size, all.length)
})
test('Invalid changes leave the schedule intact and live or settled games are locked', () => {
  const { d, c } = managed()
  const [a, b, third] = c.draw[0]
  const input = fixtureInput([a, b])
  const m = Cups.saveFixture(d, c, -1, input)
  c.withdrawn.push(third)
  const snapshot = structuredClone(d.matches)
  for (const invalid of [
    { b: a },
    { b: third },
    { b: c.draw[1][0] },
    { b: 999 },
    { stage: 'Super over' },
    { venue: 'V'.repeat(66) },
    { overs: 0 },
    { overs: 1.5 },
    { when: '2027-02-30T12:00' },
  ]) {
    assert.throws(() => Cups.saveFixture(d, c, 0, { ...input, ...invalid }))
    assert.throws(() => Cups.saveFixture(d, c, -1, { ...input, ...invalid }))
  }
  assert.deepEqual(d.matches, snapshot)
  assert.throws(() => Cups.saveFixture(d, { ...c, id: 'other' }, 0, input))
  for (const flag of [{ archived: true }, { finished: true }, { rounds: [{}] }]) {
    assert.throws(() => Cups.saveFixture(d, { ...c, ...flag }, 0, input))
    assert.throws(() => Cups.saveFixture(d, { ...c, ...flag }, -1, input))
  }
  d.active = 0
  assert.throws(() => Cups.saveFixture(d, c, 0, input))
  d.active = -1
  for (const state of [
    { archived: true },
    { pending: false },
    { startedAt: 1 },
    { decision: { winner: a } },
    { super: true },
    { innings: [{ balls: [{ r: 4 }] }] },
  ]) {
    d.matches[0] = { ...m, ...state }
    assert.throws(() => Cups.saveFixture(d, c, 0, input))
  }
})
test('Custom groups progress with a shortened schedule after every active team has a result', () => {
  const { d, c } = managed()
  c.customSchedule = true
  for (const g of c.draw)
    for (const pair of [g.slice(0, 2), g.slice(2)]) play(Cups.saveFixture(d, c, -1, fixtureInput(pair)))
  const last = d.matches.pop()
  assert.throws(() => Cups.proposal(d, c), /without a game/)
  d.matches.push(last)
  assert.throws(() => Cups.proposal(d, { ...c, customSchedule: false }), /missing games/)
  const p = Cups.proposal(d, c)
  assert.equal(p.name, 'Semifinal')
  Cups.approve(d, c, p)
  assert.throws(() => Cups.saveFixture(d, c, -1, fixtureInput(c.draw[0])))
  assert.throws(() => Cups.saveFixture(d, c, 4, fixtureInput([p.pairs[0][0], p.pairs[1][0]])), /bracket/)
  const reversed = [...p.pairs[0]].reverse()
  const semi = Cups.saveFixture(d, c, 4, fixtureInput(reversed))
  assert.equal(semi.ko, 1)
  assert.equal(semi.round, 'Semifinal')
  assert.deepEqual(semi.teams, reversed)
})
test('Custom knockout seeding preserves byes and blocks re-entry of eliminated teams', () => {
  const { d, c } = managed('knockout', 7)
  const p = Cups.proposal(d, c)
  ;[p.byes[0], p.pairs[0][0]] = [p.pairs[0][0], p.byes[0]]
  Cups.approve(d, c, p)
  d.matches.forEach((m) => play(m))
  const next = Cups.proposal(d, c)
  assert.ok(next.pairs.flat().includes(p.byes[0]))
  next.pairs[0][0] = d.matches[0].teams[1]
  assert.throws(() => Cups.approve(d, c, next), /reached/)
})
test('Custom leagues allow repeat opponents and single or double league champions', () => {
  for (const type of ['single', 'double', 'playoffs', 'manual']) {
    const { d, c } = managed(type, 4)
    if (type !== 'manual') c.customSchedule = true
    const g = c.draw[0]
    for (const pair of [g.slice(0, 2), g.slice(2), g.slice(0, 2)])
      play(Cups.saveFixture(d, c, -1, fixtureInput(pair)))
    const p = Cups.proposal(d, c)
    if (type === 'playoffs') assert.equal(p.name, 'Playoffs')
    else if (type === 'manual') assert.equal(p.name, 'Final')
    else assert.equal(p.champion, g[0])
  }
})

const { squad, teamCode, customSides, newTitle } = require('./web/competition')
test('Blank and partial squad lists keep valid slots and small-sided cricket rules', () => {
  assert.equal(squad().length, 11)
  assert.equal(squad('Theo').length, 11)
  assert.equal(squad('A\nB\nC').length, 3)
  assert.equal(squad('A\nB', 7).length, 7)
  assert.equal(squad('A\n\nB', 8)[1].name, 'Player 2')
  assert.throws(() => squad('', 1))
  assert.throws(() => squad('', 12))
  assert.throws(() => squad('A\nB\nC', 2))
  assert.throws(() => squad('', 2, squad('A\nB\nC')))
})
test('Replacing numbered slots keeps scores, player metadata and tournament statistics', () => {
  const { d, c } = managed('manual', 2)
  const [a, b] = c.draw[0]
  for (const id of [a, b]) d.teams[id].players = squad('', 8)
  const m = Cups.saveFixture(d, c, -1, fixtureInput([a, b], { stage: '', venue: '' }))
  assert.equal(m.stage, 'Match 1')
  assert.equal(m.venue, '')
  play(m)
  const side = d.teams[a]
  side.players[0].photo = 'sample0'
  side.players[0].no = 88
  const before = structuredClone(m)
  side.players = squad('Abhi\n\nDevi', 0, side.players)
  const stats = calc(m, m.innings[0], d.teams)
  assert.equal(stats.maxWickets, 7)
  assert.equal(stats.batters[0].r, 4)
  assert.equal(stats.batters[0].name, 'Abhi')
  assert.equal(side.players[0].photo, 'sample0')
  assert.equal(side.players[0].no, 88)
  assert.equal(side.players[1].temporary, true)
  assert.equal(side.players[2].name, 'Devi')
  assert.equal(report(d, c.title).players.get(a + ':0').r, 4)
  assert.deepEqual(m, before)
})
test('Custom matches can start empty, reuse a saved team and avoid duplicate codes', () => {
  const { ids, added } = customSides([], ['', ''], 11)
  assert.deepEqual(ids, [0, 1])
  assert.notEqual(added[0].code, added[1].code)
  const more = customSides(added, ['team a', 'Team Alpha'], 6)
  assert.deepEqual(more.ids, [0, 2])
  assert.equal(more.added.length, 1)
  assert.equal(more.added[0].players.length, 6)
  assert.equal(new Set([...added, ...more.added].map((t) => t.code)).size, 3)
  assert.throws(() => customSides(added, ['Team B', 'team b'], 11))
  assert.throws(() => customSides(added, ['New', 'new'], 11))
  assert.equal(added.length, 2)
  assert.equal(
    newTitle({ cups: [{ title: 'Match 1' }], matches: [{ title: 'Match 2' }] }, 'Match'),
    'Match 3',
  )
  assert.equal(teamCode([], 'West Coast'), 'WC')
})
test('Empty ground is supported in generated and edited schedules', () => {
  const { d, c } = managed()
  c.venue = ''
  d.matches.push(...Cups.schedule(d, c))
  assert.equal(d.matches.length, 12)
  const m = d.matches[0],
    stage = m.stage
  Cups.saveFixture(d, c, 0, fixtureInput(m.teams, { stage: '', venue: '' }))
  assert.equal(m.stage, stage)
  assert.equal(m.venue, '')
})

test('Padne import keeps the current match and adds the five published fixtures once, without start times', () => {
  const { addPadne, padneEvent } = require('./web/padne')
  const d = example()
  d.cups = []
  const original = structuredClone(d.matches[d.active])
  const cup = addPadne(d, require('./web/competition'), Cups)
  assert.equal(addPadne(d, require('./web/competition'), Cups), cup)
  assert.equal(cup.draw[0].length, 7)
  assert.equal(padneEvent.teams.flatMap((t) => t.players).length, 56)
  assert.deepEqual(d.matches[d.active], original)
  const games = report(d, cup.title).entries
  assert.equal(games.length, 5)
  assert.ok(games.every((m) => m.pending && m.overs === 6 && !m.when))
  assert.deepEqual(
    games[0].teams.map((i) => d.teams[i].name),
    ['ELEVEN STAR PADNE', 'SPU PAYYANUR'],
  )
  assert.equal(games[0].toss, 1)
  assert.equal(games[0].choice, 'Bowl')
  assert.equal(games[4].sourceId, 29022962)
})

test('Padne opens fixtures on an empty or practice desk and preserves edited schedules', () => {
  const { padneStart } = require('./web/padne')
  const d = example()
  d.cups = []
  const start = (view) => padneStart(d, view, require('./web/competition'), Cups)
  const first = start({ page: 'Studio' })
  assert.deepEqual(first, { page: 'Tournaments', hubId: 'padne-2332674', hubTab: 'Fixtures' })
  d.matches[1].stage = 'Revised fixture'
  const resume = { page: 'Teams', teamId: 1 }
  assert.equal(start(resume), resume)
  assert.equal(d.matches.length, 6)
  assert.equal(d.matches[1].stage, 'Revised fixture')
  d.cups[0].archived = true
  assert.equal(start(null), null)
  assert.equal(d.cups[0].archived, true)
})
test('Padne setup never replaces a saved draft or switches the active score', () => {
  const { padneStart } = require('./web/padne')
  for (const draft of [false, true]) {
    const d = example()
    d.cups = []
    d.matches[0].demo = draft
    const active = structuredClone(d.matches[0])
    const view = draft ? { page: 'Matches', editor: 'newMatch' } : { page: 'Studio' }
    assert.equal(padneStart(d, view, require('./web/competition'), Cups), view)
    assert.deepEqual(d.matches[d.active], active)
    assert.equal(d.cups.length, 1)
  }
})

const hero = require('./padne-feed')
const pageFor = (obj) => {
  const raw = '11:' + JSON.stringify(obj)
  return [raw.slice(0, 23), raw.slice(23)]
    .map((x) => 'self.__next_f.push([1,' + JSON.stringify(x) + '])')
    .join('')
}
test('Padne link selection accepts a numeric ID or official ticker and follows only the matching scorecard', () => {
  const { heroId } = require('./web/padne')
  assert.equal(heroId(' https://webticker.cricheroes.com/modern-edge/29044167/?display=1 '), '29044167')
  assert.equal(heroId('29044167'), '29044167')
  for (const x of [
    '123',
    'https://webticker.cricheroes.com.example.com/modern-edge/29044167/',
    'https://example.com/29044167',
    '29044167/../',
  ])
    assert.equal(heroId(x), undefined)
  const html = '<a href="/scorecard/29044167/a&amp;b/a-v-b/live">game</a>'
  assert.equal(hero.pathFor(html, '29044167'), '/scorecard/29044167/a&b/a-v-b/scorecard')
  assert.equal(hero.pathFor(html, '29044162'), undefined)
})
test('CricHeroes chase tracks innings, actual lineups, strike, bowling and boundaries, then clears active players at full time', () => {
  const first = { inning: 1, total_run: 80, total_wicket: 2, overs_played: '5.0' }
  const second = { inning: 2, total_run: 46, total_wicket: 4, overs_played: '3.2' }
  const game = {
    match_id: 29044167,
    tournament_id: 2332674,
    current_inning: 2,
    status: 'live',
    overs: 5,
    team_b: { id: 9, name: 'First', innings: [first] },
    team_a: { id: 11, name: 'Chasing', innings: [second] },
    batsmen: {
      sb: { player_id: 3, name: 'Bavith', inning: 2, runs: 7, balls: 3, '6s': 1 },
      nsb: { player_id: 4, name: 'Midhun n', inning: 2, runs: 1, balls: 2 },
    },
    bowlers: { sb: { player_id: 8, name: 'Rashi', inning: 2, overs: 0.2, runs: 8 } },
    recent_over: '1 W | 0wd 0wd 0 6 ',
    match_summary: { target: '81', required_run: 35, required_ball: 10, rrr: '21.00' },
    commentary: [{ ball_id: 5, inning: 2, run: 6, is_boundry: 1 }],
  }
  const cards = [
    {
      inning: first,
      team_id: 9,
      batting: [{ name: 'A (c)', player_id: 1 }],
      to_be_bat: [{ name: 'B', player_id: 2 }],
    },
    { inning: second, team_id: 11, batting: [game.batsmen.sb, game.batsmen.nsb], bowling: [game.bowlers.sb] },
  ]
  const html = pageFor({ miniScorecard: { data: game }, scoreCardData: cards })
  const g = hero.parse(html, '29044167')
  assert.deepEqual(
    [g.s.bat.name, g.s.score, g.s.ov, g.s.target, g.s.need, g.s.left, g.s.rrr],
    ['Chasing', '46/4', '3.2', 81, 35, 10, '21.00'],
  )
  assert.deepEqual([g.s.p.name, g.s.u.name, g.s.q.b, g.event], ['Bavith', 'Midhun n', 2, 'Six'])
  assert.deepEqual(g.s.over, ['Wd', 'Wd', '0', '6'])
  assert.equal(g.s.bowl.players.length, 2)
  assert.equal(g.profiles.find((x) => x.bowl).teamId, 9)
  assert.throws(() => hero.parse(html, '29044168'))
  assert.throws(() =>
    hero.parse(pageFor({ miniScorecard: { data: { ...game, tournament_id: 1 } } }), '29044167'),
  )
  const end = hero.parse(
    pageFor({
      summaryData: {
        data: {
          ...game,
          batsmen: null,
          bowlers: null,
          status: 'past',
          match_summary: { summary: 'First won' },
        },
      },
      scoreCardData: cards,
    }),
    '29044167',
  )
  assert.equal(end.result, 'First won')
  assert.equal(end.s.noStrike, true)
  assert.equal(end.s.p, null)
})
test('Published squads keep duplicate names with separate player IDs and ignore unknown photo hosts', () => {
  const teams = hero.parseSquads(
    pageFor({
      teamResponse: {
        data: [
          {
            team_id: 3,
            team_name: 'A',
            players: [
              { player_id: 5, player_name: 'Jamshi', profile_photo: 'https://invalid.example/a.png' },
              {
                player_id: 6,
                player_name: 'Jamshi',
                profile_photo: 'https://media.cricheroes.in/user_profile/name.jpg',
              },
            ],
          },
        ],
      },
    }),
  )
  assert.deepEqual(
    teams[0].players.map((x) => x.id),
    [5, 6],
  )
  assert.equal(teams[0].players[0].photo, '')
  assert.ok(teams[0].players[1].photo)
  const saved = require('./padne-squads.json')
  assert.equal(saved.length, 14)
  assert.equal(saved.flatMap((t) => t.players).length, 123)
})

const Matchday = require('./web/matchday')
const source = require('./padne-day')
const catalog = {
  past: require('./padne-results.json'),
  teams: require('./padne-squads.json'),
  live: [],
  upcoming: [],
}
test('Bundled results contain both innings, the official winner and a player card for each match', () => {
  assert.equal(new Set(catalog.past.map((g) => g.id)).size, 11)
  for (const g of catalog.past) {
    assert.equal(g.innings.length, 2)
    for (const [i, inn] of g.innings.entries()) {
      assert.equal(inn.score, g.teams.find((t) => t.id === inn.teamId).score)
      assert.ok(Matchday.scene(catalog, 'lineup:' + g.id + ':' + i).people.length >= 9)
      for (const k of ['bat', 'bowl'])
        assert.ok(Matchday.scene(catalog, k + ':' + g.id + ':' + i).rows.length)
    }
    assert.equal(Matchday.scene(catalog, 'result:' + g.id).result, g.result)
    assert.equal(Matchday.scene(catalog, 'player:' + g.id + ':' + g.award.id).subtitle, 'Player of the match')
    assert.equal(
      g.teams.some((t) => t.name === g.winner),
      true,
    )
  }
  assert.equal(Matchday.scene(catalog, 'result:000000'), undefined)
  assert.equal(Matchday.scene(catalog, 'results:1').rows.length, 5)
  assert.equal(Matchday.scene(catalog, 'results:0').rows.length, 6)
})
test('Tournament totals use scorecards and preserve the source', () => {
  const original = JSON.stringify(catalog)
  const a = Matchday.leaders(catalog, 'runs'),
    b = Matchday.leaders(catalog, 'wickets')
  assert.equal(a.rows[0][2], 155)
  assert.equal(b.rows[0][2], 8)
  assert.equal(
    Matchday.leaders(catalog, 'teams').rows.reduce((a, r) => a + r[2], 0),
    11,
  )
  assert.equal(JSON.stringify(catalog), original)
})
test('Read only listings use Padne IDs, accept empty pages and never switch by time', () => {
  const m = {
    match_id: 29051841,
    tournament_id: 2332674,
    status: 'upcoming',
    match_start_time: '2026-12-19T20:35:00Z',
    team_a: 'A',
    team_b: 'B',
    team_a_id: 7,
    team_b_id: 9,
  }
  const html = pageFor({ matches: { status: true, data: [m, { ...m, tournament_id: 42 }] } })
  const upcoming = source.listings(html, 'upcoming')
  assert.equal(upcoming.length, 1)
  assert.equal(upcoming[0].date, '2026-12-20')
  assert.ok(!Object.hasOwn(upcoming[0], 'time'))
  assert.equal(Matchday.scene({ ...catalog, upcoming }, 'intro:29051841').title, 'Up next')
  assert.equal(Matchday.scene({ ...catalog, upcoming }, 'result:29051841'), undefined)
  assert.deepEqual(source.listings(pageFor({ matches: { status: false, data: {} } }), 'live'), [])
  assert.throws(() => source.listings('<html></html>', 'past'))
})
test('A closed feed stays transparent until a display selection is made', () => {
  assert.equal(Matchday.scene(catalog, ''), undefined)
  assert.equal(Matchday.scene(catalog, 'squad:15435433:0'), undefined)
  assert.equal(Matchday.scene(catalog, 'squad:15418508:0').people.length, 11)
})

test('Broadcast insight data is scoped to the active innings, including extras and last completed over', () => {
  const first = { inning: 1, total_run: 80, total_wicket: 2, overs_played: 5 }
  const current = { inning: 2, total_run: 50, total_wicket: 4, overs_played: 3.5 }
  const m = {
    match_id: 29044167,
    tournament_id: 2332674,
    current_inning: 2,
    overs: 5,
    status: 'live',
    team_a: { id: 1, name: 'First', innings: [first] },
    team_b: { id: 2, name: 'Chase', innings: [current] },
    toss_details: 'Toss: First opt to bat',
    recent_over: '1 | 0wd 6 0 1',
    match_summary: { target: 81, required_run: 31, required_ball: 7, rrr: 26.57 },
    commentary_with_over_summary: [
      { match_over_summary: {} },
      { match_over_summary: { inning: 1, over: 5, run: 21 } },
      { match_over_summary: { inning: 2, over: 3, run: 10, wicket: 1, bowler1_name: 'Bowler' } },
    ],
    batsmen: { sb: { inning: 2, name: 'A' }, nsb: { inning: 2, name: 'B' } },
    current_partnership_data: {
      runs: 13,
      balls: 7,
      player_a_name: 'A',
      player_b_name: 'B',
      player_a_runs: 10,
      player_a_balls: 7,
      player_b_runs: 0,
      player_b_balls: 0,
    },
  }
  const card = {
    inning: current,
    team_id: 2,
    batting: [{ player_id: 4, name: 'C', runs: 22, balls: 8, '4s': 1, '6s': 3 }],
    bowling: [{ name: 'Bowler', player_id: 8, overs: '0.5', runs: 7, wickets: 1, '0s': 2 }],
    extras: {
      total: 4,
      data: [
        { type_code: 'WD', extra_type_run: 1, extra_run: 2 },
        { type_code: 'NB', extra_type_run: 1 },
      ],
    },
    fall_of_wicket: {
      data: [{ dismiss_player_name: 'C', dismiss_player_id: 4, wicket: 4, run: 37, over: 2.5 }],
    },
  }
  const scenes = (cards) =>
    Matchday.liveScenes(hero.parse(pageFor({ miniScorecard: { data: m }, scoreCardData: cards }), '29044167'))
  const x = scenes([card])
  assert.equal(x.Toss.title, 'First opt to bat')
  assert.equal(x['Run rate'].title, 'Target 81')
  assert.deepEqual(x['Run rate'].rows.slice(0, 2), [
    ['Need', 31],
    ['Balls', 7],
  ])
  assert.deepEqual(x['Last over'].rows, [
    ['Runs', 10],
    ['Wickets', 1],
  ])
  assert.deepEqual(x['This over'].over, ['Wd', '6', '0', '1'])
  assert.deepEqual(x['Fall of wickets'].rows, [['C', '37/4', '2.5']])
  assert.equal(x['Last wicket'].rows[0][1], 22)
  assert.deepEqual(x.Extras.rows.slice(0, 2), [
    ['Wides', 3],
    ['No balls', 1],
  ])
  assert.equal(x.Boundaries.rows[2][1], 22)
  assert.equal(x['Bowling analysis'].rows[0][1], 2)
  assert.deepEqual(x.Partnership.rows, [
    ['A', '10 (7)'],
    ['B', '0 (0)'],
  ])
  const thin = scenes([])
  assert.equal(thin['Team comparison'].rows[1][1], '50/4')
  for (const k of ['Last wicket', 'Extras', 'Bowling analysis', 'Batting card']) assert.ok(!thin[k])
})
test('Cup rankings and match comparisons are calculated from finished innings only', () => {
  const show = (k) => Matchday.scene(catalog, k)
  assert.deepEqual(
    show('stats:all').rows.map((x) => x[1]),
    [1585, 81, 80, 154],
  )
  assert.deepEqual(
    show('compare:29051839').rows.map((x) => x.slice(1)),
    [
      [69, 62],
      [3, 2],
      [2, 5],
      [9, 4],
      [0, 8],
      [6, 5],
    ],
  )
  assert.equal(show('extras:29051839:1').rows[0][1], 8)
  assert.equal(show('fall:29051839:1').rows.length, 2)
  assert.equal(show('toss:29051839').title, 'TOWN MADAKKARA opt to bat')
  assert.equal(show('leaders:dots').rows[0][2], 13)
  assert.equal(show('leaders:fours').rows[0][2], 10)
  assert.equal(show('leaders:high').rows[0][3], 72)
  assert.deepEqual(show('leaders:best').rows[0].slice(3, 5), [4, 7])
  assert.equal(show('leaders:totals').rows[0][2], '112/7')
  for (const key of ['compare:123456', 'extras:29051839:9', 'leaders:unknown', 'fall:29051839:6'])
    assert.equal(show(key), undefined)
  assert.equal(Matchday.scene({ ...catalog, past: [] }, 'stats:all'), undefined)
  for (const g of catalog.past)
    for (const inn of g.innings) {
      assert.equal(inn.extras.total, inn.extras.WD + inn.extras.NB + inn.extras.B + inn.extras.LB)
      assert.equal(inn.fall.length, +inn.score.split('/')[1])
    }
})

test('The Current tab has a manual card for every published player, without invented figures', () => {
  for (const t of catalog.teams) {
    for (const p of t.players) {
      const card = Matchday.scene(catalog, 'member:' + t.id + ':' + p.id)
      assert.equal(card.person.id, p.id)
      assert.equal(card.team.id, t.id)
      assert.equal(card.club, t.name)
      assert.equal(card.subtitle, card.rows.length ? 'Cup totals' : 'Squad member')
    }
  }
  const empty = { ...catalog, past: [] },
    t = catalog.teams[0],
    p = t.players[0]
  assert.deepEqual(Matchday.scene(empty, 'member:' + t.id + ':' + p.id).rows, [])
  assert.equal(Matchday.scene(catalog, 'member:15435433:' + p.id), undefined)
  assert.equal(Matchday.scene(catalog, 'member:' + t.id + ':0'), undefined)
})
test('Every replay scorebar identifies the game as final and follows actual innings order', () => {
  for (const g of catalog.past) {
    const bar = Matchday.scene(catalog, 'finalbar:' + g.id)
    assert.equal(bar.kind, 'finalbar')
    assert.match(bar.s.feedLine, /^FINAL/)
    assert.equal(bar.s.bat.id, g.innings[1].teamId)
    assert.equal(bar.s.p.r, g.innings[0].score)
    assert.equal(bar.s.u.r, g.innings[1].score)
    assert.equal(bar.s.noStrike, true)
  }
  assert.equal(Matchday.scene(catalog, 'finalbar:99999'), undefined)
})
test('Position control preserves the native frame and only offsets the scorebar', () => {
  const style = { size: 100, bottom: 5, mode: 'Standard' }
  assert.deepEqual(Matchday.place(style), { scoreX: 0, scoreY: 0 })
  assert.deepEqual(Matchday.place(style, -55, -521), { scoreX: -55, scoreY: -521 })
  assert.deepEqual(Matchday.place(style, 9999, -9999), { scoreX: 136, scoreY: -836 })
  assert.deepEqual(Matchday.place(style, -9999, 9999), { scoreX: -136, scoreY: 14 })
  assert.deepEqual(style, { size: 100, bottom: 5, mode: 'Standard' })
  assert.ok(Matchday.bounds({ ...style, mode: 'Compact' }).right > 136)
})
test('The live interval includes network time, avoids overlaps and backs off on errors', () => {
  const game = { status: 'live' }
  assert.equal(hero.nextCheck(game, 0, 350), 1650)
  assert.equal(hero.nextCheck(game, 0, 4100), 500)
  assert.equal(hero.nextCheck(game, 1, 100), 4000)
  assert.equal(hero.nextCheck(game, 5, 100), 30000)
  assert.equal(hero.nextCheck({ ended: true }, 0, 0), 60000)
})
test('The combined batting card follows innings changes and suppresses missing batters', () => {
  const a = { id: 11, name: 'A' },
    b = { id: 22, name: 'B' }
  const score = (innings) => ({ inning: innings, total_run: 10, total_wicket: 0, overs_played: 1 })
  const data = {
    tournament_id: 2332674,
    match_id: 29044167,
    status: 'live',
    team_a: { ...a, innings: [score(1)] },
    team_b: { ...b, innings: [score(2)] },
  }
  const get = (inning, batting) =>
    hero.parse(
      pageFor({ miniScorecard: { data: { ...data, current_inning: inning, batsmen: batting } } }),
      '29044167',
    )
  const batters = { sb: { name: 'First', inning: 1 }, nsb: { name: 'Second', inning: 1 } }
  const first = get(1, batters),
    second = get(2, batters)
  assert.deepEqual(first.teamOrder, second.teamOrder)
  assert.notEqual(first.s.bat.id, second.s.bat.id)
  assert.deepEqual(
    Matchday.liveScenes(first)['Batting pair'].people.map((p) => p.name),
    ['First', 'Second'],
  )
  assert.ok(!Matchday.liveScenes(second)['Batting pair'])
  assert.ok(!Matchday.liveScenes(get(1, { sb: batters.sb }))['Batting pair'])
})
test('Scorebar pairs both team codes and full names with the current innings roles', () => {
  const source = require('node:fs').readFileSync(require.resolve('./web/art.js'), 'utf8')
  const render = require('node:vm').runInNewContext(source + '\nscorebar', { overs })
  const { s } = Matchday.scene(catalog, 'finalbar:' + catalog.past[0].id)
  const first = { ...s.bat, name: 'Stars & Strikers', code: 'S&S' }
  const second = { ...s.bowl, name: 'Padne <XI>', code: 'PDN' }
  for (const mode of ['Standard', 'Compact']) {
    for (const swap of [false, true]) {
      const [bat, bowl] = swap ? [second, first] : [first, second]
      const html = render({ mode, style: { size: 100, bottom: 5 }, m: { bpo: 6 }, s: { ...s, bat, bowl } })
      const ribbon = (side) => html.split(`class="teamRibbon ${side}"`)[1].split('</div></div></div>')[0]
      const a = ribbon('bat'),
        b = ribbon('bowl')
      assert.match(a, mode === 'Compact' ? />Bat</ : />Batting</)
      assert.match(b, mode === 'Compact' ? />Bowl</ : />Bowling</)
      assert.match(swap ? b : a, />S&amp;S<.*>Stars &amp; Strikers/)
      assert.match(swap ? a : b, />PDN<.*>Padne &lt;XI&gt;/)
      assert.match(html, /FINAL/)
    }
  }
})

// Replay the same wire format as an organizer page, without a network or wall-clock wait.
function effectFixture(t) {
  t.mock.timers.enable({ apis: ['Date'], now: 1700000000000 })
  const state = {
    hero: { id: '29044167', sourcePath: '/test', effects: true, clear: 0 },
    teams: [],
    style: { duration: 3.5 },
  }
  let page
  const feed = hero.createFeed(
    undefined,
    async () => page,
    () => [],
  )
  const read = () => feed(state).game?.queue[0]
  const send = async (id, ov, runs, wickets, event = '', options = {}) => {
    t.mock.timers.tick(options.elapsed || 2100)
    const inning = options.inning || 1
    const line = { inning, total_run: runs, total_wicket: wickets, overs_played: ov }
    const data = {
      match_id: +state.hero.id,
      tournament_id: 2332674,
      current_inning: inning,
      status: options.status || 'live',
      overs: 5,
      team_a: { id: 11, name: 'First', innings: inning === 1 ? [line] : [] },
      team_b: { id: 12, name: 'Second', innings: inning === 2 ? [line] : [] },
      commentary: [
        {
          inning,
          ball_id: id,
          ball: ov,
          run: event === 'Six' ? 6 : event === 'Four' ? 4 : 0,
          is_boundry: +['Four', 'Six'].includes(event),
          is_out: +(event === 'Wicket'),
          extra_type_code: options.extra || '',
        },
      ],
    }
    page = pageFor({ miniScorecard: { data } })
    read()
    await new Promise(setImmediate)
    return read()
  }
  return { send, read, state }
}
test('A cached rollback, repeated snapshot or new commentary ID cannot replay a scoring delivery', async (t) => {
  const { send, read } = effectFixture(t)
  assert.equal(await send(8, '1.2', 12, 0, 'Four'), undefined)
  for (const [id, ov, runs, wickets, event] of [
    [9, '1.3', 18, 0, 'Six'],
    [11, '1.4', 22, 0, 'Four'],
    [13, '1.5', 22, 1, 'Wicket'],
  ]) {
    const active = await send(id, ov, runs, wickets, event)
    assert.equal(active.name, event)
    assert.equal(active.end - active.at, 3500)
    assert.deepEqual(read(), active)
    assert.deepEqual(await send(id, ov, runs, wickets, event), active)
    assert.equal(await send(8, '1.2', 12, 0, 'Four'), undefined)
    assert.equal(await send(id, ov, runs, wickets, event), undefined)
    assert.equal(await send(id + 1, ov, runs, wickets, event), undefined)
  }
})
test('Successive real boundaries and wickets each fire, including scoring extras', async (t) => {
  const { send } = effectFixture(t)
  await send(1, '0.1', 0, 0)
  const balls = [
    [2, '0.2', 6, 0, 'Six'],
    [3, '0.3', 12, 0, 'Six'],
    [4, '0.4', 16, 0, 'Four'],
    [5, '0.5', 20, 0, 'Four'],
    [6, '1.0', 20, 1, 'Wicket'],
    [7, '1.1', 20, 2, 'Wicket'],
    [8, '1.1', 25, 2, 'Four', { extra: 'NB' }],
    [9, '1.1', 26, 3, 'Wicket', { extra: 'WD' }],
  ]
  for (const ball of balls) {
    const e = await send(...ball)
    assert.equal(e.name, ball[4])
    assert.equal(e.at, Date.now())
  }
})
test('Clearing, disabling effects, innings changes and stale reconnects never queue a replay', async (t) => {
  const { send, read, state } = effectFixture(t)
  await send(1, '0.1', 0, 0)
  assert.equal((await send(2, '0.2', 4, 0, 'Four')).name, 'Four')
  state.hero.clear = Date.now()
  assert.equal(read(), undefined)
  state.hero.effects = false
  assert.equal(await send(3, '0.3', 10, 0, 'Six'), undefined)
  state.hero.effects = true
  assert.equal(await send(3, '0.3', 10, 0, 'Six'), undefined)
  state.hero.hidden = true
  assert.equal(await send(4, '0.4', 10, 1, 'Wicket'), undefined)
  state.hero.hidden = false
  assert.equal(await send(5, '0.5', 16, 1, 'Six', { elapsed: 46000 }), undefined)
  assert.equal((await send(6, '1.0', 20, 1, 'Four')).name, 'Four')
  assert.equal(await send(1, '0.1', 6, 0, 'Six', { inning: 2 }), undefined)
  assert.equal((await send(2, '0.2', 12, 0, 'Six', { inning: 2 })).name, 'Six')
  assert.equal(await send(3, '0.3', 12, 1, 'Wicket', { inning: 2, status: 'past' }), undefined)
})
