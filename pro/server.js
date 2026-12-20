const fs = require('node:fs'),
  http = require('node:http'),
  os = require('node:os'),
  crypto = require('node:crypto'),
  path = require('node:path')
const Matchday = require('./web/matchday')
const liveCards = [
  '',
  'Striker',
  'Non-striker',
  'Bowler',
  'Partnership',
  'Match intro',
  'Team comparison',
  'Playing XI',
  'Opposition XI',
  'Batting card',
  'Bowling card',
  'Match result',
  'Player card',
  'Run rate',
  'This over',
  'Last over',
  'Last wicket',
  'Fall of wickets',
  'Extras',
  'Boundaries',
  'Toss',
  'Venue',
  'Bowling analysis',
]
function selection(x) {
  if (
    !x ||
    Object.keys(x).some(
      (k) => !['id', 'card', 'feature', 'profile', 'hidden', 'effects', 'theme', 'hold', 'ip'].includes(k),
    ) ||
    (x.id && !/^\d{5,12}$/.test(x.id)) ||
    !liveCards.includes(x.card || '') ||
    (x.feature && !/^[a-z]+:[a-z0-9]+(?::\d+)?$/.test(x.feature)) ||
    (x.profile && !/^\d+-(bowl|bat)-\d+$/.test(x.profile)) ||
    !Object.hasOwn(Matchday.themes, x.theme)
  )
    throw Error('Invalid display selection')
  return {
    id: String(x.id || ''),
    card: x.card || '',
    feature: String(x.feature || ''),
    profile: String(x.profile || ''),
    hidden: !!x.hidden,
    effects: !!x.effects,
    hold: !!x.hold,
    theme: x.theme,
    ip: String(x.ip || '').slice(0, 60),
  }
}

