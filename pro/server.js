const fs = require('node:fs'),
  http = require('node:http'),
  os = require('node:os'),
  crypto = require('node:crypto'),
  path = require('node:path')
const hash = (b) => crypto.createHash('sha256').update(b).digest('hex')
const routes = ['live', 'scorebar', 'events', 'players', 'fullscreen', 'sponsors', 'logo', 'lowerthird']
exports.start = async function (dir, port = 5050) {
  const file = path.join(dir, 'studio.json'),
    media = path.join(dir, 'media')
  fs.mkdirSync(media, { recursive: true })
  let state = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : null,
    rev = 0
  // Preserve the older file before the first 1.1 save, outside the rolling backups.
  const legacy = file + '.before-1.1'
  if (state && !state.schemaVersion && !fs.existsSync(legacy))
    fs.copyFileSync(file, legacy, fs.constants.COPYFILE_EXCL)
  if (state && (state.schemaVersion || 1) < 3 && !fs.existsSync(file + '.before-2.0'))
    fs.copyFileSync(file, file + '.before-2.0', fs.constants.COPYFILE_EXCL)
  const peers = new Set(),
    token = crypto.randomUUID()
  const send = (r, o) => r.end(JSON.stringify(o))
  const snap = () => JSON.stringify(state?.output ? { ...state.output, clock: Date.now() } : null)
  const local = '127.0.0.1:' + port
  const timer = setInterval(() => {
    for (let r of peers) r.write(': ping\n\n')
  }, 10000)
  timer.unref()
  function asset(b) {
    if (b.length > 2000000 || b.slice(0, 8).toString('hex') !== '89504e470d0a1a0a')
      throw Error('Invalid media')
    let id = hash(b)
    fs.writeFileSync(path.join(media, id), b)
    return '/media/' + id
  }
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
      if (p === '/stream') {
        r.writeHead(200, { 'Content-Type': 'text/event-stream', Connection: 'keep-alive' })
        peers.add(r)
        r.on('close', () => peers.delete(r))
        r.write('retry: 1000\ndata: ' + snap() + '\n\n')
        return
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
      if (routes.includes(fn)) fn = 'overlay.html'
      if (!fn && admin) fn = 'index.html'
      if (
        /^\/media\/[a-f0-9]{64}$/.test(p) ||
        (/^[a-z0-9-]+\.(png|woff2|js|css|html)$/.test(fn) &&
          (!['index.html', 'app.js', 'padne.js', 'hub.js', 'hub.css', 'ui.css'].includes(fn) || admin))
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
      if (p === '/padne-rosters')
        return send(
          r,
          require('./padne-feed')
            .rosters()
            .map((t) => ({ name: t.name, players: t.players.map((p) => ({ name: p.name, id: p.id })) })),
        )
      if (p === '/status')
        return send(r, {
          folder: dir,
          peers: peers.size,
          ips: Object.values(os.networkInterfaces())
            .flat()
            .filter((n) => n.family === 'IPv4' && !n.internal)
            .map((n) => n.address + ':' + port),
          routes: ['padne-live', ...routes],
        })
      if (p === '/state' && q.method === 'GET') return send(r, { state, rev })
      if (p === '/backup') {
        let files = {}
        for (let id of new Set(JSON.stringify(state).match(/[a-f0-9]{64}/g) || []))
          if (fs.existsSync(path.join(media, id))) files[id] = fs.readFileSync(path.join(media, id), 'base64')
        return send(r, { state, files, version: 1 })
      }
      let chunks = [],
        size = 0
      for await (let c of q) {
        if ((size += c.length) > 150e6) throw Error('Too large')
        chunks.push(c)
      }
      const b = Buffer.concat(chunks)
      if (p === '/upload') return send(r, asset(b))
      if (p === '/state' && q.method === 'POST') {
        const a = JSON.parse(b)
        if (a.rev !== rev) {
          r.writeHead(409)
          return r.end('Reload studio before editing')
        }
        if (
          !Array.isArray(a.state?.matches) ||
          !Array.isArray(a.state.teams) ||
          (a.state.active !== -1 && !a.state.matches[a.state.active]) ||
          !a.state.output
        )
          throw Error('Invalid state')
        for (let [id, data] of Object.entries(a.files || {})) {
          if (asset(Buffer.from(data, 'base64')) !== '/media/' + id) throw Error('Invalid file')
        }
        fs.writeFileSync(file + '.new', JSON.stringify(a.state), { flush: true })
        if (state) fs.copyFileSync(file, file + '.bak' + (rev % 5))
        fs.renameSync(file + '.new', file)
        state = a.state
        rev++
        const msg = 'data: ' + snap() + '\n\n'
        for (let peer of peers) peer.write(msg)
        return send(r, rev)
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
