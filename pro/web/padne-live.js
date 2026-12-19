const root = $('.canvas')
let game,
  delta = 0,
  deadline = 0,
  rows = [],
  key = '',
  pending = false
function draw() {
  const now = Date.now() + delta
  if (game && Date.now() < deadline) paint(root, game, 'live', now)
  else if (root.hasChildNodes()) root.replaceChildren()
}
function publish(message, details = '', available = {}) {
  if (parent !== window)
    parent.postMessage({ source: 'padne-live', message, details, available }, location.origin)
}
function receive(data) {
  delta = data.clock - Date.now()
  const g = data.game
  if (data.scene) {
    deadline = Date.now() + 45000
    game = data.scene
    draw()
    return publish(
      'Showing · ' + (game.special.caption || game.special.title),
      g
        ? 'Return to ' + g.s.bat.name + ' · ' + g.s.score
        : 'Select Clear graphic to return to transparent output.',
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
    info,
    g.result ||
      [s.p?.name, s.u?.name, s.q?.name ? 'Bowling · ' + s.q.name : '', s.target ? 'Target ' + s.target : '']
        .filter(Boolean)
        .join('   /   '),
    {
      'Player card': !!g.profiles.length,
      Striker: !!s.p,
      'Non-striker': !!s.u,
      Bowler: !!s.q,
      Partnership: !!s.p && !!s.u,
      'Match result': g.ended,
      'Bowling card': !!s.bowlers.length,
      'Batting card': !!s.batters.length,
      'Playing XI': !!s.bat.players.length,
      'Opposition XI': !!s.bowl.players.length,
    },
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
    const final = g.innings.map((a) => ({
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
  game = data.hidden ? null : g
  draw()
}
async function poll() {
  if (pending) return
  pending = true
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3500)
  try {
    const response = await fetch('/padne-data', { cache: 'no-store', signal: controller.signal })
    if (!response.ok) throw Error()
    receive(await response.json())
  } catch {
    publish('Local server disconnected · retrying')
  } finally {
    clearTimeout(timer)
    pending = false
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
      if (game.special) {
        game = null
        draw()
        return
      }
      game.until = 0
      game.card = ''
    }
    game.queue = game.queue.filter((e) => e.end > now)
    draw()
  }
}, 120)
poll()
setInterval(poll, 600)
