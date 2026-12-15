let D,
  M,
  I,
  S,
  O,
  rev,
  page = 'Studio',
  statusInfo = { ips: [], routes: [], peers: 0 },
  serial = Promise.resolve(),
  failed = false,
  filter = 'All',
  armed = '',
  preview = '',
  lastPress = 0,
  teamId = 0,
  tab = 0
const token = location.hash.slice(1),
  dialog = $('dialog'),
  main = $('main'),
  nav = {
    Studio: 'radio',
    Matches: 'calendar-days',
    Teams: 'users',
    Graphics: 'layers',
    Themes: 'palette',
    Sponsors: 'megaphone',
    Stats: 'chart-column',
    Output: 'monitor-up',
    Shortcuts: 'keyboard',
    Settings: 'settings',
  }
const ico = (name, n = 18) => `<i data-lucide="${name}" width="${n}" height="${n}"></i>`
const btn = (id, label, ic = '', cl = '', title = '') =>
  `<button data-a="${esc(id)}" class="${cl}" title="${esc(title || label.replace(/<[^>]+>/g, ''))}">${ic ? ico(ic) : ''}${label}</button>`
const go = (p, l = p, icon = '', cls = '') => btn('@' + p, l, icon, cls)
const opt = (a, v) =>
  a
    .map((x) => {
      let [k, t] = Array.isArray(x) ? x : [x, x]
      return `<option value="${esc(k)}" ${k == v ? 'selected' : ''}>${esc(t)}</option>`
    })
    .join('')
const field = (name, label, v = '', type = 'text', attr = '') =>
  `<label class="field">${label}${Array.isArray(type) ? `<select name="${name}" ${attr}>${opt(type, v)}</select>` : `<input name="${name}" value="${esc(v)}" type="${type}" ${attr} >`}</label>`
const num = (name, label, v, min = 0, max = 100, step = 1) =>
  field(name, label, v, 'number', `required min="${min}" max="${max}" step="${step}"`)
const file = (id, label) =>
  `<label class="upload">${ico('upload', 15)}${label}<input type=file hidden accept="image/png,image/jpeg,image/webp" data-img="${id}"></label>`
const form = (id, html, label = 'Save changes') =>
  `<form id="${id}">${html}<div class="formend"><button class="primary" type="submit">${ico('check')}${label}</button></div></form>`
const row = (...a) => `<div class="row">${a.join('')}</div>`
const panel = (label, html, right = '') =>
  `<section class="card"><div class="bar">${label}<div class="push"></div>${right}</div><div class="pad">${html}</div></section>`
const table = (rows) =>
  `<div class="scroll"><table>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`
const titles = (t, sub, right = '') =>
  `<div class="pagehead"><div><h1>${esc(t)}</h1><p>${esc(sub)}</p></div>${right}</div>`
const modal = (title, html) => {
  dialog.innerHTML = `<div class="bar">${esc(title)}<div class=push></div>${btn('cancel', '', 'x', 'plain', 'Close')}</div><div class=pad>${html}</div>`
  icons()
  dialog.showModal()
}
function toast(s) {
  let el = $('#toast')
  el.textContent = s
  el.className = 'show'
  clearTimeout(toast.t)
  toast.t = setTimeout(() => (el.className = ''), 3500)
}
async function api(path, body) {
  let res = await fetch('/' + path, { headers: { 'x-studio': token }, method: body ? 'POST' : 'GET', body })
  if (!res.ok) throw Error((await res.text()) || 'Studio connection unavailable')
  return res.json()
}
const defaults = {
  0: '0',
  1: '1',
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  Wd: 'D',
  Nb: 'N',
  B: 'B',
  Lb: 'L',
  W: 'W',
  Pen: 'P',
  swap: 'S',
  line: 'A',
  history: 'H',
  undo: 'Ctrl+Z',
  redo: 'Ctrl+Y',
  bar: 'Space',
  clear: 'Escape',
  panic: 'Ctrl+Shift+X',
  bug: 'G',
  sponsor: 'J',
  expand: 'F11',
  pick: 'K',
  next: 'Shift+I',
  setup: 'Shift+M',
  new: 'Shift+N',
  shot: 'V',
  take: 'T',
  back: 'Q',
  auto: 'Shift+A',
  '!Four': 'F2',
  '!Six': 'F3',
  '!Wicket': 'F4',
  '!Free hit': 'F5',
  '!Player card': 'F6',
  '!Bowler': 'F7',
  '!Partnership': 'F8',
  '!Batting card': 'F9',
  '!Match intro': 'F10',
}
let names = {
  Wd: 'Wide',
  Nb: 'No ball',
  B: 'Byes',
  Lb: 'Leg byes',
  W: 'Wicket',
  Pen: 'Penalty runs',
  swap: 'Swap strike',
  line: 'Set batters & bowler',
  history: 'Edit deliveries',
  undo: 'Undo',
  redo: 'Redo',
  bar: 'Scorebar',
  clear: 'Clear featured graphic',
  panic: 'Clear all outputs',
  bug: 'Corner logo',
  sponsor: 'Sponsor rotation',
  expand: 'Expand monitor',
  pick: 'Choose player',
  next: 'Innings controls',
  setup: 'Match settings',
  new: 'New match',
  auto: 'Cycle automation',
  deck: 'Edit quick graphics',
  take: 'Take preview live',
  back: 'Return to program',
  shot: 'Place last shot',
  more: 'Delivery options',
  team: 'Add team',
  csv: 'Export statistics',
  backup: 'Download backup',
  retire: 'Retire batter',
}
for (let i = 0; i <= 6; i++) names[i] = i + ' runs'
Object.values(family)
  .flat()
  .forEach((c) => (names['!' + c] = c))
