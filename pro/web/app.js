// Padne broadcast desk. Only program selections are writable.
let settings,
  rev,
  branding,
  day,
  net,
  page = 'Match day',
  focusId = '',
  leader = 'runs',
  inning = 0,
  chosenSquad = 0,
  loading = false,
  serial = Promise.resolve(),
  nextSync,
  notice,
  expire,
  offset = 0
const token = location.hash.slice(1),
  dialog = $('dialog'),
  main = $('main')
const nav = {
  'Match day': 'radio',
  Results: 'history',
  Leaders: 'chart-column',
  Squads: 'users',
  Output: 'monitor-up',
}
const cards = [
  'Player card',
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
]
const cardNames = { 'Playing XI': 'Batting lineup', 'Opposition XI': 'Fielding lineup' }
const shortcuts = {
  F6: 'Player card',
  F7: 'Bowler',
  F8: 'Partnership',
  F9: 'Batting card',
  F10: 'Match intro',
}
const ico = (name, n = 18) => `<i data-lucide="${name}" width="${n}" height="${n}"></i>`
const btn = (id, label, icon = '', cls = '', hint = '') =>
  `<button type="button" data-a="${esc(id)}" class="${cls}" title="${esc(hint || label)}">${icon ? ico(icon, 16) : ''}${esc(label)}</button>`
const row = (...a) => `<div class="row">${a.join('')}</div>`
const panel = (label, html, right = '') =>
  `<section class="card"><div class="bar">${label}<div class="push"></div>${right}</div><div class="pad">${html}</div></section>`
