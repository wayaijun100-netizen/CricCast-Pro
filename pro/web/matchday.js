// Read-only projections of organizer data, shared by the studio and overlay server.
const Matchday = (() => {
  const codes = [
    'SPU',
    'ESP',
    'TMD',
    'MLH',
    'ASP',
    'SUD',
    'UPD',
    'BBO',
    'SAL',
    'MGP',
    'THK',
    'KPY',
    'EWE',
    'TPD',
  ]
  const ids = [
    15418483, 15418487, 15418489, 15418494, 15418500, 15418508, 15418517, 15435380, 15435386, 15435394,
    15435404, 15435417, 15435433, 15435438,
  ]
  const palette = ['#26affa', '#ad68ff', '#ff667e', '#0ad8cb', '#ffc343', '#438bff', '#4fe191']
  const title = 'Star of Padne  ·  Thanveer Ali Memorial Cup'
  const themes = {
    'Neon Strike': ['#9855ff', '#40f4d4'],
    'Titan Gold': ['#b58225', '#ffdd62'],
    'Hyper Arena': ['#1260d4', '#5af4ff'],
  }
  const clean = (s) =>
    String(s || '')
      .replace(/\s+\((?:c|wk|c & wk)\)$/i, '')
      .trim()
  function team(t, branding = []) {
    const j = ids.indexOf(t.id)
    const local = branding.find((x) => x.sourceId === t.id)
    const code =
      local?.code ||
      codes[j] ||
      t.name
        .split(/\s+/)
        .map((x) => x[0])
        .join('')
        .slice(0, 3)
        .toUpperCase() ||
      'TBC'
    return {
      id: t.id,
      name: t.name,
      code,
      logo: local?.logo,
      color: local?.color || palette[Math.abs(t.id || 0) % palette.length],
    }
  }
  const ov = (b) => Math.floor(b / 6) + '.' + (b % 6)
  const rate = (r, b, n) => (b ? ((r * n) / b).toFixed(2) : '—')
  function records(games) {
    const players = new Map(),
      clubs = new Map()
    for (const g of games) {
      for (const t of g.teams) {
        const c = clubs.get(t.id) || { ...t, games: 0, wins: 0 }
        c.games++
        if (g.winner && g.winner.toUpperCase() === t.name.toUpperCase()) c.wins++
        clubs.set(t.id, c)
      }
      for (const inn of g.innings || []) {
        for (const bowl of [false, true]) {
          const side = g.teams.find((t) => (t.id === inn.teamId) !== bowl)
          if (!side) continue
          for (const row of bowl ? inn.bowling : inn.batting) {
            if (!row.id) continue
            const p = players.get(row.id) || {
              id: row.id,
              name: clean(row.name),
              team: side,
              r: 0,
              b: 0,
              f: 0,
              s: 0,
              w: 0,
              dots: 0,
              runs: 0,
              balls: 0,
              bat: false,
              bowl: false,
            }
            if (bowl) {
              p.w += row.w
              p.dots += row.dots || 0
              p.runs += row.r
              p.balls += row.b
              p.bowl = true
            } else {
              p.r += row.r
              p.b += row.b
              p.f += row.f
              p.s += row.s
              p.bat = true
            }
            players.set(p.id, p)
          }
        }
      }
    }
    return { players, clubs }
  }
  const labels = {
    runs: 'Most runs',
    wickets: 'Most wickets',
    sixes: 'Most sixes',
    fours: 'Most fours',
    dots: 'Most dot balls',
    high: 'Highest scores',
    best: 'Best bowling',
    totals: 'Team totals',
    teams: 'Team results',
  }
  function leaders(day, kind, logos) {
    const { players, clubs } = records(day.past)
    const code = (t) => team(t, logos).code
    const list = [...players.values()]
    const sub = day.past.filter((g) => g.innings?.length).length + ' completed scorecards'
    const table = { kind: 'rankings', title: labels[kind], subtitle: 'Star of Padne  /  ' + sub }
    if (kind === 'teams')
      return {
        ...table,
        head: ['Team', 'Played', 'Won'],
        rows: [...clubs.values()]
          .sort((a, b) => b.wins - a.wins || a.games - b.games || a.name.localeCompare(b.name))
          .map((t) => [t.name, t.games, t.wins]),
      }
    if (kind === 'wickets')
      return {
        ...table,
        head: ['Bowler', 'Team', 'W', 'Ov', 'Econ'],
        rows: list
          .filter((p) => p.w)
          .sort((a, b) => b.w - a.w || a.runs - b.runs)
          .map((p) => [p.name, code(p.team), p.w, ov(p.balls), rate(p.runs, p.balls, 6)]),
      }
    if (kind === 'dots')
      return {
        ...table,
        head: ['Bowler', 'Team', 'Dots', 'Ov', 'W'],
        rows: list
          .filter((p) => p.dots)
          .sort((a, b) => b.dots - a.dots || a.balls - b.balls)
          .map((p) => [p.name, code(p.team), p.dots, ov(p.balls), p.w]),
      }
    if (['high', 'best', 'totals'].includes(kind)) {
      const bowl = kind === 'best',
        totals = kind === 'totals'
      const rows = day.past.flatMap((g) =>
        (g.innings || []).flatMap((inn) => {
          const side = g.teams.find((t) => (t.id === inn.teamId) !== bowl),
            other = g.teams.find((t) => t !== side)
          if (!side || !other) return []
          if (totals) return [[side.name, code(other), inn.score, inn.ov]]
          return (bowl ? inn.bowling : inn.batting).map((p) => [
            clean(p.name),
            code(side),
            code(other),
            ...(bowl ? [p.w, p.r, ov(p.b)] : [p.r, p.b, rate(p.r, p.b, 100)]),
          ])
        }),
      )
      return {
        ...table,
        head: totals
          ? ['Team', 'Against', 'Score', 'Overs']
          : bowl
            ? ['Bowler', 'Team', 'Vs', 'W', 'R', 'Ov']
            : ['Batter', 'Team', 'Vs', 'R', 'B', 'SR'],
        rows: rows.sort((a, b) => (totals ? parseInt(b[2]) - parseInt(a[2]) : b[3] - a[3] || a[4] - b[4])),
      }
    }
    const six = kind === 'sixes' || kind === 'fours',
      metric = kind === 'fours' ? 'f' : 's'
    return {
      ...table,
      head: ['Batter', 'Team', six ? (metric === 's' ? '6s' : '4s') : 'Runs', six ? 'Runs' : 'Balls', 'SR'],
      rows: list
        .filter((p) => (six ? p[metric] : p.bat))
        .sort((a, b) => (six ? b[metric] - a[metric] || b.r - a.r : b.r - a.r || a.b - b.b))
        .map((p) => [p.name, code(p.team), six ? p[metric] : p.r, six ? p.r : p.b, rate(p.r, p.b, 100)]),
    }
  }
  function figures(p) {
    const rows = []
    if (p.bat) rows.push(['Runs', p.r], ['Balls', p.b])
    if (p.bat && !p.bowl) rows.push(['4s', p.f], ['6s', p.s], ['SR', rate(p.r, p.b, 100)])
    if (p.bowl) rows.push(['Wickets', p.w], ['Conceded', p.runs], ['Overs', ov(p.balls)])
    if (p.bowl && !p.bat) rows.push(['Economy', rate(p.runs, p.balls, 6)])
    return rows
  }
  function scoreTable(g, i, bowl) {
    const inn = g.innings?.[i]
    if (!inn) return
    const side = g.teams.find((t) => (t.id === inn.teamId) !== bowl)
    if (!side) return
    return {
      kind: 'figuresBoard',
      title: bowl ? 'Bowling card' : 'Batting card',
      subtitle: side.name + '  /  Innings ' + (i + 1) + '  /  ' + inn.score + '  ·  ' + inn.ov + ' OV',
      head: bowl ? ['Bowler', 'O', 'R', 'W', 'Econ'] : ['Batter', 'Status', 'R', 'B', '4', '6', 'SR'],
      rows: bowl
        ? inn.bowling.map((p) => [p.name, ov(p.b), p.r, p.w, rate(p.r, p.b, 6)])
        : inn.batting.map((p) => [p.name, p.out || 'Not out', p.r, p.b, p.f, p.s, rate(p.r, p.b, 100)]),
    }
  }
  const ribbon = (subtitle, title, rows = [], over = []) => ({ kind: 'insight', subtitle, title, rows, over })
  function toss(g) {
    const t = g.facts?.toss
    return t && t !== '-'
      ? ribbon(
          'Toss decision',
          t,
          g.overs || g.m?.overs ? [['Format', (g.overs || g.m.overs) + ' overs']] : [],
        )
      : undefined
  }
  function extras(name, x) {
    if (!x) return
    const rows = [
      ['Wides', x.WD],
      ['No balls', x.NB],
      ['Byes', x.B],
      ['Leg byes', x.LB],
    ]
    const rest = x.total - x.WD - x.NB - x.B - x.LB
    if (rest > 0) rows.push(['Other', rest])
    return ribbon(name + '  /  Extras', x.total + (x.total === 1 ? ' extra run' : ' extra runs'), rows)
  }
  function wickets(name, fall) {
    if (!fall?.length) return
    return {
      kind: 'figuresBoard',
      title: 'Fall of wickets',
      subtitle: name,
      head: ['Batter', 'Score', 'Over'],
      rows: fall.map((p) => [p.name, p.score, p.ov]),
    }
  }
  const sum = (rows, k) => rows.reduce((a, p) => a + p[k], 0)
  function liveScenes(g) {
    const s = g.s,
      t = s.bat.name,
      line = t + '  /  ' + s.score + '  ·  ' + s.ov + ' ov'
    const last = s.fall.at(-1),
      out = last && s.batters.find((p) => p.id === last.id)
    const four = sum(s.batters, 'f'),
      six = sum(s.batters, 's')
    const o = s.previous
    const chasing = s.target && !g.ended && s.need && s.left
    const scenes = {
      'Player card': !!g.profiles.length,
      'Batting pair': s.p &&
        s.u &&
        !g.ended && {
          kind: 'pair',
          title: 'Current batters',
          subtitle: line,
          people: [s.p, s.u],
        },
      Striker: !!s.p,
      'Non-striker': !!s.u,
      Bowler: !!s.q,
      'Match intro': true,
      'Team comparison': g.totals.length > 0 && {
        kind: 'figuresBoard',
        title: 'Innings summary',
        subtitle: g.m.stage,
        head: ['Team', 'Score', 'Overs', 'Run rate'],
        rows: g.totals.map((a) => [a.bat.name, a.score, a.ov, a.crr]),
      },
      'Playing XI': !!s.bat.players.length,
      'Opposition XI': !!s.bowl.players.length,
      'Batting card': !!s.batters.length,
      'Bowling card': !!s.bowlers.length,
      'Match result':
        g.ended &&
        (g.totals.length === 2
          ? {
              kind: 'matchup',
              title: 'Match result',
              subtitle: g.m.stage + '  /  Star of Padne',
              teams: g.totals.map((a) => ({
                ...(a.teamId === s.bat.id ? s.bat : s.bowl),
                score: a.score,
                ov: a.ov,
              })),
              result: g.result,
              award: g.award,
            }
          : true),
      Partnership:
        !s.p || !s.u
          ? false
          : !s.stand
            ? true
            : ribbon(
                'Partnership  /  ' + t,
                s.part + ' runs · ' + s.pb + ' balls',
                s.stand.map((p) => [clean(p.name), p.r + ' (' + p.b + ')']),
              ),
      'Run rate': chasing
        ? ribbon(line, 'Target ' + s.target, [
            ['Need', s.need],
            ['Balls', s.left],
            ['Required RR', s.rrr],
            ['Current RR', s.crr],
          ])
        : s.l &&
          ribbon(line, 'Run rate', [
            ['Current RR', s.crr],
            ...(s.projected && !g.ended ? [['Projected', s.projected]] : []),
            ['Balls faced', s.l],
          ]),
      'This over': !g.ended && s.over.length && ribbon(line, s.q?.name || 'Recent balls', [], s.over),
      'Last over':
        o &&
        ribbon('Over ' + o.ov + '  /  ' + s.bowl.name, o.bowler || 'Over summary', [
          ['Runs', o.r],
          ['Wickets', o.w],
        ]),
      'Last wicket':
        last &&
        ribbon('Last wicket  /  ' + t, last.name, [
          ...(out
            ? [
                ['Runs', out.r],
                ['Balls', out.b],
              ]
            : []),
          ['Score', last.score],
          ['Over', last.ov],
        ]),
      'Fall of wickets': wickets(t, s.fall),
      Extras: extras(t, s.extras),
      Boundaries:
        s.batters.length &&
        ribbon(line, 'Boundaries', [
          ['Fours', four],
          ['Sixes', six],
          ['Boundary runs', 4 * four + 6 * six],
        ]),
      Toss: toss(g),
      Venue:
        g.facts.ground &&
        ribbon('Star of Padne  /  ' + g.m.stage, g.facts.ground, [
          ...(g.facts.ball ? [['Ball', g.facts.ball]] : []),
          ...(g.m.overs ? [['Overs', g.m.overs]] : []),
        ]),
      'Bowling analysis': s.bowlers.length && {
        kind: 'figuresBoard',
        title: 'Bowling analysis',
        subtitle: s.bowl.name,
        head: ['Bowler', 'Dots', '4s', '6s', 'R', 'W', 'Econ'],
        rows: s.bowlers.map((p) => [p.name, p.dots ?? '—', p.f, p.s, p.r, p.w, rate(p.r, p.b, 6)]),
      },
    }
    return scenes
  }
  function comparison(g, logos) {
    const inn = g.innings
    if (inn?.length !== 2) return
    const teams = inn.map((x) => g.teams.find((t) => t.id === x.teamId))
    if (!teams.every(Boolean)) return
    const metrics = [
      ['Runs', (x) => parseInt(x.score)],
      ['Wickets lost', (x) => +x.score.split('/')[1]],
      ['Fours', (x) => sum(x.batting, 'f')],
      ['Sixes', (x) => sum(x.batting, 's')],
      ['Extras', (x) => x.extras?.total],
      ['Dots faced', (x) => sum(x.bowling, 'dots')],
    ]
    return {
      kind: 'comparison',
      title: 'Match comparison',
      subtitle: g.stage + '  /  Star of Padne',
      teams: teams.map((t) => team(t, logos)),
      rows: metrics
        .map(([k, fn]) => [k, ...inn.map(fn)])
        .filter(([, a, b]) => Number.isFinite(a) && Number.isFinite(b)),
    }
  }
  function totals(day) {
    const games = day.past.filter((g) => g.innings?.length),
      innings = games.flatMap((g) => g.innings)
    if (!innings.length) return
    const bat = innings.flatMap((x) => x.batting)
    return ribbon('Star of Padne  /  ' + games.length + ' completed scorecards', 'Tournament totals', [
      ['Runs', innings.reduce((n, x) => n + parseInt(x.score), 0)],
      ['Wickets', innings.reduce((n, x) => n + Number(x.score.split('/')[1] || 0), 0)],
      ['Fours', sum(bat, 'f')],
      ['Sixes', sum(bat, 's')],
    ])
  }

  function scene(day, key, logos) {
    if (!key) return
    const [kind, id, arg] = key.split(':')
    if (key === 'stats:all') return totals(day)
    if (kind === 'leaders' && Object.hasOwn(labels, id)) {
      const x = leaders(day, id, logos)
      if (x.rows.length) return { ...x, rows: x.rows.slice(0, 8) }
      return
    }
    if (kind === 'member') {
      const t = day.teams.find((t) => t.id === +id)
      const person = t?.players.find((p) => p.id === +arg)
      if (!person) return
      const totals = records(day.past.filter((g) => g.teams.some((side) => side.id === t.id))).players.get(
        person.id,
      )
      const stats = totals?.team.id === t.id ? figures(totals) : []
      return {
        kind: 'profile',
        title: clean(person.name),
        subtitle: stats.length ? 'Cup totals' : 'Squad member',
        team: team(t, logos),
        person: { id: person.id, name: clean(person.name) },
        rows: stats,
        club: t.name,
      }
    }
    if (kind === 'squad') {
      const t = day.teams.find((t) => t.id === +id)
      if (!t?.players.length) return
      const page = +arg || 0,
        people = t.players.slice(page * 12, page * 12 + 12)
      if (!people.length) return
      return {
        kind: 'roster',
        title: 'Tournament squad',
        subtitle:
          t.name +
          (t.players.length > 12 ? '  /  ' + (page + 1) + ' of ' + Math.ceil(t.players.length / 12) : ''),
        team: team(t, logos),
        people,
      }
    }
    if (kind === 'schedule' || kind === 'results') {
      const upcoming = kind === 'schedule'
      const from = (+id || 0) * 6
      const games = (upcoming ? day.upcoming : day.past).slice(from, from + 6)
      if (!games.length) return
      return {
        kind: 'rankings',
        title: upcoming ? 'Upcoming matches' : 'Match results',
        subtitle: title,
        head: upcoming ? ['Stage', 'Team A', 'Team B', 'Overs'] : ['Match', 'Score', 'Result'],
        rows: games.map((g) =>
          upcoming
            ? [g.stage, ...g.teams.map((t) => t.name), g.overs || '—']
            : [
                g.teams.map((t) => team(t, logos).code).join(' vs '),
                g.teams.map((t) => t.score).join(' · '),
                g.result,
              ],
        ),
      }
    }
    const g = [...day.past, ...day.upcoming, ...day.live].find((x) => x.id === id)
    if (!g) return
    const teams = g.teams.map((t) => ({
      ...team(t, logos),
      score: t.score,
      ov: g.innings?.find((inn) => inn.teamId === t.id)?.ov,
    }))
    if (kind === 'intro' || (kind === 'result' && g.status === 'past')) {
      const recap = kind === 'result'
      return {
        kind: 'matchup',
        title: recap ? 'Match result' : g.status === 'upcoming' ? 'Up next' : 'Match intro',
        subtitle: [g.stage, g.overs ? g.overs + ' overs' : '', 'Star of Padne'].filter(Boolean).join('  /  '),
        teams,
        result: recap ? g.result : '',
        award: recap ? g.award?.name : '',
      }
    }
    if (kind === 'finalbar' && g.status === 'past' && g.innings?.length === 2) {
      const sides = g.innings.map((i) => teams.find((t) => t.id === i.teamId))
      if (!sides.every(Boolean)) return
      const [first, second] = g.innings
      const line = (i, t) => ({ name: t.code, r: i.score, b: i.ov + ' ov' })
      return {
        kind: 'finalbar',
        title: 'Final scorebar',
        s: {
          bat: sides[1],
          bowl: sides[0],
          score: second.score,
          ov: second.ov,
          noStrike: true,
          p: line(first, sides[0]),
          u: line(second, sides[1]),
          q: { name: 'Match complete', missing: true },
          over: [],
          feedLine: 'FINAL  •  ' + g.result,
        },
      }
    }
    if (kind === 'compare') return comparison(g, logos)
    if (kind === 'toss') return toss(g)
    if (kind === 'extras' || kind === 'fall') {
      const inn = g.innings?.[+arg],
        name = g.teams.find((t) => t.id === inn?.teamId)?.name
      if (!name) return
      return kind === 'extras' ? extras(name, inn.extras) : wickets(name, inn.fall)
    }
    if (kind === 'lineup') {
      const innings = g.innings?.[+arg]
      const side = g.teams.find((t) => t.id === innings?.teamId)
      if (!side || !innings.lineup?.length) return
      return {
        kind: 'roster',
        title: 'Match lineup',
        subtitle: side.name + '  /  ' + g.stage,
        team: team(side, logos),
        people: innings.lineup,
      }
    }
    if (kind === 'bat' || kind === 'bowl') return scoreTable(g, +arg, kind === 'bowl')
    if (kind === 'player') {
      const person = records([g]).players.get(+arg)
      if (!person) return
      const award = person.id === g.award?.id
      return {
        kind: 'profile',
        title: person.name,
        subtitle: award ? 'Player of the match' : g.stage,
        person: { name: person.name, id: person.id },
        team: team(person.team, logos),
        rows: figures(person),
      }
    }
  }
  // Native scorebar coordinates. Reserve a margin for the existing drop shadows.
  function bounds(style) {
    const scale = style.size / 100
    const width = style.mode === 'Compact' ? 653 : 1568
    const margin = 40 * scale
    const x = Math.max(0, Math.floor((1920 - width * scale) / 2 - margin))
    const base = 1080 * (1 - style.bottom / 100)
    return {
      left: -x,
      right: x,
      top: Math.min(0, Math.ceil(margin + 150 * scale - base)),
      bottom: Math.max(0, Math.floor(1080 - margin - base)),
    }
  }
  function place(style, x = 0, y = 0) {
    const b = bounds(style)
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(v) || 0))
    return { scoreX: clamp(x, b.left, b.right), scoreY: clamp(y, b.top, b.bottom) }
  }
  return {
    bounds,
    place,
    liveScenes,
    team,
    labels,
    leaders,
    records,
    scoreTable,
    scene,
    figures,
    themes,
    title,
    ov,
  }
})()
if (typeof module !== 'undefined') module.exports = Matchday
