const { execFile } = require('node:child_process')
const { promisify } = require('node:util')
const Matchday = require('./web/matchday')
const { padneEvent } = require('./web/padne')
const { rate, overs } = require('./web/engine')
const snapshot = require('./padne-squads.json')
const curl =
  process.platform === 'win32'
    ? require('node:path').join(process.env.SystemRoot, 'System32', 'curl.exe')
    : 'curl'
const origin = 'https://cricheroes.com'
const current = '29044167'
const firstPath =
  '/scorecard/29044167/star-of-padne-arts&sports-club-thanveer-ali-memorial-cricket-tournament-/universal-padne-vs-strikers-udinoor/scorecard'

async function read(url, binary = false) {
  const { stdout } = await promisify(execFile)(
    curl,
    ['-q', '-fsS', '--max-time', '9', '--compressed', '--globoff', '-A', 'Mozilla/5.0', url],
    { windowsHide: true, maxBuffer: binary ? 2500000 : 5000000, encoding: binary ? 'buffer' : 'utf8' },
  )
  return stdout
}

// Only read JSON from the published page. Never evaluate scripts or send credentials.
function payload(html) {
  return Array.from(html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g), (m) =>
    JSON.parse(m[1]),
  ).join('')
}
function field(text, key) {
  const tag = '"' + key + '":'
  const pos = text.indexOf(tag)
  if (pos < 0) return null
  const start = pos + tag.length
  if (!'{['.includes(text[start])) return null
  let quoted = false,
    depth = 0
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (quoted && c === '\\') {
      i++
      continue
    }
    if (c === '"') quoted = !quoted
    if (quoted) continue
    if (c === '[' || c === '{') depth++
    if ((c === ']' || c === '}') && --depth === 0) return JSON.parse(text.slice(start, i + 1))
  }
  throw Error('Incomplete public scorecard')
}
const clean = (s) =>
  String(s ?? '')
    .trim()
    .slice(0, 100)
const num = (v) => (Number.isFinite(+v) && +v >= 0 ? +v : 0)
const photo = (s) =>
  /^https:\/\/media\.cricheroes\.in\/user_profile\/[a-zA-Z0-9_-]+\.(jpe?g|png|webp)$/i.test(s) ? s : ''