Object.keys(nav).forEach((p, j) => {
  names['@' + p] = 'Go to ' + p
  defaults['@' + p] = 'Alt+' + ((j + 1) % 10)
})
function key(id) {
  return D.keys[id] ?? defaults[id] ?? ''
}
const kbd = (id) => (key(id) ? `<kbd>${esc(key(id))}</kbd>` : '')
function combo(e) {
  let k = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key
  if (['Shift', 'Control', 'Alt', 'Meta'].includes(k)) return ''
  return [
    e.ctrlKey ? 'Ctrl' : '',
    e.altKey ? 'Alt' : '',
    e.shiftKey ? 'Shift' : '',
    e.metaKey ? 'Meta' : '',
    k,
  ]
    .filter(Boolean)
    .join('+')
}
function league() {
  let teams = {},
    players = {},
    fixtures = [['Fixture', 'Batting sides', 'Venue']]
  for (let m of D.matches.filter((x) => x.title === M.title && !x.super)) {
    let [a, b] = m.teams.map((j) => {
      let t = D.teams[j]
      return (teams[j] ??= { name: t.name, p: 0, w: 0, l: 0, pts: 0, for: 0, against: 0, fb: 0, ab: 0 })
    })
    let inn = m.innings.map((i) => calc(m, i, D.teams)),
      s = inn.at(-1)
    if (!inn[0].l && !inn[0].r) fixtures.push([m.stage, a.name + ' vs ' + b.name, m.venue])
    if (s.target && s.done) {
      let t = s.bat.name === a.name ? a : b,
        u = t === a ? b : a
      a.p++
      b.p++
      if (s.need === 1) {
        a.pts++
        b.pts++
      } else {
        let w = s.need ? u : t
        w.w++
        w.pts += 2
        ;(w === a ? b : a).l++
      }
      for (let f of inn) {
        let v = f.bat.name === a.name ? a : b,
          h = v === a ? b : a,
          length = f.w >= f.bat.players.length - 1 ? m.overs : f.l / m.bpo
        v.for += f.r
        h.against += f.r
        v.fb += length
        h.ab += length
      }
    }
    for (let f of inn)
      for (let mode of ['batters', 'bowlers'])
        f[mode].forEach((p, j) => {
          const t = mode === 'batters' ? f.bat : f.bowl
          let x = (players[t.code + j] ??= { name: p.name, code: t.code, r: 0, b: 0, w: 0, bb: 0 })
          if (mode === 'batters') {
            x.r += p.r
            x.b += p.b
          } else {
            x.w += p.w
            x.bb += p.b
          }
        })
  }
  const all = Object.values(players),
    nrr = (t) => (t.ab && t.fb ? t.for / t.fb - t.against / t.ab : 0)
  return {
    'Points table': [
      ['Team', 'P', 'W', 'L', 'NRR', 'Pts'],
      ...Object.values(teams)
        .sort((a, b) => b.pts - a.pts || nrr(b) - nrr(a))
        .map((t) => [t.name, t.p, t.w, t.l, nrr(t).toFixed(3), t.pts]),
    ],
    'Top batters': [
      ['Batter', 'Team', 'Runs', 'SR'],
      ...all
        .filter((p) => p.b)
        .sort((a, b) => b.r - a.r)
        .map((p) => [p.name, p.code, p.r, rate(p.r, p.b, 100)]),
    ],
    'Top bowlers': [
      ['Bowler', 'Team', 'Wickets', 'Balls'],
      ...all
        .filter((p) => p.bb)
        .sort((a, b) => b.w - a.w)
        .map((p) => [p.name, p.code, p.w, p.bb]),
    ],
    'Upcoming matches': fixtures,
  }
}
function compute() {
  M = D.matches[D.active]
  I = M.innings.at(-1)
  S = calc(M, I, D.teams)
  let { style, bar, mode, bug, sponsor, sponsors, card, until, selected, text, time } = D
  D.queue = D.queue.filter((e) => e.end > Date.now())
  if (D.until && D.until < Date.now()) {
    card = D.card = ''
    D.until = 0
  }
  O = {
    style,
    bar,
    mode,
    bug,
    sponsor,
    sponsors,
    card,
    until,
    selected,
    text,
    time,
    queue: D.queue,
    s: S,
    bat: I.bat,
    m: { ...M, innings: undefined },
    innings: M.innings.map((i) => calc(M, i, D.teams)),
    league: league(),
  }
  D.output = O
}
function save(files) {
  compute()
  let state = JSON.stringify(D)
  serial = serial
    .then(async () => {
      rev = await api('state', `{"rev":${rev},"state":${state},"files":${JSON.stringify(files || {})}}`)
    })
    .catch((e) => {
      failed = true
      modal(
        'Save failed',
        `<p>${esc(e.message)}. Recent changes may be unsaved. Check disk space and reload the last saved match.</p>${btn('reload', 'Reload', 'refresh-cw')}`,
      )
    })
}
function commit(files) {
  save(files)
  render()
}
function navTo(p) {
  if (document.fullscreenElement) document.exitFullscreen()
  preview = ''
  page = p
  main.scrollTop = 0
  render()
}
function header() {
  $('#head').innerHTML =
    `<div class="wordmark">${logo}<b>CricCast</b><em>PRO</em></div><div class="vline"></div>${btn('@Matches', esc(M.title) + ico('chevron-down', 16), 'trophy', 'matchTitle')}<div class=push></div><span id="server"></span>${go('Output', 'Outputs', 'monitor-up', 'outBtn')}<div class=vline></div>${go('Shortcuts', '', 'keyboard', 'plain')}${go('Settings', '', 'settings', 'plain')}`
  $('aside').innerHTML =
    Object.entries(nav)
      .slice(0, 9)
      .map(([p, ic]) =>
        btn(
          '@' + p,
          ico(ic, 21) + '<span>' + p + '</span>',
          '',
          page === p ? 'selected' : '',
          p + '  ' + key('@' + p),
        ),
      )
      .join('') +
    `<div class=push></div>${btn('panic', ico('power', 21) + '<span>Clear all</span>', '', 'emergency', 'Hide all outputs')}`
  health()
}
function health() {
  const box = $('#server')
  if (box)
    box.innerHTML = `<i class="led ${failed || statusInfo.error ? 'bad' : ''}"></i>${failed ? 'Save failed' : statusInfo.error ? 'Disconnected' : statusInfo.peers ? statusInfo.peers + ' connected' : 'Server online'}`
}
function monitor() {
  return `<div class="screen"><div class="canvas"></div><div class="screenTag">${preview ? 'PREVIEW' : 'PROGRAM'}</div>${btn('expand', '', 'maximize', 'expand', 'Expand monitor')}</div>`
}
function view() {
  let o = O
  if (preview)
    o = {
      ...O,
      until: 0,
      card: group(preview) === 'Events' ? '' : preview,
      queue:
        group(preview) === 'Events'
          ? [{ name: preview, at: previewAt, end: previewAt + D.style.duration * 1000 }]
          : [],
    }
  paint($('.canvas'), o)
}
let previewAt = 0
function batter(p, role, type) {
  return `<button data-a="line" class="player">${portrait(p)}<span>${esc(p.name)}${type === 0 ? '<i class="strike"></i>' : ''}<small>${role}</small></span><b>${type === 2 ? p.w + ' / ' + p.r : p.r}</b><span class="muted">(${type === 2 ? overs(p.b, M.bpo) : p.b})</span></button>`
}
function tile(c) {
  let type = group(c),
    pic = c === 'Player card' ? portrait(player()) : c === 'Bowler' ? portrait(S.q) : '',
    label = ['Player card', 'Bowler', 'Match intro', 'Batting card', 'Partnership'].includes(c)
      ? { 'Player card': 'Player', 'Match intro': 'Versus', 'Batting card': 'Scorecard' }[c] || c
      : c
  return btn(
    '!' + c,
    `<div class="texture" style="--tone:${tones[c] ?? c.length * 25}deg"></div>${kbd('!' + c)}${pic}<span class="sport" style="font-size:${label.length > 11 ? '18px' : label.length > 6 ? '25px' : label.length > 4 ? '31px' : '39px'}">${esc(label)}</span>`,
    '',
    'tile ' +
      (pic ? 'withPhoto ' : '') +
      (D.card === c || D.queue.some((e) => e.name === c) ? 'playing' : ''),
    c,
  )
}
const initialDeck = ['Four', 'Six', 'Wicket', 'Player card', 'Bowler', 'Batting card', 'Match intro']
function studio() {
  let s = S,
    settings = D.style
  let scorekeys = ['0', '1', '2', '3', '4', '6'].map((r) => btn(r, r, '', 'run r' + r)).join('')
  let extras = ['Wd', 'Nb', 'B', 'Lb', 'W']
    .map((k) =>
      btn(
        k,
        esc({ Wd: 'Wide', Nb: 'No ball', B: 'Bye', Lb: 'Leg bye', W: 'Wicket' }[k]) + kbd(k),
        '',
        'extra ' + k,
      ),
    )
    .join('')
  return `<div class="studio"><section class="card monitor"><div class="bar">${ico('monitor-play')}Broadcast monitor <div class=push></div><span class="sub">1080p</span>${btn('expand', '', 'maximize', 'plain', 'Fullscreen')}</div>${monitor()}
 <div class="bar controls">${btn('bar', 'Scorebar <i class="toggle"></i>', 'panel-top', D.bar ? 'on' : '')}${btn('bug', 'Logo <i class="toggle"></i>', 'flag', D.bug ? 'on' : '')}${btn('sponsor', 'Sponsors <i class="toggle"></i>', 'megaphone', D.sponsor ? 'on' : '')}<div class="push"></div>${btn('clear', 'Clear', 'x', 'plain', 'Clear featured graphic')}</div></section>
 <section class="card scoring"><div class="bar">${ico('activity')}Live scoring <div class="push"></div>${btn('undo', '', 'undo-2', 'plain', 'Undo')}${btn('redo', '', 'redo-2', 'plain', 'Redo')}${btn('history', '', 'history', 'plain', 'Delivery history')}${btn('next', '', 'ellipsis', 'plain', 'Innings controls')}</div>
 <div class="scorepad"><div class="summary">${crest(s.bat)}<div><div class="mini">${esc(s.bat.code)} <span>VS</span> ${esc(s.bowl.code)}</div><strong>${s.score}</strong></div><div class="push"></div><div class="right"><b>${s.ov} <small>/ ${M.overs} OV</small></b><div>CRR &nbsp; <em>${s.crr}</em></div></div></div>
 ${s.free || s.target || s.done ? `<div class="chase">${s.free ? 'FREE HIT  •  ' : ''}${esc(s.done ? outcome(s) || 'Innings complete' : s.target ? 'Need ' + s.need + ' from ' + s.left + '   •   RRR ' + s.rrr : 'Next ball')}</div>` : ''}
 <div class="players">${batter(s.p, 'Striker', 0)}${batter(s.u, 'Non-striker', 1)}${batter(s.q, 'Bowler', 2)}${btn('swap', '', 'arrow-right-left', 'swap', 'Swap strike')}</div>
 <div class="thisover"><span>This over</span><div class="dots">${balls(s.over, M.bpo)}</div><div class=push></div>${btn('more', '', 'plus', 'tiny', 'More scoring options')}</div>
 ${s.done ? btn('next', s.target ? 'View result' : 'Start chase', 'arrow-right', 'primary full') : `<div class="runsrow">${scorekeys}</div><div class="extras">${extras}</div>`}</div></section>
 <section class="card quick"><div class="bar">${ico('zap')}Quick graphics${btn('deck', '', 'sliders-horizontal', 'plain', 'Customize quick graphics')}<div class=push></div>${btn('auto', '<i class="led"></i>' + esc(settings.mode) + ' trigger' + ico('chevron-down', 14), '', 'trigger')}<span class="vline"></span>${go('Graphics', 'All graphics ' + ico('chevron-right', 15), '', 'plain purple')}</div><div class="tiles">${(D.quick || initialDeck).map(tile).join('')}</div></section></div>
 <div class="footer">${ico('hard-drive', 14)} Local autosave <span>•</span> ${M.demo ? 'Demo match  /  ' : ''}${esc(M.stage)} <div class=push></div>${esc(settings.theme)} <span>•</span> ${I.bat === M.innings[0].bat ? '1st' : '2nd'} innings</div>`
}
function player() {
  return D.teams[M.teams[D.selected[0]]]?.players[D.selected[1]] || S.p
}
function graphics() {
  let groups = ['All', ...Object.keys(family)]
  return (
    titles(
      'Graphics director',
      'Preview a graphic, then take it to the program output.',
      btn('clear', 'Clear graphic', 'x'),
    ) +
    `<div class="director"><section><div class="card">${monitor()}<div class=bar>${esc(preview || 'Program')}<div class=push></div>${btn('back', 'Program', 'monitor')}${btn('take', 'Take live', 'play', 'primary')}</div></div>
 ${panel('Player card', row(portrait(player()), esc(player().name), '<div class=push></div>', btn('pick', 'Choose player', 'user-round')))}
 ${panel('Presentation', form('copy', field('text', 'Lower third or champion', D.text, 'text', 'maxlength=100') + num('seconds', 'Countdown in seconds', 120, 1, 7200), 'Set text & timer'))}</section><section><div class="tabs">${groups.map((x) => btn('filter:' + x, x, '', filter === x ? 'active' : '')).join('')}</div>
 ${Object.entries(family)
   .filter(([k]) => filter === 'All' || filter === k)
   .map(
     ([k, v]) =>
       `<h3>${k}</h3><div class="library">${v.map((c) => btn('preview:' + c, esc(c) + kbd('!' + c), 'eye', preview === c ? 'active' : '')).join('')}</div>`,
   )
   .join('')}</section></div>`
  )
}
function matches() {
  return (
    titles(
      'Match centre',
      'Fixtures with the same tournament name share a points table.',
      btn('new', 'New match', 'plus', 'primary'),
    ) +
    `<div class="grid2">${D.matches
      .map((m, j) => {
        let s = calc(m, m.innings.at(-1), D.teams)
        return panel(
          esc(m.title),
          `<div class="match">${crest(s.bat)}${esc(s.bat.code)} <b>${s.score}</b><span>vs</span> ${esc(s.bowl.code)}${crest(s.bowl)}</div><p>${esc(m.venue)} · ${m.overs} overs · ${esc(outcome(s) || m.stage)}</p>` +
            row(
              j === D.active
                ? btn('setup', 'Match settings', 'settings')
                : btn('load:' + j, 'Open match', 'arrow-right', 'primary'),
              btn('clone:' + j, 'Rematch', 'refresh-cw'),
            ),
          j === D.active ? '<span class=badge>ACTIVE</span>' : esc(m.stage),
        )
      })
      .join('')}</div>`
  )
}
function teams() {
  let t = D.teams[teamId]
  return (
    titles(
      'Teams & players',
      'Import a team badge or player photo from PNG, JPG or WebP.',
      btn('team', 'Add team', 'plus', 'primary'),
    ) +
    `<div class="tabs">${D.teams.map((a, j) => btn('team:' + j, crest(a) + esc(a.name), '', j === teamId ? 'active' : '')).join('')}</div>` +
    panel(
      esc(t.name),
      row(
        crest(t),
        file('team', 'Import logo'),
        btn('resetImg:team', 'Remove'),
        '<div class=push></div>',
        btn('editTeam', 'Team details', 'pencil'),
        btn('addPlayer', 'Add player', 'plus'),
      ),
    ) +
    `<div class="roster">${t.players.map((p, j) => `<div class="card rosteritem">${portrait(p)}<div><b>${esc(p.name)}</b><p>#${esc(p.no)} · ${esc(p.role)}</p></div><div class="push"></div>${file('p' + j, 'Photo')}${btn('editPlayer:' + j, '', 'pencil', 'plain', 'Edit player')}</div>`).join('')}</div>`
  )
}