const table = (head, rows) =>
  `<div class="statTable"><table><thead><tr>${head.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
const time = (t) =>
  new Date(t).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  })
const date = (d) =>
  d
    ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        timeZone: 'Asia/Kolkata',
      })
    : ''
const side = (t) => Matchday.team(t, branding)
const show = (key, label = 'Show') => btn('show:' + key, label, 'play', 'take')
const tabs = (items, active, prefix) =>
  `<div class="pills">${items.map(([k, name]) => btn(prefix + ':' + k, name, '', k == active ? 'picked' : '')).join('')}</div>`
function modal(title, html) {
  dialog.innerHTML = `<div class="bar">${esc(title)}<div class="push"></div>${btn('cancel', '', 'x', 'plain', 'Close')}</div><div class="pad">${html}</div>`
  icons()
  if (!dialog.open) dialog.showModal()
  dialog.querySelector('input')?.focus()
}
function toast(s) {
  const el = $('#toast')
  el.textContent = s
  el.className = 'show'
  clearTimeout(toast.t)
  toast.t = setTimeout(() => (el.className = ''), 3600)
}
async function api(path, body) {
  const response = await fetch('/' + path, {
    headers: { 'x-studio': token },
    method: body ? 'POST' : 'GET',
    body,
  })
  if (!response.ok) throw Error((await response.text()) || 'Studio unavailable')
  return response.json()
}
function activeIP() {
  return net.ips.includes(settings.ip) ? settings.ip : net.ips[0] || location.host
}
function link() {
  return 'http://' + activeIP() + '/padne-live'
}
function chrome() {
  $('#head').innerHTML =
    `<div class="wordmark">${logo}<b>CricCast</b><em>PRO</em></div><div class="vline"></div><b class="eventName">Star of Padne <span>Broadcast</span></b><div class="push"></div><span id="server"></span>${btn('refresh', '', 'refresh-cw', 'plain', 'Check CricHeroes now')}${btn('copy', 'Copy vMix URL', 'copy', 'outBtn')}${btn('keys', '', 'keyboard', 'plain', 'Broadcast shortcuts')}`
  $('aside').innerHTML =
    Object.entries(nav)
      .map(
        ([label, icon]) =>
          `<button data-a="@${label}" class="${page === label ? 'selected' : ''}">${ico(icon, 21)}<span>${label}</span></button>`,
      )
      .join('') +
    `<div class="push"></div>${btn('clear', 'Clear all', 'power', 'emergency', 'Hide all graphics')}`
  syncLabel()
}
function syncLabel() {
  const text = day.busy
    ? 'Checking CricHeroes…'
    : day.warning || (day.checked ? 'Synced ' + time(day.checked) + ' IST' : 'Saved scorecards')
  if ($('#server')) $('#server').innerHTML = `<i class="led ${day.warning ? 'bad' : ''}"></i>${esc(text)}`
}
function studio() {
  main.innerHTML = `<div id="desk"><div class="leftStack">
  <section class="card monitor"><div class="bar">${ico('monitor-play', 17)}<span id="monitorLabel">Program</span><div class="push"></div><span id="themeLabel">${esc(settings.theme)}</span>${btn('expand', '', 'maximize', 'plain', 'Expand monitor')}</div>
  <div class="screen"><iframe id="heroFrame" title="CricCast output" src="/padne-live"></iframe><div class="canvas" hidden></div></div>
  <div class="pad"><strong id="heroStatus">Checking output…</strong><p id="heroDetails"></p><div class="row" id="strip"></div></div></section>
  <div id="liveControls"></div></div><div class="librarySide" id="library"></div></div>`
  draw()
}
function draw() {
  chrome()
  $('#library').innerHTML = {
    'Match day': matchDay,
    Results: results,
    Leaders: leaders,
    Squads: squads,
    Output: output,
  }[page]()
  drawControls()
  icons()
}
function drawControls() {
  $('#strip').innerHTML =
    btn('return', settings.id ? 'Return to score' : 'Clear graphic', 'rotate-ccw') +
    btn('hide', settings.hidden ? 'Show output' : 'Hide output', settings.hidden ? 'eye' : 'eye-off') +
    btn(
      'duration',
      settings.hold ? 'Hold graphics' : '10 s graphics',
      'timer',
      '',
      'Switch between a 10-second display and holding graphics until cleared',
    )
  $('#themeLabel').textContent = settings.theme
  const current = day.past.find((g) => g.id === settings.id)
  $('#liveControls').innerHTML = settings.id
    ? panel(
        'Match graphics',
        row(...cards.map((c) => btn('card:' + c, cardNames[c] || c))) +
          '<p>Available graphics follow the published scorecard.</p>',
        btn('disconnect', 'Disconnect', 'x', 'plain'),
      )
    : panel(
        'Broadcast graphics',
        `<div class="quickScenes">${[
          ['leaders:runs', 'Top batters', 'star'],
          ['leaders:wickets', 'Top bowlers', 'target'],
          ['results:0', 'Results', 'history'],
        ]
          .map(([k, v, i]) => `<button data-a="show:${k}">${ico(i)}${v}</button>`)
          .join('')}</div>`,
        btn('@Output', 'Output', 'sliders-horizontal', 'plain'),
      )
  if (current && !notice) $('#heroDetails').textContent = current.result
  icons()
  preview()
}
function preview() {
  const root = $('.screen .canvas')
  const last = day.past[0]
  const empty = !settings.hidden && !settings.id && !settings.feature && !!last
  root.hidden = !empty
  $('#monitorLabel').textContent = empty ? 'Preview only' : settings.hidden ? 'Output hidden' : 'Program'
  if (!empty) {
    root.replaceChildren()
    return
  }
  const theme = settings.theme,
    [accent, secondary] = Matchday.themes[theme]
  paint(root, {
    special: Matchday.scene(day, 'result:' + last.id, branding),
    card: 'Tournament',
    style: { theme, accent, secondary, speed: 1, motion: 'Balanced' },
    sponsors: [],
    queue: [],
  })
  $('#heroStatus').textContent = 'Latest result · ' + last.result
  $('#heroDetails').textContent = 'The vMix output is transparent. Select Show to put a graphic on air.'
}
window.addEventListener('message', (e) => {
  if (
    e.origin !== location.origin ||
    e.source !== $('#heroFrame')?.contentWindow ||
    e.data?.source !== 'padne-live'
  )
    return
  notice = e.data
  if ($('.screen .canvas').hidden) {
    $('#heroStatus').textContent = e.data.message
    $('#heroDetails').textContent = e.data.details
  }
  for (const n of document.querySelectorAll('[data-a^="card:"]')) {
    const k = n.dataset.a.slice(5)
    if (e.data.available?.[k] !== undefined) n.disabled = !e.data.available[k]
  }
})
function fixture(g) {
  const past = g.status === 'past',
    live = g.status === 'live'
  return `<article class="game ${live ? 'now' : ''}"><div class="meta">${live ? '<span class="livePill">LIVE</span>' : ''}${esc([date(g.date), g.stage, g.overs ? g.overs + ' overs' : ''].filter(Boolean).join('   ·   '))}<span class="push"></span>#${esc(g.id)}</div>
 ${g.teams.map((t) => `<div class="opponent">${crest(side(t))}<b>${esc(t.name)}</b><span class="push"></span><small>${g.innings?.find((x) => x.teamId === t.id)?.ov || ''}</small><strong>${esc(t.score || '')}</strong></div>`).join('')}
 <div class="gameFoot"><span>${esc(g.result || (past ? 'Completed' : live ? 'In progress' : 'Upcoming'))}</span>${past ? btn('view:' + g.id, 'Scorecard', '', 'plain') + show('result:' + g.id) : show('intro:' + g.id, 'Intro') + btn('connect:' + g.id, live ? 'Show live' : 'Follow', 'radio', 'primary')}</div></article>`
}
const heading = (t, sub, right = '') =>
  `<div class="pagehead"><div><h1>${esc(t)}</h1><p>${esc(sub)}</p></div>${right}</div>`
function matchDay() {
  const pending = day.upcoming
  return (
    heading('Match day', 'Thanveer Ali Memorial Cup  ·  Padne', btn('find', 'Find by link', 'radio')) +
    (day.live.length ? `<div class="card">${day.live.map(fixture).join('')}</div>` : '') +
    (pending.length
      ? panel(
          'Upcoming fixtures',
          pending.map(fixture).join(''),
          row(
            ...Array.from({ length: Math.ceil(pending.length / 6) }, (_, i) =>
              show('schedule:' + i, pending.length > 6 ? 'Page ' + (i + 1) : 'Show schedule'),
            ),
          ),
        )
      : `<div class="card wait">${ico('calendar-days', 25)}<div><b>${day.live.length ? 'No upcoming fixtures' : 'Waiting for the next fixture'}</b><p>New matches appear here as CricHeroes publishes them.</p></div></div>`) +
    `<div class="sectionHead">Recent results  <span>${day.past.length}</span><div class="push"></div>${btn('@Results', 'View all', 'arrow-right', 'plain')}</div>
 <div class="card">${day.past.slice(0, 3).map(fixture).join('') || '<p>No completed matches yet.</p>'}</div>`
  )
}
function results() {
  const g = day.past.find((g) => g.id === focusId)
  if (!g)
    return (
      heading(
        'Results',
        day.past.length + ' completed matches',
        show('results:' + Math.floor(offset / 6), 'Show results'),
      ) +
      '<div class="card">' +
      day.past
        .slice(offset, offset + 6)
        .map(fixture)
        .join('') +
      '</div>' +
      pager(day.past.length, 6)
    )
  const inn = g.innings?.[inning]
  const award = g.award && Matchday.records([g]).players.get(g.award.id)
  let html =
    row(
      btn('back', 'All results', 'arrow-left', 'plain'),
      '<div class="push"></div>',
      show('result:' + g.id, 'Show result'),
    ) +
    `<section class="card full"><div class="meta">${esc(g.stage)}   ·   ${esc(g.overs)} overs   ·   ${date(g.date)}</div><h2>${esc(g.result)}</h2>${g.teams.map((t) => `<div class="opponent">${crest(side(t))}${esc(t.name)}<div class="push"></div>${esc(t.score)}</div>`).join('')}
 ${award ? `<div class="award">${ico('star')}<div>Player of the match<b>${esc(g.award.name)}</b></div><div class="push"></div>${show('player:' + g.id + ':' + award.id, 'Player card')}</div>` : ''}</section>`
  if (!inn) return html + '<p>Detailed figures are pending from CricHeroes.</p>'
  html += tabs(
    g.innings.map((n, i) => [
      i,
      'Innings ' + (i + 1) + ' · ' + side(g.teams.find((t) => t.id === n.teamId) || g.teams[0]).code,
    ]),
    inning,
    'innings',
  )
  for (const k of ['bat', 'bowl']) {
    const x = Matchday.scoreTable(g, inning, k === 'bowl')
    if (!x) continue
    html += panel(x.title, table(x.head, x.rows), show(k + ':' + g.id + ':' + inning))
  }
  if (inn.lineup?.length)
    html += panel(
      'Match lineup',
      '<p>' + inn.lineup.map((p) => esc(p.name)).join(' · ') + '</p>',
      show('lineup:' + g.id + ':' + inning),
    )
  return (
    html +
    panel(
      'Individual player cards',
      row(
        ...[...Matchday.records([g]).players.values()].map((p) =>
          show('player:' + g.id + ':' + p.id, p.name),
        ),
      ),
    )
  )
}
function pager(n, size) {
  return n > size
    ? row(
        offset ? btn('page:' + Math.max(0, offset - size), 'Previous', 'chevron-left') : '',
        '<span class="push"></span>',
        `<span>${offset + 1}–${Math.min(n, offset + size)} of ${n}</span>`,
        offset + size < n ? btn('page:' + (offset + size), 'Next', 'chevron-right') : '',
      )
    : ''
}
function leaders() {
  const x = Matchday.leaders(day, leader, branding)
  return (
    heading('Tournament leaders', x.subtitle) +
    tabs(Object.entries(Matchday.labels), leader, 'leader') +
    panel(
      x.title,
      table(x.head, x.rows),
      x.rows.length ? show('leaders:' + leader, 'Show top ' + Math.min(x.rows.length, 8)) : '',
    ) +
    '<p>Calculated from completed scorecards, including knockout matches.</p>'
  )
}
function squads() {
  const t = day.teams.find((x) => x.id === chosenSquad)
  if (!t)
    return (
      heading(
        'Squads',
        day.teams.length +
          ' teams  ·  ' +
          day.teams.reduce((a, t) => a + t.players.length, 0) +
          ' listed players',
      ) +
      `<div class="squadGrid">${day.teams.map((t) => `<button data-a="squad:${t.id}">${crest(side(t))}<span>${esc(t.name)}<small>${t.players.length ? t.players.length + ' players' : 'Roster pending'}</small></span></button>`).join('')}</div>`
    )
  const players = Matchday.records(day.past).players
  return (
    btn('squad:0', 'All squads', 'arrow-left', 'plain') +
    heading(
      t.name,
      t.players.length ? 'Tournament squad · completed match totals' : 'Roster pending from the organizer',
    ) +
    row(
      ...Array.from({ length: Math.ceil(t.players.length / 12) }, (_, i) =>
        show('squad:' + t.id + ':' + i, t.players.length > 12 ? 'Show page ' + (i + 1) : 'Show squad'),
      ),
    ) +
    (t.players.length
      ? panel(
          crest(side(t)) + ' ' + esc(t.name),
          table(
            ['Player', 'Runs', 'Balls', '6s', 'Wickets'],
            t.players.map((v) => {
              const p = players.get(v.id)
              return [v.name, p?.bat ? p.r : '—', p?.bat ? p.b : '—', p?.bat ? p.s : '—', p?.bowl ? p.w : '—']
            }),
          ),
        )
      : '')
  )
}
function output() {
  return (
    heading('Broadcast output', 'CricCast graphics  ·  Transparent 1920 × 1080') +
    panel(
      'vMix browser source',
      `<p>Add a Web Browser input on your streaming PC. Use the Ethernet address below for every match.</p><div class="row">${net.ips.map((ip) => btn('ip:' + ip, ip, 'network', activeIP() === ip ? 'primary' : '')).join('')}</div>
 ${!net.ips.length ? '<p>No LAN adapter found. This URL works only on this PC.</p>' : ''}<div class="url"><code>${esc(link())}</code>${btn('copy', 'Copy', 'copy', 'primary')}</div><p>The stadium preview stays on this PC.</p>`,
    ) +
    panel(
      'CricCast theme',
      `<div class="themeList">${Object.entries(Matchday.themes)
        .map(
          ([name, [accent]]) =>
            `<button class="sport" style="--tone:${accent}" data-a="theme:${name}">${esc(name)}${name === settings.theme ? ico('check') : ''}</button>`,
        )
        .join('')}</div>`,
    ) +
    panel(
      'Automatic effects',
      row(
        btn('effects', settings.effects ? 'On' : 'Off', 'zap', settings.effects ? 'primary' : ''),
        '<span>Four · Six · Wicket</span>',
      ) +
        '<p>Uses only newly published deliveries. If several balls arrive together, only the most recent can trigger an animation.</p>',
    )
  )
}

function select(patch, clear = true) {
  const run = serial.then(async () => {
    const next = {
      ...settings,
      ...(clear ? { card: '', feature: '', profile: '', hidden: false } : {}),
      ...patch,
    }
    const revision = await api('program', JSON.stringify({ settings: next, rev }))
    settings = next
    rev = revision
    if (dialog.open) dialog.close()
    clearTimeout(expire)
    if ((settings.feature || settings.card) && !settings.hold)
      expire = setTimeout(() => select({}).catch((e) => toast(e.message)), 10020)
    if (page === 'Output') draw()
    else drawControls()
  })
  serial = run.catch(() => {})
  return run
}
async function cardAction(c) {
  if (!settings.id) return toast('Select a match first.')
  const { game } = await api('padne-data')
  if (!game) return toast('Waiting for a scorecard.')
  if (c === 'Player card') {
    if (!game.profiles.length) return toast('No player figures yet.')
    return modal(
      'Choose a performance',
      [game.s.bat, game.s.bowl]
        .map(
          (t) =>
            '<h3>' +
            esc(t.name) +
            '</h3>' +
            row(
              ...game.profiles
                .filter((p) => p.teamId === t.id)
                .map(({ player: p, key, bowl }) =>
                  btn(
                    'profile:' + key,
                    p.name +
                      ' · ' +
                      (bowl ? p.w + '-' + p.r + ' (' + Matchday.ov(p.b) + ' ov)' : p.r + ' (' + p.b + ' b)'),
                    'play',
                  ),
                ),
            ),
        )
        .join(''),
    )
  }
  if (notice?.available?.[c] === false) return toast('Waiting for published figures.')
  return select({ card: c })
}
function browse() {
  $('#library').innerHTML = {
    'Match day': matchDay,
    Results: results,
    Leaders: leaders,
    Squads: squads,
    Output: output,
  }[page]()
  icons()
}
async function action(id) {
  const [a, k] = id.split(':')
  const value = id.slice(a.length + 1)
  if (a.startsWith('@')) {
    page = id.slice(1)
    focusId = ''
    chosenSquad = 0
    offset = 0
    main.scrollTop = 0
    draw()
    return
  }
  switch (a) {
    case 'cancel':
      return dialog.close()
    case 'refresh':
      return sync(true)
    case 'copy':
      await navigator.clipboard.writeText(link())
      return toast('vMix browser URL copied')
    case 'show':
      return select({ feature: value })
    case 'connect':
      return select({ id: k })
    case 'disconnect':
      return select({ id: '' })
    case 'profile':
      return select({ card: 'Player card', profile: k })
    case 'card':
      return cardAction(k)
    case 'hide':
      return select({ hidden: !settings.hidden }, false)
    case 'return':
      return select({})
    case 'clear':
      return select({ hidden: true })
    case 'effects':
      return select({ effects: !settings.effects }, false)
    case 'theme':
      return select({ theme: value }, false)
    case 'ip':
      return select({ ip: value }, false)
    case 'duration':
      return select({ hold: !settings.hold }, false)
    case 'expand':
      return document.fullscreenElement ? document.exitFullscreen() : $('.screen').requestFullscreen()
    case 'keys':
      return modal(
        'Broadcast shortcuts',
        table(
          ['Key', 'Graphic'],
          [
            ...Object.entries(shortcuts),
            ['Esc', 'Return to score'],
            ['Space', 'Hide or show output'],
            ['Ctrl + Shift + X', 'Clear all'],
          ],
        ),
      )
    case 'find':
      return modal(
        'Find a Padne match',
        `<form id="find"><label class="field">CricHeroes ticker link or match ID<input name="source" type="text" required maxlength="512" placeholder="https://webticker.cricheroes.com/modern-edge/…" autocomplete="off"></label><p>This selects a published match for your output. The organizer controls the score.</p><button type="submit" class="primary">Find match</button></form>`,
      )
    case 'view':
      page = 'Results'
      focusId = k
      inning = 0
      break
    case 'page':
      offset = +k
      break
    case 'back':
      focusId = ''
      break
    case 'innings':
      inning = +k
      break
    case 'squad':
      chosenSquad = +k
      break
    case 'leader':
      leader = k
      break
    default:
      return
  }
  main.scrollTop = 0
  chrome()
  browse()
}
document.onsubmit = (e) => {
  e.preventDefault()
  const id = heroId(e.target.elements.source.value)
  if (!id) return toast('Paste an official modern-edge link or a numeric match ID.')
  const past = day.past.find((g) => g.id === id)
  if (past) {
    dialog.close()
    run('view:' + id)
    return
  }
  const fixture = day.upcoming.find((g) => g.id === id)
  if (fixture) {
    dialog.close()
    run('@Match day')
    toast('Fixture found · ' + fixture.teams.map((t) => t.name).join(' vs '))
    return
  }
  run('connect:' + id)
}
function run(id) {
  action(id).catch((e) => toast(e.message))
}
document.onclick = (e) => {
  const n = e.target.closest('[data-a]')
  if (n) run(n.dataset.a)
}
document.onkeydown = (e) => {
  if (!settings || e.repeat || e.isComposing || dialog.open || e.target.closest('input,select')) return
  const id =
    e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'x'
      ? 'clear'
      : e.key === 'Escape'
        ? 'return'
        : e.key === ' '
          ? 'hide'
          : shortcuts[e.key]
            ? 'card:' + shortcuts[e.key]
            : ''
  if (id) {
    e.preventDefault()
    run(id)
  }
}
async function sync(force = false) {
  if (loading) return
  loading = true
  clearTimeout(nextSync)
  try {
    const next = await api('padne-day', force ? '{}' : undefined)
    const change = ['past', 'live', 'upcoming', 'teams'].some(
      (k) => JSON.stringify(day[k]) !== JSON.stringify(next[k]),
    )
    day = next
    if (change) {
      if (!day.past.some((g) => g.id === focusId)) focusId = ''
      if (!day.teams.some((t) => t.id === chosenSquad)) chosenSquad = 0
      browse()
      preview()
    }
    syncLabel()
  } catch {
    day.warning = 'Studio disconnected · retrying'
    syncLabel()
  } finally {
    loading = false
    nextSync = setTimeout(() => sync(), day.busy ? 1800 : day.warning ? 12000 : 60000)
  }
}
window.onresize = () => {
  if (settings) preview()
}
async function prepareClose() {
  await serial
  if (settings && !settings.hidden && (settings.id || settings.feature)) {
    return new Promise((resolve) => {
      const box = document.createElement('dialog')
      box.innerHTML =
        '<div class="pad"><p>Closing CricCast disconnects the vMix output.</p><form method="dialog"><button value="cancel" autofocus>Keep broadcasting</button><button value="exit" class="primary">Close CricCast</button></form></div>'
      document.body.append(box)
      box.onclose = () => {
        resolve(box.returnValue === 'exit')
        box.remove()
      }
      box.showModal()
    })
  }
  return true
}
async function boot() {
  const [config, initial, status] = await Promise.all([api('program'), api('padne-day'), api('status')])
  ;({ settings, rev, branding } = config)
  day = initial
  net = status
  studio()
  nextSync = setTimeout(() => sync(), 1800)
}
boot().catch((e) => modal('Could not load the desk', '<p>' + esc(e.message) + '</p>'))
