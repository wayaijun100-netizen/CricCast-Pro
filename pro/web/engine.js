const overs = (b, n = 6) => Math.floor(b / n) + '.' + (b % n),
  rate = (r, b, n = 6) => (b ? ((r * n) / b).toFixed(2) : '0.00')
function newInnings(bat = 0, target = 0) {
  return { bat, target, open: [0, 1], first: 0, balls: [], redo: [] }
}
function calc(m, i, teams) {
  let a = teams[m.teams[i.bat]],
    b = teams[m.teams[1 - i.bat]],
    n = m.bpo
  let s = {
    r: 0,
    w: 0,
    l: 0,
    extras: 0,
    bat: a,
    bowl: b,
    batters: a.players.map((p) => ({ ...p, r: 0, b: 0, f: 0, s: 0 })),
    bowlers: b.players.map((p) => ({ ...p, r: 0, b: 0, w: 0, streak: 0 })),
    shots: [],
    x: i.open[0],
    y: i.open[1],
    z: i.first,
    trail: [],
    over: [],
    totals: [],
    fall: [],
    part: 0,
    pb: 0,
    free: false,
    target: i.target,
    events: [],
  }
  const swap = () => {
      ;[s.x, s.y] = [s.y, s.x]
    },
    check = () => {
      s.done =
        s.l >= m.overs * n ||
        s.w >= (m.super ? Math.min(2, a.players.length - 1) : a.players.length - 1) ||
        (!!i.target && s.r >= i.target)
    }
  check()
  for (let d of i.balls) {
    s.events = []
    if (s.done) throw Error('This correction would end the innings before the last ball.')
    if (d.swap) {
      swap()
      continue
    }
    if (d.set) {
      let [x, y, z] = d.set
      if (!s.batters[x] || !s.batters[y] || !s.bowlers[z] || s.batters[x].out || s.batters[y].out || x === y)
        throw Error('Invalid player selection after correction.')
      if (s.newOver || (s.l === 0 && s.trail.length === 0)) {
        s.over = []
        s.newOver = false
      }
      if (![s.x, s.y].includes(x) || ![s.x, s.y].includes(y)) {
        s.part = 0
        s.pb = 0
      }
      ;[s.x, s.y, s.z] = d.set
      continue
    }
    if (d.retire != null) {
      s.batters[s.x].retired = true
      s.x = d.retire
      s.part = s.pb = 0
      continue
    }
    if (d.z != null) s.z = d.z
    let p = s.batters[s.x],
      q = s.bowlers[s.z],
      wd = d.kind === 'Wd',
      nb = d.kind === 'Nb',
      pen = d.kind === 'Pen',
      by = d.kind === 'B' || d.kind === 'Lb' || d.byes,
      leg = !wd && !nb && !pen,
      add = d.r + (wd ? m.wide : nb ? m.nb : 0),
      bat = wd || by || pen ? 0 : d.r
    if (!Number.isInteger(d.r) || d.r < 0 || d.r > 50) throw Error('Invalid runs')
    if (d.shot && bat) s.shots.push({ x: +d.shot[0], y: +d.shot[1], r: bat, name: p.name })
    if (d.out && i.target && s.r + add >= i.target)
      throw Error('The target has been reached. Check runs and dismissal.')
    if (!pen && (!d.out || ['Run out', 'Obstructing', 'Retired out'].includes(d.out))) q.streak = 0
    if (!p || !q || s.x === s.y || p.out || s.batters[s.y]?.out)
      throw Error('Select two available batters and a bowler.')
    if (
      d.out &&
      (((s.free || nb) && !['Run out', 'Obstructing'].includes(d.out)) ||
        (wd && !['Run out', 'Stumped', 'Hit wicket', 'Obstructing'].includes(d.out)))
    )
      throw Error('Dismissal unavailable on this delivery.')
    if (s.newOver) {
      s.over = []
      s.newOver = false
    }
    s.r += add
    s.extras += add - bat
    s.part += add
    p.r += bat
    p.b += +(!wd && !pen)
    p.retired = false
    p.f += +(bat === 4 && !d.run)
    p.s += +(bat === 6 && !d.run)
    q.r += pen ? 0 : add - (by ? d.r : 0)
    q.b += +leg
    s.l += +leg
    s.pb += +leg
    if (nb && m.free) s.free = true
    if (leg) s.free = false
    let label = (d.kind || '') + (d.r || (!d.kind && !d.out) ? d.r : '') + (d.out ? 'W' : '')
    s.over.push(label)
    s.trail.push(label)
    let last = s.totals.length - 1
    if (last < 0 || s.totals[last].l === n) {
      s.totals.push({ l: 0, r: 0, w: 0 })
      last++
    }
    let total = s.totals[last]
    total.r += add
    total.l += +leg
    total.w += +!!d.out
    if (d.out) {
      let end = d.other ? 'y' : 'x',
        gone = s.batters[s[end]]
      gone.out = d.out
      gone.by = q.name
      s.w++
      if (!['Run out', 'Obstructing', 'Retired out'].includes(d.out)) {
        q.w++
        q.streak++
      }
      s.fall.push({ name: gone.name, r: s.r, w: s.w, at: overs(s.l, n), out: gone.out })
      s.part = 0
      s.pb = 0
      s.events.push('Wicket')
      if (q.streak === 3) s.events.push('Hat-trick')
      check()
      if (!s.done) {
        if (d.next == null || !s.batters[d.next] || s.batters[d.next].out || [s.x, s.y].includes(d.next))
          throw Error('Choose another incoming batter.')
        s[end] = d.next
      }
    } else {
      if (bat === 4 && !d.run) s.events.push('Four')
      if (bat === 6 && !d.run) s.events.push('Six')
      if (nb) s.events.push(m.free ? 'Free hit' : 'No ball')
      if (wd) s.events.push('Wide')
      for (let mark of [50, 100, 150, 200]) if (p.r >= mark && p.r - bat < mark) s.events.push(mark + ' runs')
      for (let mark of [50, 100])
        if (s.part >= mark && s.part - add < mark) s.events.push(mark + ' partnership')
    }
    if (!pen && d.r % 2) swap()
    if (leg && s.l % n === 0) {
      swap()
      s.newOver = true
      if (!total.r) s.events.push('Maiden over')
    }
    check()
  }
  s.done = s.done || i.closed
  s.maxWickets = m.super ? Math.min(2, a.players.length - 1) : a.players.length - 1
  s.left = m.overs * n - s.l
  s.need = Math.max(0, i.target - s.r)
  s.crr = rate(s.r, s.l, n)
  s.rrr = rate(s.need, s.left, n)
  s.ov = overs(s.l, n)
  s.p = s.batters[s.x]
  s.u = s.batters[s.y]
  s.q = s.bowlers[s.z]
  s.score = s.r + '/' + s.w
  return s
}
function outcome(s) {
  if (!s.target || !s.done) return ''
  if (!s.need) return s.bat.name + ' won by ' + (s.maxWickets - s.w) + ' wicket(s)'
  if (s.need === 1) return 'Match tied'
  return s.bowl.name + ' won by ' + (s.need - 1) + ' run(s)'
}
function example() {
  const squad = (names, off) =>
    names
      .split(',')
      .map((name, j) => ({
        name,
        no: j + 1,
        role: j < 4 ? 'Batter' : j === 4 ? 'Wicketkeeper' : j < 8 ? 'All-rounder' : 'Bowler',
        photo: j < 2 ? 'sample' + (off + j) : '',
      }))
  const teams = [
    {
      name: 'Violet Vipers',
      code: 'VPR',
      color: '#9e60ff',
      logo: 'viper',
      players: squad(
        'Arjun Malik,Rohan Mehta,Kabir Sen,Ravi Dev,Ishan Gill,Neel Rao,Jay Roy,Dev Patel,Aman Shah,Vir Singh,Adi Sharma',
        0,
      ),
    },
    {
      name: 'Coastal Sharks',
      code: 'SHK',
      color: '#22e6d2',
      logo: 'shark',
      players: squad(
        'Zain Khan,Kai Jordan,Omar Ali,Chris Wood,Aaron Blake,Ray King,Ian James,Anil Kumar,Dan Roy,Ali Shah,Rishi Das',
        2,
      ),
    },
  ]
  let i = newInnings(),
    m = {
      title: 'Apex Premier League',
      venue: 'Central Stadium',
      stage: 'Match 01',
      teams: [0, 1],
      overs: 20,
      bpo: 6,
      pp: 6,
      limit: 4,
      wide: 1,
      nb: 1,
      free: true,
      toss: 0,
      choice: 'Bat',
      innings: [i],
      demo: true,
    }
  for (let j = 0; j < 76; j++) {
    let d = { r: [1, 0, 4, 1, 1, 2, 0, 2, 1, 6, 0, 1, 1, 4, 0, 1, 2, 1][j % 18], z: Math.floor(j / 6) % 4 }
    if ([10, 28, 42].includes(j)) d = { r: 0, z: d.z, out: 'Caught', next: [10, 28, 42].indexOf(j) + 2 }
    if (d.r)
      d.shot = [50 + Math.sin(j * 2.6) * (d.r > 3 ? 44 : 20), 50 + Math.cos(j * 2.6) * (d.r > 3 ? 44 : 20)]
    i.balls.push(d)
  }

  let a = calc(m, i, teams)
  for (let p of teams[0].players) p.photo = ''
  teams[0].players[a.x].photo = 'sample0'
  teams[0].players[a.y].photo = 'sample1'
  return {
    teams,
    matches: [m],
    active: 0,
    keys: {},
    style: {
      theme: 'Neon Strike',
      accent: '#9b53ff',
      secondary: '#50f3df',
      size: 100,
      bottom: 5,
      duration: 3.5,
      cardTime: 10,
      mode: 'Auto',
      sound: false,
      logo: '',
      texture: '',
      banner: '',
      speed: 1,
    },
    bar: true,
    mode: 'Standard',
    bug: false,
    sponsors: [],
    sponsor: false,
    card: '',
    queue: [],
    selected: [0, a.x],
    text: 'Welcome to the match',
    time: 0,
  }
}
if (typeof module !== 'undefined') module.exports = { calc, outcome, newInnings, example, overs, rate }