// Only serve portraits already published in this feed. vMix needs LAN access only.
const portraits = new Map()
function portraitPath(url) {
  if (!photo(url)) return ''
  const key = require('node:crypto').createHash('sha256').update(url).digest('hex')
  if (!portraits.has(key)) portraits.set(key, { url })
  return '/padne-photo/' + key
}
async function getPortrait(key) {
  const item = portraits.get(key)
  if (!item) return null
  if (!item.pending || Date.now() > item.retry) {
    item.retry = Date.now() + 60000
    item.pending = read(item.url, true)
      .then((bytes) => {
        const header = bytes.subarray(0, 12).toString('hex')
        const type = header.startsWith('ffd8ff')
          ? 'jpeg'
          : header.startsWith('89504e470d0a1a0a')
            ? 'png'
            : /^52494646........57454250/.test(header)
              ? 'webp'
              : ''
        if (!type) return null
        return { type: 'image/' + type, bytes }
      })
      .catch(() => null)
  }
  return item.pending
}
function parseSquads(html) {
  const teams = field(payload(html), 'teamResponse')?.data
  if (!teams?.length) throw Error('Teams unavailable')
  return teams.map((t) => ({
    id: +t.team_id,
    name: clean(t.team_name),
    players: t.players.map((p) => ({
      id: +p.player_id,
      name: clean(p.player_name),
      photo: photo(p.profile_photo),
    })),
  }))
}
function pathFor(html, id) {
  for (const [, href, key] of html.matchAll(/href="(\/scorecard\/(\d+)\/[^"]+)"/g)) {
    if (key !== id) continue
    const route = href.replaceAll('&amp;', '&').split('?')[0]
    if (/^\/scorecard\/\d+\/[^/]+\/[^/]+\/[\w-]+\/?$/.test(route))
      return route.replace(/\/[\w-]+\/?$/, '/scorecard')
  }
}
async function find(id) {
  if (id === current) return firstPath
  if (!/^\d{5,12}$/.test(id)) throw Error('Invalid match ID')
  for (const page of ['live-matches', 'upcoming-matches', 'past-matches']) {
    const path = pathFor(await read(padneEvent.source.replace('live-matches', page)), id)
    if (path) return path
  }
  throw Error('Waiting for this match on the Padne tournament page')
}
function player(p, bowling = false) {
  const ov = num(p.overs)
  return {
    id: num(p.player_id),
    name: clean(p.name),
    photo: photo(p.profile_photo),
    r: num(p.runs),
    b: bowling ? Math.floor(ov) * 6 + Math.round((ov % 1) * 10) : num(p.balls),
    f: num(p['4s']),
    s: num(p['6s']),
    w: num(p.wickets),
    out: /^not out$/i.test(clean(p.how_to_out)) ? '' : clean(p.how_to_out),
    role: bowling ? 'Bowler' : clean(p.batting_hand),
  }
}
function parse(html, id) {
  const text = payload(html)
  const m = field(text, 'miniScorecard')?.data || field(text, 'summaryData')?.data
  if (!m || String(m.match_id) !== id || +m.tournament_id !== padneEvent.id)
    throw Error('No verified Padne scorecard')
  const cards = field(text, 'scoreCardData') || []
  const sides = [m.team_a, m.team_b]
  const inning = +m.current_inning || 1
  const inn = (t) => t.innings?.find((x) => +x.inning === inning)
  const batting = sides.find((t) => inn(t)) || sides[0],
    bowling = sides.find((t) => t !== batting)
  const a = inn(batting),
    summary = m.match_summary || {},
    ended = m.status === 'past'
  const card = cards.find((c) => +c.inning?.inning === inning)
  const currentPlayer = (p) => p?.name && +p.inning === inning
  const batters = (card?.batting || []).map((p) => player(p))
  const bowlers = (card?.bowling || []).map((p) => player(p, true))
  const team = (t) => {
    const set = cards.find((c) => +c.team_id === +t.id)
    const line = [...(set?.batting || []), ...(set?.to_be_bat || [])]
    return {
      id: +t.id,
      name: clean(t.name),
      players: line.map((p) => ({ id: +p.player_id, name: clean(p.name), role: clean(p.batting_hand) })),
    }
  }
  const sb = !ended && m.batsmen?.sb,
    nsb = !ended && m.batsmen?.nsb,
    bow = !ended && m.bowlers?.sb
  const r = num(a?.total_run),
    w = num(a?.total_wicket),
    ov = num(a?.overs_played)
  const l = Math.floor(ov) * 6 + Math.round((ov % 1) * 10)
  const over = clean(m.recent_over)
    .split('|')
    .at(-1)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((v) =>
      v.replace(/^(\d*)(wd|nb)$/i, (_, n, k) => (k.toLowerCase() === 'wd' ? 'Wd' : 'Nb') + (+n || '')),
    )
  const latest = m.commentary?.[0]
  const target = num(summary.target),
    part = m.current_partnership_data
  const result = ended ? clean(summary.summary) || 'Match complete' : ''
  const s = {
    bat: team(batting),
    bowl: team(bowling),
    batters,
    bowlers,
    p: currentPlayer(sb) ? player(sb) : null,
    u: currentPlayer(nsb) ? player(nsb) : null,
    q: currentPlayer(bow) ? player(bow, true) : null,
    score: a ? r + '/' + w : '—',
    ov: a ? overs(l) : '—',
    l,
    r,
    w,
    crr: rate(r, l),
    over,
    trail: over,
    totals: [],
    fall: [],
    part: num(part?.runs),
    pb: num(part?.balls),
    target,
    need: num(summary.required_run),
    left: num(summary.required_ball),
    rrr: num(summary.rrr).toFixed(2),
    feedLine:
      result || (!a ? clean(summary.summary) || 'Awaiting play' : a.inning_end_time ? 'Innings break' : ''),
    noStrike: ended || !currentPlayer(sb) || !!a?.inning_end_time,
  }
  const innings = cards.map((c) => ({
    bat: { name: clean(c.teamName || sides.find((t) => +t.id === +c.team_id)?.name) },
    score: num(c.inning.total_run) + '/' + num(c.inning.total_wicket),
    ov: num(c.inning.overs_played).toFixed(1),
    crr: num(c.inning.summary?.rr).toFixed(2),
  }))
  const profiles = cards.flatMap((c) =>
    [false, true].flatMap((bowl) =>
      (bowl ? c.bowling || [] : c.batting || []).map((raw) => ({
        key: [c.inning.inning, bowl ? 'bowl' : 'bat', +raw.player_id].join('-'),
        teamId: +sides.find((t) => (+t.id === +c.team_id) !== bowl).id,
        bowl,
        player: player(raw, bowl),
      })),
    ),
  )
  return {
    id,
    inning,
    s,
    innings,
    profiles,
    ended,
    result,
    status: clean(m.status),
    m: {
      bpo: 6,
      overs: num(m.overs),
      title: 'Star of Padne · Thanveer Ali Memorial Cup',
      venue: padneEvent.venue,
      stage: clean(m.tournament_round_name) || 'Star of Padne',
      choice: '',
    },
    delivery: num(latest?.ball_id),
    event:
      +latest?.inning !== inning
        ? ''
        : +latest.is_out
          ? 'Wicket'
          : +latest.is_boundry && +latest.run === 6
            ? 'Six'
            : +latest.is_boundry && +latest.run === 4
              ? 'Four'
              : '',
  }
}

let squads = snapshot,
  rosterNext = 0,
  rosterBusy = false
