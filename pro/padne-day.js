// The organizer is the sole source of match data. Local running orders live in broadcast.json.
const fs = require('node:fs')
const path = require('node:path')
const { padneEvent } = require('./web/padne')
const { read, parse, payload, field, pathFor, rosters } = require('./padne-feed')
function dateIndia(stamp) {
  const t = Date.parse(stamp)
  return Number.isFinite(t) ? new Date(t + 19800000).toISOString().slice(0, 10) : ''
}
const clean = (x) =>
  String(x ?? '')
    .trim()
    .slice(0, 110)
function listings(html, status) {
  const data = field(payload(html), 'matches')
  if (data?.status === false && data.data && !Object.keys(data.data).length) return []
  if (!Array.isArray(data?.data)) throw Error('Unavailable tournament page')
  return data.data
    .filter((m) => +m.tournament_id === padneEvent.id && m.status === status && /^\d{5,12}$/.test(m.match_id))
    .map((m) => {
      const id = String(m.match_id)
      const teams = ['a', 'b'].map((side) => ({
        id: +m['team_' + side + '_id'],
        name: clean(m['team_' + side]),
        score: clean(m['team_' + side + '_summary']),
      }))
      return {
        id,
        status,
        teams,
        date: dateIndia(m.match_start_time),
        overs: +m.overs || 0,
        stage: clean(m.tournament_round_name),
        result: clean(m.match_summary?.summary),
        path: pathFor(html, id),
      }
    })
}
function completed(item, html) {
  const g = parse(html, item.id)
  if (!g.ended) throw Error('Result pending')
  const raw = field(payload(html), 'summaryData')?.data || field(payload(html), 'miniScorecard')?.data
  const award = raw.player_of_the_match
  const innings = g.innings.map((inn, i) => {
    const rows = g.profiles.filter((x) => x.key.startsWith(i + 1 + '-'))
    const teamId = rows.find((x) => !x.bowl)?.teamId || item.teams.find((t) => t.name === inn.bat.name)?.id
    const select = (bowl) =>
      rows
        .filter((x) => x.bowl === bowl)
        .map(({ player: p }) => ({
          id: p.id,
          name: p.name,
          r: p.r,
          b: p.b,
          ...(bowl ? { w: p.w, dots: p.dots } : { s: p.s, f: p.f, out: p.out }),
        }))
    const lineup = [g.s.bat, g.s.bowl].find((t) => t.id === teamId)?.players || []
    return {
      teamId,
      lineup,
      extras: inn.extras,
      fall: inn.fall,
      score: inn.score,
      ov: inn.ov,
      batting: select(false),
      bowling: select(true),
    }
  })
  return {
    ...item,
    result: g.result,
    facts: g.facts,
    winner: clean(raw.winning_team),
    award: award?.player_id
      ? { id: +award.player_id, name: clean(award.player_name), team: clean(award.team_name) }
      : null,
    innings,
  }
}
function createDirectory(dir, fetchPage = read) {
  const file = path.join(dir, 'padne-results.json')
  const past = new Map(require('./padne-results.json').map((m) => [m.id, m]))
  const cache = { live: [], upcoming: [], checked: 0, warning: '', busy: false }
  let lastFull = 0,
    last = 0,
    job
  try {
    for (const m of JSON.parse(fs.readFileSync(file, 'utf8')))
      if (m.status === 'past' && m.innings && (m.facts || !past.has(m.id))) past.set(m.id, m)
  } catch {}
  function store() {
    fs.writeFileSync(file + '.new', JSON.stringify([...past.values()].filter((m) => m.innings)))
    fs.renameSync(file + '.new', file)
  }
  async function sync(full) {
    cache.busy = true
    let errors = 0
    try {
      const results = await Promise.allSettled(
        (full ? ['live', 'upcoming', 'past'] : ['live']).map(async (status) => {
          const page = await fetchPage(padneEvent.source.replace('live-matches', status + '-matches'))
          return listings(page, status)
        }),
      )
      for (const [i, res] of results.entries()) {
        if (res.status === 'rejected') {
          errors++
          continue
        }
        if (i < 2) {
          cache[i ? 'upcoming' : 'live'] = res.value
          continue
        }
        const missing = []
        for (const m of res.value) {
          const old = past.get(m.id)
          if (
            !old?.innings ||
            !old.facts ||
            old.result !== m.result ||
            old.teams.some((t, i) => t.score !== m.teams[i]?.score)
          ) {
            if (!old) past.set(m.id, m)
            if (m.path) missing.push(m)
          }
        }
        for (const m of missing) {
          try {
            const game = completed(m, await fetchPage('https://cricheroes.com' + m.path))
            past.set(game.id, game)
            store()
          } catch {
            errors++
          }
        }
      }
      if (full) lastFull = Date.now()
      if (!errors) cache.checked = Date.now()
      cache.warning = errors ? 'Some updates unavailable · showing saved data' : ''
    } finally {
      cache.busy = false
      last = Date.now()
      job = null
    }
  }
  function refresh(force = false) {
    if (!job && Date.now() - last >= (force ? 3000 : 12000))
      job = sync(force || Date.now() - lastFull >= 55000)
    return job
  }
  function view() {
    const live = cache.live.filter((m) => !past.has(m.id))
    const upcoming = cache.upcoming.filter((m) => !past.has(m.id) && !live.some((g) => g.id === m.id))
    const pastList = [...past.values()].sort((a, b) => b.date.localeCompare(a.date) || +b.id - +a.id)
    return {
      ...cache,
      live,
      upcoming,
      past: pastList,
      teams: rosters().map((t) => ({
        id: t.id,
        name: t.name,
        players: t.players.map((p) => ({ id: p.id, name: p.name })),
      })),
    }
  }
  function pathForMatch(id) {
    return [...cache.live, ...cache.upcoming].find((m) => m.id === id)?.path
  }
  return { view, refresh, pathForMatch }
}
module.exports = { createDirectory, listings, completed, dateIndia }