const themes = {
  'Neon Strike': ['#9855ff', '#40f4d4', 0],
  'Titan Gold': ['#b58225', '#ffdd62', 128],
  'Hyper Arena': ['#1260d4', '#5af4ff', 298],
}
function appearance() {
  let v = D.style
  return (
    titles('Broadcast themes', 'All graphics use your saved palette and texture.') +
    `<div class="themes">${Object.entries(themes)
      .map(([name, [a, b, h]]) =>
        btn(
          'theme:' + name,
          `<div class="texture" style="--hue:${h}deg"></div><span class=sport>${name}</span>${v.theme === name ? ico('check') : ''}`,
          '',
          'tile',
        ),
      )
      .join(
        '',
      )}</div><div class="grid2">${monitor()}${panel('Customize output', form('look', row(field('accent', 'Accent', v.accent, 'color'), field('secondary', 'Highlight', v.secondary, 'color'), field('mode', 'Scorebar', D.mode, ['Standard', 'Compact'])) + row(num('size', 'Scale %', v.size, 50, 112), num('bottom', 'Bottom margin %', v.bottom, 0, 80), num('speed', 'Motion speed', v.speed, 0.5, 2, 0.1)) + row(file('logo', 'Corner logo'), file('texture', 'Panel texture'), btn('resetImg:texture', 'Default texture'))))}</div>`
  )
}
function sponsors() {
  return (
    titles(
      'Sponsor rotation',
      'Use a rotating corner placement or attach a brand to a scoring event.',
      btn('sponsor', D.sponsor ? 'Stop rotation' : 'Start rotation', 'megaphone', 'primary'),
    ) +
    panel(
      'New sponsor',
      form(
        'spon',
        row(
          field('name', 'Sponsor name', '', 'text', 'required maxlength=30'),
          field('event', 'Placement', 'Rotation', ['Rotation', ...family.Events]),
        ),
        'Add sponsor',
      ),
    ) +
    `<div class=grid2>${D.sponsors.map((s, j) => panel(esc(s.name), row(img(s.logo, 'crest'), file('s' + j, 'Upload logo'), btn('delS:' + j, 'Remove', 'trash-2')), esc(s.event))).join('')}</div>`
  )
}
function stats() {
  return (
    titles(
      'Tournament statistics',
      M.title + ' · Matches grouped by tournament name',
      btn('csv', 'Export CSV', 'download'),
    ) +
    `<div class=grid2>${Object.entries(league())
      .map(([k, v]) => panel(k, table(v), btn('!' + k, 'Take', 'play')))
      .join(
        '',
      )}${panel('Batting • ' + esc(S.bat.code), table([['Player', 'Runs', 'Balls', '4', '6', 'SR'], ...S.batters.map((p) => [p.name, p.r, p.b, p.f, p.s, rate(p.r, p.b, 100)])]))}${panel('Bowling • ' + esc(S.bowl.code), table([['Player', 'Ov', 'R', 'W', 'Econ'], ...S.bowlers.map((p) => [p.name, overs(p.b, M.bpo), p.r, p.w, rate(p.r, p.b, M.bpo)])]))}</div>`
  )
}
function outputs() {
  let ip = statusInfo.ips[tab] || location.host
  return (
    titles(
      'Overlay outputs',
      'Read-only web browser sources on your local network.',
      btn('refresh', 'Refresh', 'refresh-cw'),
    ) +
    panel(
      'vMix Pro',
      `<p>Connect both PCs to the same trusted Ethernet network. Allow CricCast Pro through Windows Firewall on private networks only. In vMix choose Add Input → Web Browser. Paste the Live URL, set 1920 × 1080 and activate the overlay channel.</p><p>Use the combined Live feed or individual layers. Connected browsers include test clients and do not confirm that a layer is on air. ${statusInfo.ips.length ? '' : 'No network adapter detected. This address only works locally.'}</p><div class="tabs">${statusInfo.ips.map((ip, j) => btn('ip:' + j, ip, 'network', j === tab ? 'active' : '')).join('')}</div>`,
    ) +
    panel(
      'Browser sources',
      statusInfo.routes
        .map(
          (p, j) =>
            `<div class="url"><b>${p === 'live' ? 'Live • combined' : p}</b><code>http://${esc(ip)}/${p}</code>${btn('copy:' + j, 'Copy URL', 'copy')}</div>`,
        )
        .join(''),
    )
  )
}
function shortcuts() {
  return (
    titles(
      'Keyboard shortcuts',
      'Click a binding, then press the new combination. Shortcuts work while the studio window is focused.',
      row(
        btn('saveKeys', 'Export', 'download'),
        '<label class=upload>Import<input type=file id=readKeys hidden accept=".json"></label>',
        btn('reset', 'Restore defaults', 'rotate-ccw'),
      ),
    ) +
    `<div class="card pad bindings">${Object.entries(names)
      .map(
        ([id, label]) =>
          `<div class="row binding">${esc(label)}<div class=push></div>${btn('bind:' + id, esc(key(id) || 'Assign'))}${btn('unbind:' + id, '', 'x', 'plain', 'Unbind')}</div>`,
      )
      .join('')}</div>`
  )
}
function settings() {
  let v = D.style
  return (
    titles('Studio settings', 'CricCast Pro 1.0 • Local production workspace') +
    `<div class=grid2>${panel(
      'Graphics automation',
      form(
        'prefs',
        row(
          field('mode', 'Trigger mode', v.mode, ['Auto', 'Semi', 'Manual']),
          field('sound', 'Output audio cue', +v.sound, [
            [0, 'Off'],
            [1, 'On'],
          ]),
        ) +
          row(
            num('duration', 'Event seconds', v.duration, 1, 12, 0.5),
            num('cardTime', 'Cards • 0 holds', v.cardTime, 0, 300),
            num('interval', 'Rotation seconds', v.interval || 15, 3, 300),
          ) +
          '<p>Auto includes milestones and extras. Semi triggers boundaries and wickets. Manual waits for your cue.</p>',
      ),
    )}${panel('Backup & restore', '<p>Save all teams, matches, photos, sponsors, themes and shortcuts. Restore only trusted CricCast backups. Restoration replaces this workspace.</p>' + row(btn('backup', 'Export backup', 'download'), `<label class=upload>${ico('upload')}Restore<input id=restore type=file accept=".json" hidden></label>`) + '<p>Photos and scores are local. A copy on another drive is recommended before every match.</p>')}</div>`
  )
}
function render() {
  let scroll = main.scrollTop
  header()
  main.innerHTML = {
    Studio: studio,
    Graphics: graphics,
    Matches: matches,
    Teams: teams,
    Themes: appearance,
    Sponsors: sponsors,
    Stats: stats,
    Output: outputs,
    Shortcuts: shortcuts,
    Settings: settings,
  }[page]()
  main.scrollTop = scroll
  icons()
  if ($('.canvas')) view()
}
function refreshStudio() {
  if (page !== 'Studio') return render()
  let wrap = document.createElement('div')
  wrap.innerHTML = studio()
  for (let sel of ['.scoring', '.controls', '.tiles', '.footer', '.trigger'])
    $(sel).replaceWith(wrap.querySelector(sel))
  icons()
  view()
}
function update() {
  save()
  refreshStudio()
}
function enqueue(name) {
  let at = Math.max(Date.now(), D.queue.at(-1)?.end || 0)
  D.queue.push({ name, at, end: at + D.style.duration * 1000 })
}
function take(c) {
  preview = ''
  if (group(c) === 'Events') enqueue(c)
  else {
    D.card = D.card === c ? '' : c
    D.until = D.style.cardTime && c !== 'Countdown' ? Date.now() + D.style.cardTime * 1000 : 0
    if (c === 'Countdown' && D.time < Date.now()) D.time = Date.now() + 120000
  }
  update()
}
function clearAll(all = false) {
  preview = ''
  D.card = ''
  D.queue = []
  D.until = 0
  if (all) D.bar = D.bug = D.sponsor = false
}
function choose(arr, hide = []) {
  return arr.flatMap((p, j) => (hide.includes(j) || p.out ? [] : [[j, p.name]]))
}
function lineDialog(over = false) {
  let opts = choose(S.bowlers, over && S.bowlers.length > 1 ? [S.z] : []).sort(
    ([a], [b]) => S.bowlers[a].b - S.bowlers[b].b,
  )
  modal(
    over ? 'Over complete • Next bowler' : 'Players on field',
    form(
      'line',
      field('x', 'Striker', S.x, choose(S.batters)) +
        field('y', 'Non-striker', S.y, choose(S.batters)) +
        field('z', 'Bowler', over ? -1 : S.z, opts) +
        `<p>Bowler limit ${M.limit || 'unlimited'} overs. Verify any local exceptions before continuing.</p>`,
      'Set players',
    ),
  )
}
function deliver(d) {
  if (S.newOver && d.r != null) {
    lineDialog(true)
    return
  }

  if (S.done) return act('next')
  let s = calc(M, { ...I, balls: [...I.balls, d] }, D.teams)
  I.balls.push(d)
  I.redo = []
  if (d.kind !== undefined || d.r !== undefined) {
    for (let c of s.events)
      if (D.style.mode === 'Auto' || (D.style.mode === 'Semi' && ['Four', 'Six', 'Wicket'].includes(c)))
        enqueue(c)
  }
  dialog.close()
  update()
  if (!S.done && S.newOver && d.r !== undefined) lineDialog(true)
}
function moreDelivery(k = '') {
  if (S.done) return innings()
  if (S.newOver) return lineDialog(true)

  let opts = choose(S.batters, [S.x, S.y])
  modal(
    k === 'W' ? 'Record wicket' : 'Delivery details',
    form(
      'delivery',
      row(
        field('kind', 'Delivery', k === 'W' ? '' : k, [
          ['', 'Legal ball'],
          ['Wd', 'Wide'],
          ['Nb', 'No ball'],
          ['B', 'Byes'],
          ['Lb', 'Leg byes'],
          ['Pen', 'Penalty'],
        ]),
        num('r', 'Runs excluding penalty', k === 'Pen' ? 5 : 0, 0, 50),
      ) +
        field('type', 'Run attribution', 'bat', [
          ['bat', 'Bat / default'],
          ['byes', 'No ball + byes'],
          ['run', 'All run (no boundary)'],
        ]) +
        field('out', 'Dismissal', k === 'W' ? 'Bowled' : '', [
          ['', 'None'],
          'Bowled',
          'Caught',
          'LBW',
          'Run out',
          'Stumped',
          'Hit wicket',
          'Obstructing',
          'Retired out',
        ]) +
        row(
          field('other', 'Dismissed', 0, [
            [0, 'Striker'],
            [1, 'Non-striker'],
          ]),
          field('next', 'Incoming batter', -1, opts.length ? opts : [[-1, 'All out']]),
        ) +
        '<p>Wide and no-ball penalties are added automatically. Enter additional runs only. For penalties enter the full award.</p>',
      'Confirm delivery',
    ),
  )
}
function matchForm(src, edit = false) {
  let m = src || {
    title: M.title,
    stage: 'Match ' + (D.matches.length + 1),
    venue: M.venue,
    teams: [0, 1],
    overs: 20,
    bpo: 6,
    pp: 6,
    limit: 4,
    nb: 1,
    wide: 1,
    free: true,
    toss: 0,
    choice: 'Bat',
  }
  const opts = D.teams.map((t, j) => [j, t.name]),
    lock = edit && (I.balls.length || M.innings.length > 1) ? 'disabled' : ''
  modal(
    edit ? 'Match settings' : 'New match',
    form(
      edit ? 'editMatch' : 'newMatch',
      field('title', 'Tournament', m.title, 'text', 'required maxlength=55') +
        row(
          field('stage', 'Fixture', m.stage, 'text', 'required maxlength=50'),
          field('venue', 'Venue', m.venue, 'text', 'required maxlength=65'),
        ) +
        row(field('a', 'Team A', m.teams[0], opts, lock), field('b', 'Team B', m.teams[1], opts, lock)) +
        row(
          field(
            'toss',
            'Toss winner',
            m.toss,
            [
              [0, 'Team A'],
              [1, 'Team B'],
            ],
            lock,
          ),
          field('choice', 'Decision', m.choice, ['Bat', 'Bowl'], lock),
        ) +
        row(
          field('format', 'Format', m.overs, [
            [5, 'T5'],
            [10, 'T10'],
            [20, 'T20'],
            [50, 'ODI'],
            [0, 'Custom'],
          ]),
          num('overs', 'Overs', m.overs, 1, 100),
          num('bpo', 'Balls per over', m.bpo, 1, 12),
        ) +
        row(
          num('pp', 'Powerplay overs', m.pp, 0, 100),
          num('limit', 'Bowler limit', m.limit, 0, 100),
          field('free', 'Free hit', +m.free, [
            [1, 'On'],
            [0, 'Off'],
          ]),
        ) +
        row(
          field('officials', 'Umpires', m.officials || '', 'text', 'maxlength=66'),
          field('crew', 'Commentators', m.crew || '', 'text', 'maxlength=66'),
        ) +
        row(num('nb', 'No-ball penalty', m.nb, 0, 10), num('wide', 'Wide penalty', m.wide, 0, 10)),
      edit ? 'Save match' : 'Create match',
    ),
  )
}
function innings() {
  modal(
    'Innings controls',
    `<h2>${esc(S.bat.name)} · ${S.score} (${S.ov})</h2><p>${esc(outcome(S) || M.stage)}</p>` +
      row(
        btn('shot', 'Place last shot', 'target'),
        btn('line', 'Set players'),
        btn('retire', 'Retire striker'),
        btn('history', 'History'),
      ) +
      (I.target
        ? form('target', num('target', 'Revised target', I.target, 1, 9999), 'Set target') +
          (S.done ? btn('super', 'New super over', 'zap') : btn('closeInn', 'Close innings', 'flag'))
        : form('chase', num('target', 'Chase target', S.r + 1, 1, 9999), 'End innings & start chase')) +
      (M.innings.length > 1 && !I.balls.length ? btn('backInn', 'Return to first innings', 'undo-2') : ''),
  )
}
function historyDialog() {
  modal(
    'Delivery history',
    `<p>Choose a delivery to correct its runs or type. Undo to change a dismissal or player selection.</p>` +
      I.balls
        .map((d, j) =>
          btn(
            'edit:' + j,
            '#' +
              (j + 1) +
              '   ' +
              esc(
                d.set
                  ? 'Player selection'
                  : d.swap
                    ? 'Swap strike'
                    : d.retire != null
                      ? 'Retirement'
                      : (d.kind || 'Ball') + '   ' + d.r + '   ' + (d.out || ''),
              ),
            d.r != null ? 'pencil' : 'history',
            'hist',
          ),
        )
        .reverse()
        .join(''),
  )
}
let editing = 0,
  restoring