exports.start = async function (dir, port = 5050) {
  const file = path.join(dir, 'broadcast.json'),
    media = path.join(dir, 'media')
  fs.mkdirSync(media, { recursive: true })
  const day = require('./padne-day').createDirectory(dir)
  const defaults = require('./web/engine').example().style
  let style = { ...defaults },
    teams = [],
    mode = 'Standard',
    rev = 0
  // The older manual scoring workspace is only a source of local artwork.
  try {
    const old = JSON.parse(fs.readFileSync(path.join(dir, 'studio.json'), 'utf8'))
    const cup = old.cups?.find((c) => c.id === 'padne-2332674')
    teams = old.teams.filter((t) => t.cupId === 'padne-2332674')
    style = { ...defaults, ...old.style, logo: cup?.logo || old.style.logo }
    mode = old.mode || mode
  } catch {}
  if (!Object.hasOwn(Matchday.themes, style.theme)) style.theme = 'Neon Strike'
  let settings = selection({ theme: style.theme, hold: true })
  if (fs.existsSync(file)) settings = selection(JSON.parse(fs.readFileSync(file, 'utf8')))
  // Never replay a temporary on-air graphic after a restart.
  Object.assign(settings, { feature: '', card: '', profile: '' })
  function program(next) {
    const theme = next.theme,
      [accent, secondary] = Matchday.themes[theme]
    const feature = next.feature ? Matchday.scene(day.view(), next.feature, teams) : null
    if (next.feature && !feature) throw Error('This item is no longer available. Refresh and choose again.')
    const hero = {
      ...next,
      feature,
      clear: Date.now(),
      until: !next.hold && (feature || next.card) ? Date.now() + 10000 : 0,
    }
    return {
      style: { ...style, ...(theme === style.theme ? {} : { accent, secondary }), theme },
      mode,
      teams,
      hero,
    }
  }
  let state = program(settings)
  // One-way LAN cue. Only the authenticated desk can change the program.
  const viewers = new Set()
  const token = crypto.randomUUID()
  const send = (r, o) => r.end(JSON.stringify(o))
  const local = '127.0.0.1:' + port
  const server = http.createServer(async (q, r) => {
    r.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    )
    r.setHeader('X-Content-Type-Options', 'nosniff')
    r.setHeader('Cache-Control', 'no-store')
    try {
      if (q.url === '/favicon.ico') {
        r.writeHead(204)
        return r.end()
      }
      let p = q.url.split('?')[0],
        admin = q.socket.remoteAddress === '127.0.0.1' && q.headers.host === local
      if (p === '/live') {
        r.writeHead(302, { Location: '/padne-live' })
        return r.end()
      }
      let fn = p.slice(1)
      if (/^\/padne-photo\/[a-f0-9]{64}$/.test(p)) {
        const image = await require('./padne-feed').getPortrait(p.split('/').pop())
        if (!image) {
          r.writeHead(404)
          return r.end()
        }
        r.writeHead(200, { 'Content-Type': image.type, 'Cache-Control': 'private, max-age=3600' })
        return r.end(image.bytes)
      }
      if (p === '/padne-cues' && q.method === 'GET') {
        r.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' })
        r.write('retry: 1500\ndata: ready\n\n')
        viewers.add(r)
        const timer = setInterval(() => r.write(': ping\n\n'), 15000)
        r.on('close', () => {
          clearInterval(timer)
          viewers.delete(r)
        })
        return
      }
      if (p === '/padne-data') {
        r.setHeader('Content-Type', 'application/json')
        return send(r, require('./padne-feed').feed(state))
      }
      if (fn === 'padne-live') {
        fn = 'padne-live.html'
        r.setHeader(
          'Content-Security-Policy',
          "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'",
        )
        r.setHeader('Referrer-Policy', 'no-referrer')
      }
      if (!fn && admin) fn = 'index.html'
      if (
        /^\/media\/[a-f0-9]{64}$/.test(p) ||
        (/^[a-z0-9-]+\.(png|woff2|js|css|html)$/.test(fn) &&
          (!['index.html', 'app.js', 'padne.js', 'matchday.js', 'hub.js', 'hub.css', 'ui.css'].includes(fn) ||
            admin))
      ) {
        let f = p.startsWith('/media/') ? path.join(dir, fn) : path.join(__dirname, 'web', fn)
        if (!fs.existsSync(f)) {
          r.writeHead(404)
          return r.end()
        }
        let type =
          { js: 'text/javascript', css: 'text/css', html: 'text/html', woff2: 'font/woff2' }[
            fn.split('.').pop()
          ] || 'image/png'
        if (type === 'image/png' || type === 'font/woff2')
          r.setHeader('Cache-Control', 'public, max-age=86400')
        r.setHeader('Content-Type', type)
        fs.createReadStream(f).pipe(r)
        return
      }
      if (
        !admin ||
        q.headers['x-studio'] !== token ||
        (q.headers.origin && q.headers.origin !== 'http://' + local)
      ) {
        r.writeHead(403)
        return r.end()
      }
      r.setHeader('Content-Type', 'application/json')
      if (p === '/padne-day') {
        day.refresh(q.method === 'POST')
        return send(r, day.view())
      }
      if (p === '/status')
        return send(r, {
          folder: dir,
          ips: Object.values(os.networkInterfaces())
            .flat()
            .filter((n) => n.family === 'IPv4' && !n.internal)
            .map((n) => n.address + ':' + port),
          routes: ['padne-live'],
        })
      if (p === '/program' && q.method === 'GET')
        return send(r, {
          settings,
          rev,
          branding: teams.map(({ sourceId, code, logo, color }) => ({ sourceId, code, logo, color })),
        })
      if (p === '/program' && q.method === 'POST') {
        const chunks = []
        let size = 0
        for await (const c of q) {
          if ((size += c.length) > 8192) throw Error('Too large')
          chunks.push(c)
        }
        const a = JSON.parse(Buffer.concat(chunks))
        if (a.rev !== rev) {
          r.writeHead(409)
          return r.end('Please reload the studio')
        }
        const next = selection(a.settings)
        const output = program(next)
        fs.writeFileSync(file + '.new', JSON.stringify(next), { flush: true })
        fs.renameSync(file + '.new', file)
        settings = next
        state = output
        for (const viewer of viewers) viewer.write('data: cue\n\n')
        return send(r, ++rev)
      }
      r.writeHead(404)
      r.end()
    } catch (e) {
      r.writeHead(400)
      r.end(e.message)
    }
  })
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, '0.0.0.0', resolve))
  return 'http://' + local + '/#' + token
}
if (require.main === module)
  exports
    .start(process.env.CRICDATA || path.join(__dirname, 'data'), Number(process.env.PORT) || 5050)
    .then(console.log)
