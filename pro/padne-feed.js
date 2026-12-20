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
    ...(bowling && p['0s'] != null ? { dots: num(p['0s']) } : {}),
    out: /^not out$/i.test(clean(p.how_to_out)) ? '' : clean(p.how_to_out),
    role: bowling ? 'Bowler' : clean(p.batting_hand),
  }
}
function deliveries(text) {
  return clean(text)
    .split('|')
    .at(-1)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((v) =>
      v.replace(/^(\d*)(wd|nb)$/i, (_, n, k) => (k.toLowerCase() === 'wd' ? 'Wd' : 'Nb') + (+n || '')),
    )
}
function breakdown(c) {
  const extras = c?.extras
  const counts = { WD: 0, NB: 0, B: 0, LB: 0 }
  for (const e of Array.isArray(extras?.data) ? extras.data : []) {
    if (Object.hasOwn(counts, e.type_code)) counts[e.type_code] += num(e.extra_type_run) + num(e.extra_run)
  }
  return {
    extras: extras?.total != null ? { total: num(extras.total), ...counts } : null,
    fall: (Array.isArray(c?.fall_of_wicket?.data) ? c.fall_of_wicket.data : []).map((v) => ({
      name: clean(v.dismiss_player_name),
      score: num(v.run) + '/' + num(v.wicket),
      ov: num(v.over).toFixed(1),
      id: num(v.dismiss_player_id),
    })),
  }
}
function parse(html, id) {
  const text = payload(html)
  const m = field(text, 'miniScorecard')?.data || field(text, 'summaryData')?.data
  if (!m || String(m.match_id) !== id || +m.tournament_id !== padneEvent.id)
    throw Error('No verified Padne scorecard')
  const details = field(text, 'scoreCardData')
  const cards = Array.isArray(details) ? details : []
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
  const over = deliveries(m.recent_over)
  const previous = (Array.isArray(m.commentary_with_over_summary) ? m.commentary_with_over_summary : [])
    .map((v) => v?.match_over_summary)
    .find((o) => +o?.inning === inning && o.over && o.run != null)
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
    ...breakdown(card),
    previous: previous
      ? {
          ov: num(previous.over),
          r: num(previous.run),
          w: num(previous.wicket),
          bowler: clean(previous.bowler1_name),
        }
      : null,
    projected: num(m.projected_score),
    stand:
      part?.player_a_name && part.player_b_name
        ? ['a', 'b'].map((k) => ({
            name: clean(part['player_' + k + '_name']),
            r: num(part['player_' + k + '_runs']),
            b: num(part['player_' + k + '_balls']),
          }))
        : null,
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
  // The compact scorecard can arrive before full batting and bowling tables.
  const totals = sides
    .flatMap((t) =>
      (t.innings || [])
        .filter((v) => +v.inning <= inning && +v.inning > 0)
        .map((v) => ({
          teamId: +t.id,
          bat: { name: clean(t.name) },
          inning: +v.inning,
          score: num(v.total_run) + '/' + num(v.total_wicket),
          ov: num(v.overs_played).toFixed(1),
          crr: rate(
            num(v.total_run),
            Math.floor(num(v.overs_played)) * 6 + Math.round((num(v.overs_played) % 1) * 10),
          ),
        })),
    )
    .sort((a, b) => a.inning - b.inning)
  const innings = cards.map((c) => ({
    ...breakdown(c),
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
    teamOrder: sides.map((t) => +t.id),
    s,
    innings,
    profiles,
    totals,
    summary: clean(summary.summary),
    award: clean(m.player_of_the_match?.player_name),
    ended,
    result,
    status: clean(m.status),
    facts: {
      toss: clean(m.toss_details).replace(/^Toss:\s*/i, ''),
      ground: [clean(m.ground_name), clean(m.city_name)].filter(Boolean).join(' · '),
      ball: clean(m.ball_type),
    },
    m: {
      bpo: 6,
      overs: num(m.overs),
      title: 'Star of Padne · Thanveer Ali Memorial Cup',
      venue: padneEvent.venue,
      stage: clean(m.tournament_round_name) || 'Star of Padne',
      choice: '',
    },
    delivery: +latest?.inning === inning ? num(latest.ball_id) : 0,
    extraDelivery: ['WD', 'NB'].includes(latest?.extra_type_code),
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
        rosterNext = Date.now() + 60000
        rosterBusy = false
      })
  }
  return squads
}
// One fetch in flight for the selected match, shared by the desk and all LAN viewers.
function nextCheck(game, failures, elapsed) {
  if (failures) return Math.min(30000, 2000 * 2 ** failures)
  const interval = game?.ended ? 60000 : game?.status === 'live' ? 2000 : 8000
  return Math.max(500, interval - elapsed)
}
// A cached scorecard can arrive after a newer one. Never rewind the effect
// checkpoint, even when the operator hides the output or turns effects off.
function advanceDelivery(checkpoints, game) {
  const { id, inning, delivery, event, extraDelivery, s } = game
  if (!delivery) return false
  const key = id + ':' + inning
  const prev = checkpoints.get(key)
  if (prev && delivery <= prev.delivery) return false
  checkpoints.set(key, {
    delivery,
    balls: Math.max(prev?.balls || 0, s.l),
    runs: Math.max(prev?.runs || 0, s.r),
    wickets: Math.max(prev?.wickets || 0, s.w),
  })
  if (!prev || !event || game.status !== 'live') return false
  // Republished commentary can have a fresh ID without a new ball.
  // A wide or no-ball may change the score without advancing legal balls.
  if (s.l < prev.balls || (s.l === prev.balls && !extraDelivery)) return false
  return event === 'Wicket' ? s.w > prev.wickets : s.r - prev.runs >= (event === 'Six' ? 6 : 4)
}
function createFeed(notify, fetchPage = read, getTeams = rosters) {
  const checkpoints = new Map()
  let cache = {}
  return function feed(state) {
    const control = state?.hero || {}
    const id = String(control.id || '')
    if (cache.id !== id) cache = { id, next: 0, path: control.sourcePath, failures: 0 }
    const entry = cache,
      now = Date.now()
    entry.clear = control.clear
    if (!control.effects || control.hidden || entry.effect?.end <= now || entry.effect?.at <= control.clear)
      entry.effect = null
    const teams = getTeams()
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
        ...(special.kind === 'finalbar'
          ? { s: special.s, m: { bpo: 6 }, batterRows: [0, -1], bar: true, mode: state.mode, card: '' }
          : { card: 'Tournament' }),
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
        const g = parse(await fetchPage(origin + entry.path), id)
        if (entry !== cache) return
        entry.failures = 0
        const last = entry.game
        const fresh = advanceDelivery(checkpoints, g)
        if (g.ended || g.inning !== last?.inning) entry.effect = null
        if (
          fresh &&
          last?.inning === g.inning &&
          last.delivery &&
          entry.clear === control.clear &&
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
          entry.failures++
          if (!entry.game || entry.failures >= 3) entry.path = null
          entry.error = e.message.startsWith('Waiting') ? e.message : 'Scorecard unavailable · retrying'
        })
        .finally(() => {
          entry.busy = false
          if (entry !== cache) return
          const delay = nextCheck(entry.game, entry.failures, Date.now() - now)
          entry.next = Date.now() + delay
          notify?.(delay)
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
        const custom = local?.players?.find(
          (x) => x.name.toLowerCase() === (person?.name || p.name).toLowerCase(),
        )
        p.photo = custom?.photo || portraitPath(p.photo || person?.photo)
        if (!p.role && !t.players.includes(p)) p.role = 'Batter'
      }
    }
    // Start fetching the active players' portraits before a card is cued.
    for (const p of [s.p, s.u, s.q])
      if (p?.photo?.startsWith('/padne-photo/')) getPortrait(p.photo.split('/').pop())
    const cards = Matchday.liveScenes(g)
    g.available = Object.fromEntries(Object.entries(cards).map(([k, v]) => [k, !!v]))
    let card = control.until && now >= control.until ? '' : control.card || ''
    if (card === 'Player card' && control.profile?.includes('-lineup-')) {
      const [teamId, , personId] = control.profile.split('-')
      const t = [s.bat, s.bowl].find((t) => t.id === +teamId)
      const person = t?.players.find((p) => p.id === +personId)
      if (person)
        g.special = {
          kind: 'profile',
          team: t,
          person,
          title: person.name,
          club: t.name,
          subtitle: 'Match lineup',
          rows: [],
        }
      else card = ''
    }
    if (!g.available[card] && !g.special) card = ''
    if (card === 'Player card' && !g.special) {
      g.profile = g.profiles.find((x) => x.key === control.profile)
      if (!g.profile) card = ''
    }
    if (card && !g.special && cards[card] !== true) g.special = cards[card]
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
        until: card ? control.until : 0,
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
  createFeed,
  nextCheck,
  feed: createFeed(),
  parse,
  parseSquads,
  pathFor,
  rosters,
  getPortrait,
}