function download(name, data, type = 'application/json') {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
function switchMatch(j) {
  D.active = j
  clearAll()
  D.bar = true
  let m = D.matches[j]
  D.selected = [m.innings.at(-1).bat, calc(m, m.innings.at(-1), D.teams).x]
  page = 'Studio'
  commit()
}
function act(id) {
  let [a, k] = id.split(':'),
    j = +k,
    t = D.teams[teamId]
  if (a === 'reload') return location.reload()
  if (a === 'cancel') {
    armed = ''
    return dialog.close()
  }
  if (failed) return
  if (id.startsWith('@')) return navTo(id.slice(1))
  if (id.startsWith('!')) return take(id.slice(1))
  if (/^[0-6]$/.test(id)) return deliver({ r: +id })
  if (['Wd', 'Nb', 'B', 'Lb', 'W', 'Pen', 'more'].includes(a)) return moreDelivery(a === 'more' ? '' : a)
  switch (a) {
    case 'deck':
      return modal(
        'Customize quick graphics',
        form(
          'deck',
          (D.quick || initialDeck)
            .map((c, j) => field('slot' + j, 'Slot ' + (j + 1), c, Object.values(family).flat()))
            .join(''),
          'Save quick graphics',
        ),
      )
    case 'expand':
      if (document.fullscreenElement) document.exitFullscreen()
      else $('.screen')?.requestFullscreen()
      return
    case 'clear':
      clearAll()
      break
    case 'panic':
      clearAll(true)
      break
    case 'auto':
      D.style.mode = { Auto: 'Semi', Semi: 'Manual', Manual: 'Auto' }[D.style.mode]
      break
    case 'bar':
    case 'bug':
    case 'sponsor':
      if (a === 'sponsor' && !D.sponsor && !D.sponsors.some((x) => x.event === 'Rotation'))
        return navTo('Sponsors')
      D[a] = !D[a]
      break
    case 'swap':
      return deliver({ swap: true })
    case 'line':
      return lineDialog()
    case 'shot': {
      let last = I.balls.findLast((d) => d.r != null)
      if (!last || !last.r || last.byes || (last.kind && last.kind !== 'Nb'))
        return toast('Mark a shot after scoring runs off the bat.')
      modal(
        'Place last shot',
        '<p>Click the field to mark where the ball finished. The bowler is at the top.</p><div id="fieldMap"><i></i></div>',
      )
      $('#fieldMap').onclick = (e) => {
        let rect = e.currentTarget.getBoundingClientRect()
        last.shot = [
          (100 * (e.clientX - rect.left)) / rect.width,
          (100 * (e.clientY - rect.top)) / rect.height,
        ]
        dialog.close()
        update()
        toast('Shot added to wagon wheel')
      }
      return
    }
    case 'next':
      return innings()
    case 'retire':
      return modal(
        'Retire striker',
        form(
          'retire',
          field('next', 'Incoming batter', -1, choose(S.batters, [S.x, S.y]), 'required'),
          'Retire hurt',
        ),
      )
    case 'undo':
    case 'redo': {
      let [src, dest] = a === 'undo' ? [I.balls, I.redo] : [I.redo, I.balls]
      if (!src.length) return toast('Nothing to ' + a)
      dest.push(src.pop())
      clearAll()
      break
    }
    case 'history':
      return historyDialog()
    case 'edit': {
      let d = I.balls[j]
      if (d.r == null) return toast('Undo this selection from Live scoring')
      editing = j
      return modal(
        'Edit delivery ' + (j + 1),
        form(
          'correction',
          field('kind', 'Type', d.kind || '', [['', 'Legal'], 'Nb', 'Wd', 'B', 'Lb', 'Pen']) +
            num('r', 'Runs excluding penalty', d.r, 0, 50),
          'Recalculate',
        ),
      )
    }
    case 'closeInn':
      if (!confirm('Close this innings and calculate the result?')) return
      I.closed = true
      break
    case 'backInn':
      M.innings.pop()
      break
    case 'super':
      return matchForm({ ...M, overs: 1, limit: 1, pp: 0, stage: 'Super over' })
    case 'setup':
      return matchForm(M, true)
    case 'new':
      return matchForm()
    case 'clone':
      return matchForm({ ...D.matches[j], stage: 'Match ' + (D.matches.length + 1) })
    case 'load':
      return switchMatch(j)
    case 'team':
      if (k == null && page !== 'Teams') navTo('Teams')
      if (k != null) {
        teamId = j
        return render()
      }
    case 'editTeam': {
      let x = a === 'team' ? { name: '', code: '', color: '#8844ff' } : t
      return modal(
        a === 'team' ? 'Add team' : 'Team details',
        form(
          a,
          field('name', 'Team name', x.name, 'text', 'required maxlength=28') +
            row(
              field('code', 'Short code', x.code, 'text', 'required maxlength=4'),
              field('color', 'Team color', x.color, 'color'),
            ) +
            (a === 'team'
              ? '<label class="field">Playing squad • one name per line<textarea required name="players" rows="9" placeholder="Enter 2–11 names"></textarea></label>'
              : ''),
        ),
      )
    }
    case 'addPlayer':
    case 'editPlayer': {
      editing = k == null ? -1 : j
      let p = t.players[j] || { name: '', no: t.players.length + 1, role: 'Batter' }
      return modal(
        'Player details',
        form(
          'player',
          field('name', 'Display name', p.name, 'text', 'required maxlength=35') +
            row(
              num('no', 'Shirt number', p.no, 0, 999),
              field('role', 'Role', p.role, ['Batter', 'Bowler', 'All-rounder', 'Wicketkeeper', 'Captain']),
            ) +
            (editing >= 0 ? row(file('p' + j, 'Import photo'), btn('resetImg:p' + j, 'Remove photo')) : ''),
        ),
      )
    }
    case 'resetImg':
      return setImg(k, '')
    case 'pick':
      return modal(
        'Choose player',
        form(
          'pick',
          field(
            'who',
            'Featured player',
            D.selected.join('-'),
            M.teams.flatMap((idx, n) =>
              D.teams[idx].players.map((p, l) => [n + '-' + l, D.teams[idx].code + ' • ' + p.name]),
            ),
          ),
          'Select player',
        ),
      )
    case 'preview':
      preview = k
      previewAt = Date.now()
      return render()
    case 'back':
      preview = ''
      return render()
    case 'take':
      if (!preview) return toast('Select a graphic to preview')
      D.card = ''
      return take(preview)
    case 'filter':
      filter = k
      return render()
    case 'theme':
      ;[D.style.accent, D.style.secondary] = themes[k]
      D.style.theme = k
      break
    case 'delS':
      if (!confirm('Remove this sponsor?')) return
      D.sponsors.splice(j, 1)
      break
    case 'ip':
      tab = j
      return render()
    case 'refresh':
      return ping().then(render)
    case 'copy':
      return navigator.clipboard
        .writeText('http://' + (statusInfo.ips[tab] || location.host) + '/' + statusInfo.routes[j])
        .then(() => toast('Browser URL copied'))
    case 'bind':
      armed = k
      return modal(
        names[k],
        '<h2>Press a key combination</h2><p>Use the close button to cancel. Windows reserves some combinations.</p>',
      )
    case 'unbind':
      D.keys[k] = ''
      break
    case 'saveKeys':
      return download(
        'CricCast-Shortcuts.json',
        JSON.stringify({ type: 'CricCast shortcut map', keys: D.keys, quick: D.quick || initialDeck }),
      )
    case 'reset':
      if (!confirm('Reset all keyboard shortcuts?')) return
      D.keys = {}
      break
    case 'backup':
      return serial
        .then(() => api('backup'))
        .then((b) => download('CricCast-' + Date.now() + '.json', JSON.stringify(b)))
    case 'csv':
      return download(
        'CricCast-Stats.csv',
        Object.entries(league())
          .map(([name, data]) =>
            [
              name,
              ...data.map((r) =>
                r
                  .map(
                    (x) =>
                      '"' +
                      String(x)
                        .replace(/^[=+@-]/, "'$&")
                        .replaceAll('"', '""') +
                      '"',
                  )
                  .join(','),
              ),
            ].join('\r\n'),
          )
          .join('\r\n\r\n'),
        'text/csv',
      )
    default:
      return
  }
  dialog.close()
  update()
}

function submit(f) {
  const x = Object.fromEntries(new FormData(f)),
    t = D.teams[teamId]
  let { name, role, code } = x
  switch (f.id) {
    case 'deck':
      D.quick = Object.values(x)
      break
    case 'delivery':
      if (+x.other && x.out && !['Run out', 'Obstructing'].includes(x.out))
        throw Error('Select the striker for this dismissal.')
      if (x.out && +x.r && x.out !== 'Run out' && x.out !== 'Obstructing')
        throw Error('Check runs for this dismissal.')
      if (x.out && x.kind === 'Pen') throw Error('Record penalties separately.')
      return deliver({
        kind: x.kind,
        r: +x.r,
        run: x.type === 'run',
        byes: x.kind === 'Nb' && x.type === 'byes',
        out: x.out,
        other: !!+x.other,
        next: +x.next,
      })
    case 'line':
      if (x.x == null || x.y == null || x.z == null || x.x === x.y)
        throw Error('Select two different batters and a bowler.')
      if (M.limit && S.bowlers[x.z].b >= M.limit * M.bpo && !confirm('Override the bowler limit?')) return
      return deliver({ set: [+x.x, +x.y, +x.z] })
    case 'retire':
      if (!x.next) throw Error('No eligible batter')
      return deliver({ retire: +x.next })
    case 'correction': {
      let a = structuredClone(I)
      Object.assign(a.balls[editing], { r: +x.r, kind: x.kind })
      calc(M, a, D.teams)
      I.balls = a.balls
      I.redo = []
      clearAll()
      break
    }
    case 'target':
      calc(M, { ...I, target: +x.target }, D.teams)
      I.target = +x.target
      break
    case 'chase':
      if (!S.done && !confirm('End the first innings now?')) return
      M.innings.push(newInnings(1 - I.bat, +x.target))
      D.selected = [1 - I.bat, 0]
      clearAll()
      dialog.close()
      commit()
      return lineDialog()
    case 'newMatch':
    case 'editMatch': {
      let edit = f.id === 'editMatch',
        toss = +(x.toss ?? M.toss),
        choice = x.choice ?? M.choice,
        teams = x.a != null ? [+x.a, +x.b] : M.teams
      if (teams[0] === teams[1]) throw Error('Select two different teams.')
      let m = {
        teams,
        toss,
        choice,
        crew: x.crew,
        officials: x.officials,
        title: x.title.trim(),
        venue: x.venue.trim(),
        stage: x.stage.trim(),
        free: !!+x.free,
        super: x.stage === 'Super over',
        innings: edit && x.a == null ? M.innings : [newInnings(choice === 'Bat' ? toss : 1 - toss)],
      }
      for (let k of ['overs', 'bpo', 'pp', 'limit', 'nb', 'wide']) m[k] = +x[k]
      m.pp = Math.min(m.overs, m.pp)
      for (let i of m.innings) calc(m, i, D.teams)
      if (edit) D.matches[D.active] = m
      else D.matches.push(m)
      dialog.close()
      switchMatch(edit ? D.active : D.matches.length - 1)
      if (!edit) lineDialog()
      return
    }
    case 'team':
    case 'editTeam': {
      code = code.trim().toUpperCase()
      if (
        !code ||
        !name.trim() ||
        D.teams.some((a, j) => (f.id === 'team' || teamId !== j) && (a.code === code || a.name === name))
      )
        throw Error('Use a unique name and code.')
      let obj = { name, code, color: x.color }
      if (f.id === 'team') {
        let players = x.players
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((name, j) => ({ name: name.slice(0, 35), role: 'Batter', no: j + 1, photo: '' }))
        if (players.length < 2 || players.length > 11) throw Error('Enter 2 to 11 players.')
        teamId = D.teams.push({ ...obj, players }) - 1
      } else Object.assign(t, obj)
      break
    }
    case 'player':
      if (editing < 0 && t.players.length >= 11)
        throw Error('This squad already has 11 players. Edit a player instead.')
      if (
        editing < 0 &&
        D.matches.some((m) => m.teams.includes(teamId) && m.innings.some((i) => i.balls.length))
      )
        throw Error('Squad size is locked after play begins. Create a new team for a different roster.')
      t.players[editing < 0 ? t.players.length : editing] = { ...t.players[editing], name, role, no: +x.no }
      break
    case 'pick':
      D.selected = x.who.split('-').map(Number)
      break
    case 'look':
      Object.assign(D.style, {
        accent: x.accent,
        secondary: x.secondary,
        size: +x.size,
        bottom: +x.bottom,
        speed: +x.speed,
      })
      D.mode = x.mode
      break
    case 'prefs':
      Object.assign(D.style, {
        mode: x.mode,
        sound: !!+x.sound,
        duration: +x.duration,
        cardTime: +x.cardTime,
        interval: +x.interval,
      })
      break
    case 'copy':
      D.text = x.text
      D.time = Date.now() + x.seconds * 1000
      break
    case 'spon':
      if (x.event !== 'Rotation' && D.sponsors.some((a) => a.event === x.event))
        throw Error('Remove the current sponsor for this event first.')
      D.sponsors.push({ ...x, logo: '' })
      break
  }
  dialog.close()
  commit()
  toast('Saved')
}
function setImg(id, url) {
  if (id === 'team') D.teams[teamId].logo = url
  else if (id.startsWith('p')) D.teams[teamId].players[+id.slice(1)].photo = url
  else if (id.startsWith('s')) D.sponsors[+id.slice(1)].logo = url
  else D.style[id] = url
  dialog.close()
  commit()
  toast(url ? 'Image imported' : 'Image removed')
}
document.onchange = async (e) => {
  const el = e.target
  if (el.name === 'format' && +el.value) {
    let n = +el.value
    for (let [k, v] of Object.entries({
      overs: n,
      pp: n === 20 ? 6 : Math.ceil(n / 5),
      limit: Math.ceil(n / 5),
    }))
      el.form.elements[k].value = v
  }
  if (!el.files?.length) return
  let f = el.files[0]
  try {
    if (el.id === 'readKeys') {
      let o = JSON.parse(await f.text())
      if (
        o.type !== 'CricCast shortcut map' ||
        !Array.isArray(o.quick) ||
        o.quick.length !== 7 ||
        !o.quick.every((c) => Object.values(family).flat().includes(c)) ||
        !Object.entries(o.keys).every(
          ([k, v]) => Object.hasOwn(names, k) && typeof v === 'string' && v.length < 48,
        )
      )
        throw Error('Invalid shortcut profile')
      let keys = Object.keys(names)
        .map((k) => o.keys[k] ?? defaults[k])
        .filter(Boolean)
      if (keys.length !== new Set(keys).size) throw Error('Shortcut conflict in profile')
      if (confirm('Replace current shortcuts and quick graphics?')) {
        D.keys = o.keys
        D.quick = o.quick
        commit()
      }
      return
    }
    if (el.id === 'restore') {
      let b = JSON.parse(await f.text())
      if (
        b.version !== 1 ||
        !Array.isArray(b.state?.teams) ||
        !Array.isArray(b.state?.matches) ||
        !b.state.matches[b.state.active]
      )
        throw Error('Invalid backup')
      for (let m of b.state.matches) for (let i of m.innings) calc(m, i, b.state.teams)
      if (!confirm('Replace all matches, teams and settings from this backup?')) return
      D = b.state
      teamId = 0
      clearAll(true)
      commit(b.files)
      return
    }
    if (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 16000000)
      throw Error('Choose a JPG, PNG or WebP under 16 MB.')
    let b = await createImageBitmap(f),
      canvas = document.createElement('canvas'),
      s = Math.min(1, (el.dataset.img === 'texture' ? 1280 : 640) / Math.max(b.width, b.height))
    canvas.width = Math.max(1, b.width * s)
    canvas.height = Math.max(1, b.height * s)
    canvas.getContext('2d').drawImage(b, 0, 0, canvas.width, canvas.height)
    b.close()
    let png = await new Promise((r) => canvas.toBlob(r))
    setImg(el.dataset.img, await api('upload', png))
  } catch (e) {
    alert(e.message)
  }
}
function run(id) {
  try {
    if (/^([0-6]|swap)$/.test(id)) {
      if (Date.now() - lastPress < 210) return
      lastPress = Date.now()
    }
    let res = act(id)
    if (res?.catch) res.catch((e) => toast(e.message))
  } catch (e) {
    alert(e.message)
  }
}
document.onclick = (e) => {
  const b = e.target.closest('[data-a]')
  if (b) {
    e.preventDefault()
    run(b.dataset.a)
  }
}
document.onsubmit = (e) => {
  e.preventDefault()
  try {
    submit(e.target)
  } catch (e) {
    alert(e.message)
  }
}
document.onkeydown = (e) => {
  if (!D || e.repeat || e.isComposing) return
  let k = combo(e)
  if (!armed && k === key('panic') && !e.target.closest('input,textarea,select')) {
    e.preventDefault()
    run('panic')
    return
  }
  if (armed) {
    e.preventDefault()
    if (!k) return
    let found = Object.keys(names).find((id) => key(id) === k && id !== armed)
    if (found && !confirm(k + ' is assigned to ' + names[found] + '. Reassign it?')) return
    if (found) D.keys[found] = ''
    D.keys[armed] = k
    armed = ''
    dialog.close()
    commit()
    return
  }
  if (dialog.open || e.target.closest('input,textarea,select,[contenteditable]')) return
  let id = Object.keys(names).find((id) => k && key(id) === k)
  if (!id) return
  if (
    !['Studio', 'Graphics'].includes(page) &&
    !id.startsWith('@') &&
    !['panic', 'backup', 'clear'].includes(id)
  )
    return
  e.preventDefault()
  run(id)
}
dialog.onclose = () => {
  armed = ''
}
async function ping() {
  try {
    statusInfo = await api('status')
  } catch {
    statusInfo.error = true
  }
  health()
}
async function boot() {
  let a = await api('state')
  rev = a.rev
  D = a.state || example()
  D.queue = []
  D.card = ''
  D.until = 0
  await ping()
  commit()
  setInterval(ping, 2200)
  setInterval(() => {
    let now = Date.now()
    if ((D.until && now > D.until) || D.queue.some((e) => e.end <= now)) {
      if (D.until && D.until < now) {
        D.card = ''
        D.until = 0
      }
      compute()
      if (page === 'Studio') refreshStudio()
    }
    if ($('.canvas') && (D.queue.length || D.sponsor || D.card === 'Countdown' || preview)) view()
  }, 90)
  window.onresize = () => {
    if ($('.canvas')) view()
  }
  document.onfullscreenchange = () => setTimeout(view, 60)
}
boot().catch((e) => modal('Could not open workspace', esc(e.message)))
