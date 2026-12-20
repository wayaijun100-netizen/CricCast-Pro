const root = $('.canvas')
let game,
  delta = 0,
  deadline = 0,
  rows = [],
  key = '',
  pending = false,
  again = false,
  sourceId = '',
  match,
  resume
function draw() {
  const now = Date.now() + delta
  if (game && Date.now() < deadline) paint(root, game, 'live', now)
  else if (root.hasChildNodes()) root.replaceChildren()
}
function publish(message, details = '', available = {}) {
  if (parent !== window)
    parent.postMessage(
      { source: 'padne-live', message, details, available, id: sourceId, match },
      location.origin,
    )
}
let lastFrame = 0,
  lastPush = 0
function deliver(data) {
  if (data.frame && data.frame <= lastFrame) return
  lastFrame = data.frame || 0
  receive(data)
}
// Push, polling and reconnects may all carry the same in-flight animation.
// A repeated frame can continue it, but cannot restart it or extend its lifetime.
let lastEffectAt = 0,
  effectDeadline = 0
function acceptEffect(e, clock) {
  if (e.end <= clock || e.at < lastEffectAt) return false
  if (e.at === lastEffectAt) {
    if (!game?.queue.some((active) => active.at === e.at)) return false
    e.end = Math.min(e.end, clock + effectDeadline - performance.now())
    return e.end > clock
  }
  lastEffectAt = e.at
  effectDeadline = performance.now() + (e.end - clock)
  return true
}
function receive(data) {
  delta = data.clock - Date.now()
  const g = data.game
  sourceId = data.id
  match = g
    ? {
        status: g.status,
        teams: g.teamOrder.map((id) => {
          const t = g.s.bat.id === id ? g.s.bat : g.s.bowl
          return {
            id,
            name: t.name,
            batting: t === g.s.bat,
            players: t.players.map(({ id, name }) => ({ id, name })),
          }
        }),
        active: [g.s.p, g.s.u, g.s.q].map((p) => p && { id: p.id, name: p.name, r: p.r, b: p.b, w: p.w }),
        performances: g.profiles.map(({ teamId, key, player, bowl }) => ({
          teamId,
          key,
          id: player.id,
          name: player.name,
          bowl,
          r: player.r,
          b: player.b,
          w: player.w,
        })),
        totals: g.totals,
        summary: g.summary,
        ended: g.ended,
        age: data.age,
        error: data.error,
      }
    : null
  resume = null
  if (data.scene) {
    deadline = Date.now() + 45000
    game = data.scene
    if (g && game.until) resume = { ...data, scene: null, received: Date.now() }
    draw()
    return publish(
      'Showing · ' + (game.special.caption || game.special.title),
      g
        ? 'Return to ' + g.s.bat.name + ' · ' + g.s.score
        : 'Select Clear graphic to return to transparent output.',
      g?.available,
    )
  }
  if (!g) {
    game = null
    draw()
    return publish(
      data.hidden
        ? 'Output hidden'
        : data.id
          ? data.id + ' · ' + (data.error || 'Finding the published scorecard…')
          : 'Ready for a match',
      data.id ? '' : 'Choose a live match or show a fixture or result.',
    )
  }
  const s = g.s
  const heading = [s.bat.name, s.bowl.name].join(' vs ')
  const info = [
    data.hidden ? 'Hidden' : '',
    data.id,
    g.ended ? 'Final' : g.status,
    heading,
    s.score + '  (' + s.ov + ' ov)',
    data.error || 'Checked ' + Math.floor(data.age / 1000) + 's ago',
  ]
    .filter(Boolean)
    .join('  ·  ')
  publish(
    g.card && !data.hidden ? 'Showing · ' + g.card + '  /  ' + s.bat.code + ' ' + s.score : info,
    g.result ||
      [s.p?.name, s.u?.name, s.q?.name ? 'Bowling · ' + s.q.name : '', s.target ? 'Target ' + s.target : '']
        .filter(Boolean)
        .join('   /   '),
    g.available,
  )
  deadline = Date.now() + (g.ended ? 60000 : 45000 - data.age)
  g.external = true
  s.x = s.p?.id
  s.y = s.u?.id
  const nextKey = g.id + '-' + g.inning
  if (key !== nextKey) {
    key = nextKey
    rows = []
  }
  if (s.x && s.y && (rows[1] === s.x || rows[0] === s.y)) rows = [s.y, s.x]
  else rows = [s.x, s.y]
  g.batterRows = rows
  const empty = { name: '—', r: '', b: '' }
  if (g.ended) {
    const final = (g.totals.length ? g.totals : g.innings).map((a) => ({
      name: [s.bat, s.bowl].find((t) => t.name === a.bat.name)?.code || a.bat.name,
      r: a.score,
      b: a.ov + ' ov',
    }))
    s.p = final[0]
    s.u = final[1]
    s.over = []
    g.batterRows = [0, -1]
  }
  s.p ||= empty
  s.u ||= empty
  s.q ||= { name: g.ended ? 'Match complete' : s.bowl.name, missing: true }
  g.queue = g.queue.filter((e) => acceptEffect(e, data.clock))
  game = data.hidden ? null : g
  draw()
}
async function poll() {
  if (pending) {
    again = true
    return
  }
  pending = true
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3500)
  try {
    const response = await fetch('/padne-data', { cache: 'no-store', signal: controller.signal })
    if (!response.ok) throw Error()
    deliver(await response.json())
  } catch {
    if (Date.now() - lastPush < 4000) return
    match = null
    publish('Local server disconnected · retrying')
  } finally {
    clearTimeout(timer)
    pending = false
    if (again) {
      again = false
      poll()
    }
  }
}
document.addEventListener(
  'load',
  (e) => {
    if (e.target.matches?.('.published img')) e.target.classList.add('ready')
  },
  true,
)
window.onresize = draw
setInterval(() => {
  if (!game) return
  const now = Date.now() + delta
  if (Date.now() >= deadline) {
    game = null
    draw()
    return
  }
  if (game.queue.length || game.until || game.sponsor) {
    if (game.until && now >= game.until) {
      if (resume) {
        const elapsed = Date.now() - resume.received
        if (resume.game.ended || resume.age + elapsed < 45000) {
          receive({ ...resume, clock: now, age: resume.age + elapsed })
          return
        }
      }
      if (game.special && (!game.s || game.special.kind === 'finalbar')) {
        game = null
        draw()
        return
      }
      game.until = 0
      game.card = ''
      delete game.special
    }
    game.queue = game.queue.filter((e) => e.end > now)
    draw()
  }
}, 120)
// Keep polling as a fallback for older browser sources or a broken event stream.
let cues
if (window.EventSource) {
  cues = new EventSource('/padne-cues')
  cues.addEventListener('frame', (e) => {
    const data = JSON.parse(e.data)
    deliver(data)
    lastPush = Date.now()
  })
  cues.onopen = () => {
    lastFrame = 0
  }
  cues.onerror = () => {
    lastPush = 0
    poll()
  }
}
poll()
setInterval(() => {
  if (Date.now() - lastPush > 3500) poll()
}, 500)