function rosters() {
  if (Date.now() >= rosterNext && !rosterBusy) {
    rosterBusy = true
    read(padneEvent.source.replace('&', '%26').replace('/matches/live-matches', '/teams'))
      .then(parseSquads)
      .then((data) => {
        squads = data
      })
      .catch(() => {})
      .finally(() => {
        rosterNext = Date.now() + 180000
        rosterBusy = false
      })
  }
  return squads
}
function createFeed() {
  let cache = {}
  return function feed(state) {
    const control = state?.hero || {}
    const id = String(control.id || '')
    if (cache.id !== id) cache = { id, next: 0 }
    const entry = cache,
      now = Date.now()
    const teams = rosters()
    const featured = control.feature && !control.hidden && (!control.until || now < control.until)
    const response = { id, clock: now, hidden: !!control.hidden }
    if (featured) {
      const special = structuredClone(control.feature)
      if (special.team) {
        const roster = teams.find((t) => t.id === special.team.id)
        const local = state.teams.find((t) => t.sourceId === special.team.id)
        for (const p of special.people || [special.person].filter(Boolean)) {
          const name = roster?.players.find((x) => x.id === p.id)
          p.photo = local?.players?.find((x) => x.name === p.name)?.photo || portraitPath(name?.photo)
        }
      }
      response.scene = {
        style: state.style,
        special,
        card: 'Tournament',
        until: control.until,
        queue: [],
        sponsors: state.sponsors || [],
        bug: state.bug,
      }
    }
    if (!id) return response
    if (now >= entry.next && !entry.busy) {
      entry.busy = true
      ;(async () => {
        entry.path ||= await find(id)
        const g = parse(await read(origin + entry.path), id)
        const last = entry.game
        if (
          last &&
          last.inning === g.inning &&
          !g.ended &&
          g.event &&
          last.delivery &&
          g.delivery > last.delivery &&
          Date.now() - entry.stamp < 30000 &&
          control.effects &&
          !control.hidden
        ) {
          const at = Date.now()
          entry.effect = { name: g.event, at, end: at + 1000 * state.style.duration }
        }
        entry.game = g
        entry.stamp = Date.now()
        entry.error = ''
      })()
        .catch((e) => {
          entry.path = null
          entry.error = e.message.startsWith('Waiting') ? e.message : 'Scorecard unavailable · retrying'
        })
        .finally(() => {
          entry.next = Date.now() + (entry.game?.ended ? 60000 : 10000)
          entry.busy = false
        })
    }
    const age = entry.stamp ? now - entry.stamp : null
    Object.assign(response, { age, error: entry.error || '' })
    if (!entry.game || (!entry.game.ended && age > 45000) || !state?.style) return response
    const g = structuredClone(entry.game),
      s = g.s
    for (const t of [s.bat, s.bowl]) {
      const local = state.teams.find((x) => x.cupId === 'padne-2332674' && +x.sourceId === t.id)
      const roster = teams.find((x) => x.id === t.id)
      Object.assign(t, Matchday.team(t, state.teams))
      t.squad = !t.players.length
      if (t.squad) t.players = (roster?.players || []).map((p) => ({ ...p, role: '' }))
      const featured = g.profiles.filter((x) => x.teamId === t.id).map((x) => x.player)
      for (const p of [...t.players, ...featured, ...(t === s.bat ? [s.p, s.u] : [s.q])].filter(Boolean)) {
        const person = roster?.players.find((x) => x.id === p.id)
        const custom = local?.players.find(
          (x) => x.name.toLowerCase() === (person?.name || p.name).toLowerCase(),
        )
        p.photo = custom?.photo || portraitPath(p.photo || person?.photo)
        if (!p.role && !t.players.includes(p)) p.role = 'Batter'
      }
    }
    let card = control.card || ''
    if (card === 'Player card') {
      g.profile = g.profiles.find((x) => x.key === control.profile)
      if (!g.profile) card = ''
    }
    if (
      (card === 'Striker' && !s.p) ||
      (card === 'Non-striker' && !s.u) ||
      (card === 'Bowler' && !s.q) ||
      (card === 'Batting card' && !s.batters.length) ||
      (card === 'Bowling card' && !s.bowlers.length) ||
      (card === 'Partnership' && (!s.p || !s.u))
    )
      card = ''
    const queue = [control.effect, control.effects && entry.effect].filter(
      (e) => e && e.end > now && e.at > (control.clear || 0),
    )
    const style = {
      ...state.style,
      logo: state.cups?.find((c) => c.id === 'padne-2332674')?.logo || state.style.logo,
    }
    return {
      ...response,
      game: {
        ...g,
        style,
        mode: state.mode,
        card,
        until: control.until,
        queue,
        bar: true,
        sponsors: state.sponsors || [],
        sponsor: state.sponsor,
        bug: state.bug,
      },
    }
  }
}
module.exports = {
  read,
  field,
  payload,
  feed: createFeed(),
  parse,
  parseSquads,
  pathFor,
  rosters,
  getPortrait,
}
