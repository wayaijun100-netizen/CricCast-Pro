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
              runs: 0,
              balls: 0,
              bat: false,
              bowl: false,
            }
            if (bowl) {
              p.w += row.w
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
  const labels = { runs: 'Most runs', wickets: 'Most wickets', sixes: 'Most sixes', teams: 'Team results' }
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
    const six = kind === 'sixes'
    return {
      ...table,
      head: ['Batter', 'Team', six ? '6s' : 'Runs', six ? 'Runs' : 'Balls', 'SR'],
      rows: list
        .filter((p) => (six ? p.s : p.bat))
        .sort((a, b) => (six ? b.s - a.s || b.r - a.r : b.r - a.r || a.b - b.b))
        .map((p) => [p.name, code(p.team), six ? p.s : p.r, six ? p.r : p.b, rate(p.r, p.b, 100)]),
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
  function scene(day, key, logos) {
    if (!key) return
    const [kind, id, arg] = key.split(':')
    if (kind === 'leaders' && Object.hasOwn(labels, id)) {
      const x = leaders(day, id, logos)
      return { ...x, rows: x.rows.slice(0, 8) }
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
  return { team, labels, leaders, records, scoreTable, scene, figures, themes, title, ov }
})()
if (typeof module !== 'undefined') module.exports = Matchday
