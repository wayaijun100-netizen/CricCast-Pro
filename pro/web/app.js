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
    Tournaments: 'trophy',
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
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  dialog
    .querySelector('input[type=text]:not([readonly]):not([disabled]),textarea')
    ?.focus({ preventScroll: true })
}
// Keep validation and confirmations in the same renderer as the active editor.
function showError(message) {
  if (!dialog.open) return modal('Check details', '<p>' + esc(message) + '</p>' + btn('cancel', 'Close'))
  let error = dialog.querySelector('[role=alert]')
  if (!error) {
    error = document.createElement('div')
    error.className = 'warning'
    error.setAttribute('role', 'alert')
    dialog.querySelector('.pad').prepend(error)
  }
  error.textContent = message
  error.scrollIntoView({ block: 'nearest' })
}
function confirmAction(message, accept = 'Continue') {
  return new Promise((resolve) => {
    const box = document.createElement('dialog')
    box.id = 'confirmAction'
    box.setAttribute('aria-label', 'Confirm action')
    box.innerHTML = `<div class="pad"><p>${esc(message)}</p><div class="row"><div class="push"></div><button autofocus>Cancel</button><button class="primary" value="ok">${esc(accept)}</button></div></div>`
    document.body.append(box)
    box.onclick = (e) => {
      if (e.target.tagName === 'BUTTON') box.close(e.target.value)
    }
    box.onclose = () => {
      box.remove()
      resolve(box.returnValue === 'ok')
    }
    box.showModal()
  })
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
names.cupPrev = 'Tournament preview • previous'
names.cupNext = 'Tournament preview • next'
defaults.cupPrev = 'Alt+ArrowLeft'
defaults.cupNext = 'Alt+ArrowRight'
names['@Tournaments'] = 'Go to Tournaments'
defaults['@Tournaments'] = 'Ctrl+Alt+T'
Object.keys(nav)
  .filter((x) => x !== 'Tournaments')
  .forEach((p, j) => {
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

let summary,
  teamArchive = false,
  matchArchive = false,
  matchFilter = '',
  poolView = null,
  proposed = null
function league() {
  const table =
    summary.standings.find((g) => g.pool === (poolView ?? Competition.poolOf(M))) || summary.standings[0]
  return {
    'Points table': table?.rows || [['Team', 'P', 'W', 'L', 'T', 'NRR', 'Pts']],
    ...summary.tables,
    'Upcoming matches': summary.onAirSchedule,
  }
}
function groupName(m) {
  return m.round === 'Group' ? 'Group ' + m.pool : m.round || 'League'
}
function eligible() {
  return D.teams.flatMap((t, j) => (t.archived || t.cupId ? [] : [[j, t.name]]))
}
function readyTeams() {
  if (eligible().length >= 2) return true
  modal(
    'Two teams needed',
    '<p>Add or restore two teams before creating fixtures.</p>' +
      btn('manageTeams', 'Manage teams', 'users', 'primary'),
  )
  return false
}
function seriesForm() {
  if (!readyTeams()) return
  modal(
    'Schedule a group',
    form(
      'schedule',
      field(
        'title',
        'Tournament',
        matchFilter ||
          (M?.demo ? '' : M?.title) ||
          D.matches.findLast((m) => !m.demo && m.round === 'Group')?.title ||
          '',
        'text',
        'maxlength=55',
      ) +
        row(
          field('pool', 'Group letter or name', '', 'text', 'maxlength=16 placeholder="A"'),
          num('overs', 'Overs', M?.overs || 20, 1, 100),
        ) +
        field('venue', 'Venue (optional)', M?.venue || '', 'text', 'maxlength=65') +
        '<p>Select the teams in this group. Each pair will play once. Use the same tournament name for the next group.</p><div class="checks">' +
        eligible()
          .map(
            ([id, name]) =>
              `<label><input type="checkbox" name="clubs" value="${id}">${crest(D.teams[id])}${esc(name)}</label>`,
          )
          .join('') +
        '</div>',
      'Create fixtures',
    ),
  )
}
function bracketForm() {
  if (!M) return toast('Open a match in this tournament first.')
  modal(
    'Schedule knockouts',
    form(
      'qualify',
      '<h2>' +
        esc(M.title) +
        '</h2><p>Seed the first round by points and net run rate. Later rounds use the winners of the previous round. Check every pairing before saving.</p>' +
        field('count', 'Qualifiers per group', 2, [1, 2, 4, 8]) +
        num('overs', 'Overs', M.overs, 1, 100) +
        field('venue', 'Ground', M.venue, 'text', 'maxlength=65'),
      'Preview pairings',
    ),
  )
}
function manage(kind, index, op, confirmed = false) {
  const item = D[kind][index],
    isMatch = kind === 'matches',
    active = isMatch && D.active === index
  const label = isMatch
    ? item.stage + ' · ' + item.teams.map((id) => D.teams[id].code).join(' vs ')
    : item.name
  const linked = isMatch ? [] : D.matches.filter((m) => m.teams.includes(index))
  if (isMatch && item.cupId && D.cups.find((c) => c.id === item.cupId)?.archived)
    throw Error('Restore this tournament in Tournaments first.')
  if (isMatch && op === 'delete' && item.cupId && !item.super) {
    const cup = D.cups.find((c) => c.id === item.cupId)
    if (cup.rounds.length || cup.finished)
      throw Error('Roll back pending rounds in Tournaments before removing this fixture.')
  }
  if (op === 'delete' && linked.length) {
    modal(
      'Keep linked scorecards',
      `<h2>${esc(label)}</h2><p>${linked.length} linked fixture(s) use this squad, including any archived matches. Archive the team to hide it from new fixtures. To delete it permanently, remove its linked matches first.</p>${table([['Tournament', 'Fixture'], ...linked.map((m) => [m.title, m.stage + (m.archived ? ' (archived)' : '')])])}` +
        row(
          btn('cancel', 'Close'),
          item.archived ? '' : btn('archiveTeam:' + index, 'Archive team', 'eye-off', 'primary'),
        ),
    )
    return
  }
  if (!confirmed && (op === 'delete' || (active && op === 'archive'))) {
    const deleting = op === 'delete'
    const msg = deleting
      ? (isMatch
          ? 'This removes the scorecard and all deliveries and recalculates tournament statistics. Other fixtures, including knockouts, stay unchanged.'
          : 'This removes the squad and its player profiles.') + ' This cannot be undone in the app.'
      : 'You can restore this match later. Its statistics will be kept.'
    modal(
      (deleting ? 'Delete ' : 'Archive ') + (isMatch ? 'match?' : 'team?'),
      `<h2>${esc(label)}</h2><p>${esc(msg)}</p>${active ? '<p class="warning">This is the active match. Every overlay will clear immediately.</p>' : ''}` +
        row(
          btn('cancel', 'Cancel'),
          deleting ? btn('backup', 'Export backup', 'download') : '',
          btn(
            'confirm:' + kind + ':' + index + ':' + op,
            deleting ? 'Delete permanently' : 'Archive match',
            deleting ? 'trash-2' : 'eye-off',
            deleting ? 'danger' : 'primary',
          ),
        ),
    )
    return
  }
  Competition.alter(D, kind, index, op)
  if (active) {
    clearAll(true)
    poolView = null
  }
  dialog.close()
  if (op === 'restore') {
    if (isMatch) {
      matchArchive = false
      matchFilter = ''
    } else {
      teamArchive = false
      teamId = index
    }
  }
  commit()
  toast((isMatch ? 'Match ' : 'Team ') + { archive: 'archived', delete: 'deleted', restore: 'restored' }[op])
}
function recordButtons(type, id, archived) {
  return row(
    btn(
      (archived ? 'restore' : 'archive') + type + ':' + id,
      archived ? 'Restore' : 'Archive',
      archived ? 'rotate-ccw' : 'eye-off',
      'subtle',
    ),
    btn('delete' + type + ':' + id, 'Delete', 'trash-2', 'danger'),
  )
}
function blank(title, note, actions = '') {
  return `<div class="card blank">${ico('folder-open', 32)}<h2>${title}</h2><p>${note}</p>${actions}</div>`
}
function idle() {
  return blank(
    'No active match',
    'Open a fixture to resume scoring and graphics.',
    row(go('Matches', 'Match centre', 'calendar-days'), btn('new', 'New match', 'plus', 'primary')),
  )
}

function compute() {
  D.schemaVersion = 3
  D.cups ??= []
  if (D.until && D.until < Date.now()) D.special = null
  const event = D.cups.find((c) => c.id === D.special?.id)
  const scene = event
    ? {
        special: D.special,
        style: { ...D.style, logo: event.logo || D.style.logo },
        queue: [],
        sponsors: [],
        card: 'Tournament',
        until: D.until,
        bug: D.bug,
      }
    : null
  M = D.matches[D.active]
  if (!M) {
    if (!scene) D.until = 0
    S = I = summary = null
    D.output = O = scene ? { ...scene, standalone: true } : { idle: true, queue: [] }
    return
  }
  summary = Competition.report(D, M.title)
  const profile = summary.players.get(M.teams[D.selected[0]] + ':' + D.selected[1])
  I = M.innings.at(-1)
  S = calc(M, I, D.teams)
  let { style, bar, mode, bug, sponsor, sponsors, card, until, selected, text, time } = D
  D.queue = D.queue.filter((e) => e.end > Date.now())
  if (D.until && D.until < Date.now()) {
    card = D.card = ''
    D.until = 0
  }
  // Keep each batter in their display slot across strike changes, including on reconnect.
  const last = D.output
  const rows =
    last?.bat === I.bat &&
    last.m?.startedAt === M.startedAt &&
    last.m?.title === M.title &&
    last.m?.stage === M.stage &&
    last.m?.teams?.every((id, i) => id === M.teams[i])
      ? last.batterRows
      : null
  O = {
    batterRows: rows && (rows[0] === S.y || rows[1] === S.x) ? [S.y, S.x] : [S.x, S.y],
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
    tournamentPlayer: profile,
    tableTitle:
      summary.standings.find((g) => g.pool === (poolView ?? Competition.poolOf(M)))?.pool ??
      summary.standings[0]?.pool ??
      '',
  }
  const cup = D.cups.find((c) => c.id === M.cupId)
  if (cup) {
    O.style = { ...D.style, logo: cup.logo || D.style.logo }
    O.sponsors = cup.sponsors ?? D.sponsors
  }
  if (scene) O = { ...O, card: scene.card, special: scene.special, until: scene.until }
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
  const padne = D.cups.find((c) => c.id === 'padne-2332674')
  const padneButton = btn(
    'cupPadne',
    padne?.archived ? 'Padne Cup · Archived' : padne ? 'Padne Cup' : 'Add Padne Cup',
    'trophy',
    'primary',
    'Open Padne Cup fixtures',
  )
  $('#head').innerHTML =
    `<div class="wordmark">${logo}<b>CricCast</b><em>PRO</em></div><div class="vline"></div>${padneButton}${btn('@Matches', esc(M?.title || 'Choose match') + ico('chevron-down', 16), 'trophy', 'matchTitle')}<div class=push></div><span id="server"></span>${go('Output', 'CricHeroes', 'monitor-up', 'outBtn')}<div class=vline></div>${go('Shortcuts', '', 'keyboard', 'plain')}${go('Settings', '', 'settings', 'plain')}`
  $('aside').innerHTML =
    Object.entries(nav)
      .slice(0, 10)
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
  return `<div class="screen"><div class="canvas"></div><div class="screenTag">${preview || page === 'Tournaments' ? 'PREVIEW' : 'PROGRAM'}</div>${btn('expand', '', 'maximize', 'expand', 'Expand monitor')}</div>`
}
function view() {
  let o = O
  if (page === 'Tournaments' && hubTab === 'Broadcast' && getCup()) {
    const c = getCup()
    return paint($('.canvas'), {
      style: { ...D.style, logo: c.logo || D.style.logo },
      card: 'Tournament',
      queue: [],
      sponsors: [],
      special: hubPreview,
    })
  }
  if (preview)
    o = {
      ...O,
      special: null,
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

function completeIds() {
  return D.matches.flatMap((m, j) => {
    if (
      j === D.active ||
      m.archived ||
      (m.pending && !m.decision) ||
      (matchFilter && m.title !== matchFilter)
    )
      return []
    const i = m.innings.at(-1)
    return m.decision || (i.target && calc(m, i, D.teams).done) ? [j] : []
  })
}
function matches() {
  const list = D.matches.map((m, j) => ({ m, j })).filter(({ m }) => !!m.archived === matchArchive)
  const options = [...new Set(list.map((x) => x.m.title))]
  if (!options.includes(matchFilter)) matchFilter = ''
  const visible = list.filter(({ m }) => !matchFilter || m.title === matchFilter)
  return (
    titles(
      'Match centre',
      'Organize fixtures by tournament. Archived results still count in statistics.',
      row(
        go('Tournaments', 'Tournaments', 'trophy'),
        btn('schedule', 'Schedule group', 'calendar-days'),
        btn('customMatch', 'Custom match', 'calendar-days'),
        btn('new', 'New match', 'plus', 'primary'),
      ),
    ) +
    `<div class="tabs">${btn('currentMatches', 'Matches · ' + D.matches.filter((m) => !m.archived).length, '', matchArchive ? '' : 'active')}${btn('pastMatches', 'Archived · ' + D.matches.filter((m) => m.archived).length, '', matchArchive ? 'active' : '')}<div class="push"></div>${!matchArchive && completeIds().length ? btn('archiveFinished', 'Archive finished', 'eye-off', 'subtle') : ''}<select aria-label="Filter by tournament"  id="fixtureFilter">${opt([['', 'All tournaments'], ...options], matchFilter)}</select></div>` +
    (visible.length
      ? `<div class="grid2 fixtures">${visible
          .map(({ m, j }) => {
            const inn = m.innings.map((i) => calc(m, i, D.teams)),
              s = inn.at(-1)
            const result =
              decisionText(m) ||
              outcome(s) ||
              (m.pending ? 'Scheduled' : s.done ? 'Innings break' : 'In progress')
            return panel(
              esc(m.title),
              `<div class="match">${crest(s.bat)}${esc(s.bat.code)} <b>${s.score}</b><span>vs</span> ${esc(s.bowl.code)}${inn.length > 1 ? '<b>' + inn[0].score + '</b>' : ''}${crest(s.bowl)}</div><p>${esc(m.stage)}${m.venue ? ' · ' + esc(m.venue) : ''} · ${m.overs} overs<br>${esc(result)}</p>` +
                `<div class="tools">${matchArchive ? '' : row(m.decision ? '' : j === D.active ? btn('setup', 'Match settings', 'settings') : btn('load:' + j, m.pending ? 'Start match' : 'Open match', 'arrow-right', 'primary'), m.cupId ? btn('cupOpen:' + m.cupId + ':Fixtures', 'Tournament', 'trophy') : btn('clone:' + j, 'Rematch', 'refresh-cw'))}${recordButtons('Match', j, matchArchive)}</div>`,
              (j === D.active ? '<span class="badge">ACTIVE</span>' : '') +
                '<span class="sub">' +
                esc(groupName(m)) +
                '</span>',
            )
          })
          .join('')}</div>`
      : blank(
          matchArchive ? 'No archived matches' : 'No matches yet',
          matchArchive
            ? 'Archive a match to keep its scorecard here.'
            : 'Create a fixture or schedule a whole group.',
        ))
  )
}
function teams() {
  const list = D.teams
    .map((a, j) => ({ a, j }))
    .filter(({ a }) => (a.cupId || null) === rosterCup && !!a.archived === teamArchive)
  if (!list.some((x) => x.j === teamId)) teamId = list[0]?.j ?? -1
  let t = D.teams[teamId]
  return (
    titles(
      rosterCup ? 'Tournament squad' : 'Teams & players',
      rosterCup
        ? 'Changes stay within this tournament.'
        : 'Archive squads to hide them from new matches and keep historical results.',
      rosterCup
        ? btn('cupOpen:' + rosterCup + ':Teams', 'Back to draw', 'arrow-left')
        : btn('team', 'Add team', 'plus', 'primary'),
    ) +
    (rosterCup
      ? ''
      : `<div class="tabs">${btn('currentTeams', 'Teams · ' + D.teams.filter((t) => !t.cupId && !t.archived).length, '', teamArchive ? '' : 'active')}${btn('pastTeams', 'Archived · ' + D.teams.filter((t) => t.archived).length, '', teamArchive ? 'active' : '')}</div>`) +
    (!t
      ? blank(
          teamArchive ? 'No archived teams' : 'No teams yet',
          teamArchive ? 'Archived teams can be restored here.' : 'Add a team or restore an archived squad.',
        )
      : `<div class="tabs">${list.map(({ a, j }) => btn('team:' + j, crest(a) + esc(a.name), '', j === teamId ? 'active' : '')).join('')}</div>` +
        panel(
          esc(t.name),
          teamArchive
            ? '<p>Restore this team to edit the roster or schedule another match.</p>'
            : row(
                crest(t),
                file('team', 'Import logo'),
                btn('resetImg:team', 'Remove logo'),
                '<div class=push></div>',
                btn('editTeam', 'Team details', 'pencil'),
                btn('playerNames', 'Player names', 'users'),
                btn('addPlayer', 'Add player', 'plus'),
              ),
          rosterCup ? '' : recordButtons('Team', teamId, teamArchive),
        ) +
        `<div class="roster">${t.players.map((p, j) => `<div class="card rosteritem">${portrait(p)}<div><b>${esc(p.name)}</b><p>#${esc(p.no)} · ${esc(p.role)}</p></div><div class="push"></div>${teamArchive ? '' : file('p' + j, 'Photo') + btn('editPlayer:' + j, '', 'pencil', 'plain', 'Edit player')}</div>`).join('')}</div>`)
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
    titles(
      'Broadcast themes',
      'Preview the motion here without changing the live feed.',
      M
        ? row(
            ...['Six', 'Player card', 'Match intro', 'Points table'].map((c) =>
              btn('preview:' + c, c, 'play'),
            ),
          )
        : '',
    ) +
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
      )}</div><div class="grid2">${monitor()}${panel('Customize output', form('look', row(field('accent', 'Accent', v.accent, 'color'), field('secondary', 'Highlight', v.secondary, 'color'), field('mode', 'Scorebar', D.mode, ['Standard', 'Compact']), field('motion', 'Effects', v.motion || 'Ultra', ['Ultra', 'Balanced', 'Lite'])) + row(field('strip', 'Bottom strip', v.strip || 'Inset', ['Inset', 'Aligned']), num('size', 'Scale %', v.size, 50, 112), num('bottom', 'Bottom margin %', v.bottom, 0, 80), num('speed', 'Motion speed', v.speed, 0.5, 2, 0.1)) + row(file('logo', 'Corner logo'), file('texture', 'Panel texture'), btn('resetImg:texture', 'Default texture'))))}</div>`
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
function reportTables() {
  const detail = [
    ['Name', 'Team', 'Games', 'Runs', 'Balls', '4s', '6s', 'Wkts', 'Bowling avg', 'Last 5 innings'],
    ...[...summary.players.values()].map((p) => [
      p.name,
      p.code,
      p.apps,
      p.r,
      p.b,
      p.f,
      p.s,
      p.w,
      p.w ? (p.runs / p.w).toFixed(2) : '—',
      p.form.slice(-5).join('  ·  ') || '—',
    ]),
  ]
  return {
    ...Object.fromEntries(
      summary.standings.map((g) => [g.pool ? 'Group ' + g.pool : 'League standings', g.rows]),
    ),
    ...summary.tables,
    'Player records': detail,
  }
}
function stats() {
  return (
    titles(
      'Tournament statistics',
      M.title + ' · Player and team totals include group and knockout matches.',
      row(btn('bracket', 'Schedule knockouts', 'trophy'), btn('csv', 'Export CSV', 'download')),
    ) +
    `<div class=grid2>${summary.standings.map((g, k) => panel(g.pool ? 'Group ' + esc(g.pool) : 'League standings', table(g.rows), btn('groupTable:' + k, 'Take', 'play'))).join('')}${Object.entries(
      summary.tables,
    )
      .map(([k, v]) => panel(k, table(v), btn('!' + k, 'Take', 'play')))
      .join(
        '',
      )}${panel('Player records · Tournament', table(reportTables()['Player records']))}${panel('Batting • ' + esc(S.bat.code), table([['Player', 'Runs', 'Balls', '4', '6', 'SR'], ...S.batters.map((p) => [p.name, p.r, p.b, p.f, p.s, rate(p.r, p.b, 100)])]))}${panel('Bowling • ' + esc(S.bowl.code), table([['Player', 'Ov', 'R', 'W', 'Econ'], ...S.bowlers.map((p) => [p.name, overs(p.b, M.bpo), p.r, p.w, rate(p.r, p.b, M.bpo)])]))}</div>`
  )
}
function heroPanel(ip) {
  const h = D.hero || {}
  const link = 'https://webticker.cricheroes.com/modern-edge/' + (h.id || '29044167') + '/'
  return `<div class="heroDesk">${panel(
    'Star of Padne  /  Program',
    `<div class="screen"><iframe id="heroFrame" title="CricCast program" src="/padne-live"></iframe></div>
    <p id="heroStatus">Checking match…</p><p id="heroDetails"></p>` +
      row(
        btn('hero:toggle', h.hidden ? 'Show score' : 'Hide output', h.hidden ? 'eye' : 'eye-off', 'primary'),
        btn('hero:clear', 'Return to score', 'rotate-ccw'),
        btn('hero:rosters', 'Squads', 'users'),
      ),
  )}
  ${panel(
    'CricHeroes  /  Match control',
    form(
      'hero',
      field('source', 'Match ticker link or ID', link, 'text', 'required autocomplete="off"'),
      'Connect match',
    ) +
      '<p>Paste the next Padne link here. Keep the same browser input in vMix.</p>' +
      row(
        ...[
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
        ].map((c) =>
          btn('hero:' + c, { 'Playing XI': 'Batting lineup', 'Opposition XI': 'Fielding lineup' }[c] || c),
        ),
      ) +
      '<p>Effects</p>' +
      row(
        ...['Four', 'Six', 'Wicket'].map((c) => btn('hero:' + c, c, 'zap')),
        btn('hero:effects', 'Auto effects ' + (h.effects ? 'ON' : 'OFF'), 'bolt', h.effects ? 'primary' : ''),
      ) +
      '<p>Scores refresh from the published page and may lag play. Cards use your theme and timer.</p>',
  )}
  </div>
  <div class="url"><b>vMix · 1920 × 1080</b><code>http://${esc(ip)}/padne-live</code>${btn('copy:0', 'Copy vMix URL', 'copy', 'primary')}</div>`
}
window.addEventListener('message', (e) => {
  if (
    e.origin !== location.origin ||
    e.source !== $('#heroFrame')?.contentWindow ||
    e.data?.source !== 'padne-live'
  )
    return
  $('#heroStatus').textContent = e.data.message
  $('#heroDetails').textContent = e.data.details || ''
  for (const n of document.querySelectorAll('[data-a^="hero:"]')) {
    const c = n.dataset.a.slice(5)
    if (e.data.available?.[c] !== undefined) n.disabled = !e.data.available[c]
  }
})
async function heroAction(k) {
  if (k === 'Player card') {
    const { game } = await api('padne-data')
    if (!game?.profiles.length) return toast('Waiting for player figures.')
    return modal(
      'Match player · Choose a performance',
      [game.s.bat, game.s.bowl]
        .map(
          (t) =>
            '<h3>' +
            esc(t.name) +
            '</h3>' +
            row(
              ...game.profiles
                .filter((x) => x.teamId === t.id)
                .map((x) => {
                  const p = x.player
                  return btn(
                    'hero:profile-' + x.key,
                    esc(p.name) +
                      ' · ' +
                      (x.bowl ? p.w + '-' + p.r + ' (' + overs(p.b) + ' ov)' : p.r + ' (' + p.b + ' b)'),
                  )
                }),
            ),
        )
        .join(''),
    )
  }
  if (k === 'rosters') {
    const teams = await api('padne-rosters')
    return modal(
      'Padne · Published squads',
      teams
        .map(
          (t) =>
            '<h3>' +
            esc(t.name) +
            ' · ' +
            t.players.length +
            '</h3><p>' +
            t.players.map((p) => esc(p.name)).join('  ·  ') +
            '</p>',
        )
        .join('') + btn('cancel', 'Close'),
    )
  }
  const h = (D.hero ??= { id: '29044167' })
  const at = Date.now()
  if (k.startsWith('profile-')) {
    h.profile = k.slice(8)
    k = 'Player card'
    dialog.close()
  }
  if (k === 'effects') h.effects = !h.effects
  else {
    Object.assign(h, { card: '', effect: null, until: 0, clear: at - 1 })
    if (k === 'toggle') h.hidden = !h.hidden
    else if (k !== 'clear') {
      if (h.hidden) return toast('Show the output first.')
      if (['Four', 'Six', 'Wicket'].includes(k)) h.effect = { name: k, at, end: at + D.style.duration * 1000 }
      else {
        h.card = k
        h.until = D.style.cardTime ? at + D.style.cardTime * 1000 : 0
      }
    }
  }
  save()
  if (k === 'effects' || k === 'toggle') {
    const n = document.querySelector('[data-a="hero:' + k + '"]')
    n.lastChild.textContent =
      k === 'effects' ? 'Auto effects ' + (h.effects ? 'ON' : 'OFF') : h.hidden ? 'Show score' : 'Hide output'
    if (k === 'effects') n.classList.toggle('primary', !!h.effects)
  }
}

function outputs() {
  let ip = statusInfo.ips[tab] || location.host
  return (
    titles(
      'CricHeroes Live',
      'Star of Padne  /  CricCast overlays  /  ' + D.style.theme,
      btn('refresh', 'Refresh', 'refresh-cw'),
    ) +
    heroPanel(ip) +
    panel(
      'vMix Pro',
      `<p>Connect both PCs to the same trusted Ethernet network. Allow CricCast Pro through Windows Firewall on private networks only. In vMix choose Add Input → Web Browser. Paste the CricHeroes URL above for automatic scores or the Live URL below for manual scoring, set 1920 × 1080 and activate the overlay channel.</p><p>Use the combined Live feed or individual layers. Connected browsers include test clients and do not confirm that a layer is on air. ${statusInfo.ips.length ? '' : 'No network adapter detected. This address only works locally.'}</p><div class="tabs">${statusInfo.ips.map((ip, j) => btn('ip:' + j, ip, 'network', j === tab ? 'active' : '')).join('')}</div>`,
    ) +
    panel(
      'Browser sources',
      statusInfo.routes
        .map(
          (p, j) =>
            `<div class="url"><b>${p === 'live' ? 'Live • combined' : p === 'padne-live' ? 'CricHeroes' : p}</b><code>http://${esc(ip)}/${p}</code>${btn('copy:' + j, 'Copy URL', 'copy')}</div>`,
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
    titles('Studio settings', 'CricCast Pro 2.0.6 • Padne CricHeroes edition') +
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
    )}${panel('Backup & restore', `<p>Autosave is on. Close normally to resume this screen and supported drafts.</p><p>Local data folder</p><code style="overflow-wrap:anywhere;user-select:text">${esc(statusInfo.folder)}</code>` + '<p>Save all teams, matches, photos, sponsors, themes and shortcuts. Restore only trusted CricCast backups. Restoration replaces this workspace.</p>' + row(btn('backup', 'Export backup', 'download'), `<label class=upload>${ico('upload')}Restore<input id=restore type=file accept=".json" hidden></label>`) + '<p>Photos and scores are local. A copy on another drive is recommended before every match.</p>')}</div>`
  )
}
function render() {
  let scroll = main.scrollTop
  header()
  main.innerHTML =
    !M && ['Studio', 'Graphics', 'Stats'].includes(page)
      ? idle()
      : {
          Studio: studio,
          Tournaments: hub,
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
  if (!M || page !== 'Studio') return render()
  let wrap = document.createElement('div')
  wrap.innerHTML = studio()
  for (let sel of ['.scoring', '.controls', '.tiles', '.footer', '.trigger'])
    $(sel).replaceWith(wrap.querySelector(sel))
  icons()
  view()
}
function update(scoreOnly = false) {
  save()
  if (scoreOnly && page === 'Graphics') return view()
  refreshStudio()
}
function enqueue(name) {
  let at = Math.max(Date.now(), D.queue.at(-1)?.end || 0)
  D.queue.push({ name, at, end: at + D.style.duration * 1000 })
}
function take(c) {
  if (D.special) {
    D.until = 0
    D.card = ''
  }
  D.special = null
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
  D.special = null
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
  update(true)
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
        field('fielder', 'Fielder for catch, run out or stumping', '', [
          ['', 'Unrecorded'],
          ...choose(S.bowlers),
        ]) +
        '<p>Wide and no-ball penalties are added automatically. Enter additional runs only. For penalties enter the full award.</p>',
      'Confirm delivery',
    ),
  )
}
function customMatchForm() {
  const opts = eligible()
    .map(([, name]) => `<option value="${esc(name)}"></option>`)
    .join('')
  modal(
    'Custom match',
    form(
      'newMatch',
      '<p>Type team names or pick saved teams. Leave a name blank for a new team with numbered players.</p>' +
        `<datalist id="clubs">${opts}</datalist><input type="hidden" name="round" value="League">` +
        row(
          field('customA', 'Team A', '', 'text', 'list=clubs maxlength=28 placeholder="Team A"'),
          field('customB', 'Team B', '', 'text', 'list=clubs maxlength=28 placeholder="Team B"'),
        ) +
        row(
          num('overs', 'Overs', 10, 1, 100),
          num('bpo', 'Balls per over', 6, 1, 12),
          num('size', 'Players per new team', 11, 2, 11),
        ) +
        row(
          field('title', 'Tournament (optional)', '', 'text', 'maxlength=55 placeholder="Standalone match"'),
          field('stage', 'Fixture (optional)', '', 'text', 'maxlength=50 placeholder="Match 1"'),
        ) +
        field('venue', 'Venue (optional)', '', 'text', 'maxlength=65') +
        field('later', 'After saving', 1, [
          [1, 'Schedule for later'],
          [0, 'Open toss and match settings now'],
        ]) +
        '<p>Set the toss and playing rules when you start. Add names from Teams → Player names.</p>',
      'Create match',
    ),
  )
}
function namesForm(t) {
  const locked = D.matches.some((m) => m.teams.includes(teamId) && (!m.pending || m.decision))
  modal(
    t.name + ' · Player names',
    form(
      'playerNames',
      '<p>Enter or paste one name per line in playing order. Leave a line blank to keep that slot. Scores stay with the same slot.</p>' +
        `<label class="field">Playing order<textarea name="players" rows="11" placeholder="Player 1&#10;Player 2&#10;Player 3"></textarea></label>` +
        (locked
          ? '<p>Squad size is fixed once a match starts. Names can still be updated.</p>'
          : num('size', 'Playing squad size', t.players.length, 2, 11)),
      'Save names',
    ),
  )
  $('#playerNames textarea').value = t.players
    .map((p) => (p.temporary ? '' : p.name))
    .join('\n')
    .trimEnd()
}

function teamForm(t, c = null) {
  const pool = c?.draw.findIndex((g) => g.length === Math.min(...c.draw.map((a) => a.length)))
  modal(
    t ? 'Team details' : c ? 'New tournament team' : 'Add team',
    form(
      t ? 'editTeam' : 'team',
      field('name', 'Team name', t?.name, 'text', 'required maxlength=28') +
        row(
          field('code', 'Short code (optional)', t?.code, 'text', 'maxlength=4 placeholder="Automatic"'),
          field('color', 'Team color', t?.color || '#8844ff', 'color'),
        ) +
        (c
          ? field(
              'register',
              'Register in',
              pool,
              c.draw.map((_, j) => [j, c.draw.length > 1 ? 'Group ' + Cups.label(j) : c.title]),
            )
          : '') +
        (t
          ? ''
          : field('size', 'Playing squad size', 0, [
              [0, 'Automatic · 11 if fewer than two names'],
              ...Array.from({ length: 10 }, (_, j) => [j + 2, String(j + 2)]),
            ]) +
            '<label class="field">Player names (optional)<textarea name="players" rows="5" placeholder="One name per line"></textarea></label><p>Missing names use numbered slots. Add names later without changing the score.</p>'),
      t ? 'Save changes' : c ? 'Create and register' : 'Add team',
    ),
  )
}

function matchForm(src, edit = false, startId = null) {
  if (!edit && !src?.cupId && startId === null && !readyTeams()) return
  const opts = D.teams.flatMap((t, j) =>
    (!t.cupId && !t.archived && !src?.cupId) || src?.teams.includes(j) ? [[j, t.name]] : [],
  )
  if (src && src.teams.some((id) => !opts.some(([j]) => id === j)))
    return toast('Restore both teams before scheduling a rematch.')

  let m = src || {
    title: D.cups.some((c) => c.title === matchFilter)
      ? ''
      : matchFilter || (M?.cupId || M?.demo ? '' : M?.title) || '',
    stage: 'Match ' + (D.matches.length + 1),
    venue: M?.demo ? '' : M?.venue || '',
    teams: opts.slice(0, 2).map(([id]) => id),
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
  const lock = edit && (I.balls.length || M.innings.length > 1) ? 'disabled' : ''
  modal(
    edit ? 'Match settings' : startId !== null ? 'Confirm toss and match settings' : 'New match',
    form(
      edit ? 'editMatch' : 'newMatch',
      (startId !== null ? `<input type="hidden" name="startId" value="${startId}">` : '') +
        field('title', 'Tournament', m.title, 'text', m.cupId ? 'readonly' : 'maxlength=55') +
        row(
          field('round', 'Round', m.round || 'League', m.cupId ? [m.round] : Competition.rounds),
          field(
            'pool',
            'Group (group round only)',
            m.pool || '',
            'text',
            m.cupId ? 'readonly' : 'maxlength=16 placeholder="A"',
          ),
        ) +
        row(
          field(
            'stage',
            'Fixture',
            m.stage,
            'text',
            m.cupId && (m.stage === 'Super over' || m.ko) ? 'readonly' : 'maxlength=50',
          ),
          field('venue', 'Venue (optional)', m.venue, 'text', 'maxlength=65'),
        ) +
        row(
          field('a', 'Team A', m.teams[0], opts, m.cupId || startId !== null ? 'disabled' : lock),
          field('b', 'Team B', m.teams[1], opts, m.cupId || startId !== null ? 'disabled' : lock),
        ) +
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
          field('format', 'Format', [5, 10, 20, 50].includes(m.overs) ? m.overs : 0, [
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
      edit ? 'Save match' : startId !== null ? 'Start match' : 'Create match',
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
  poolView = null
  matchArchive = false
  matchFilter = ''

  D.active = j
  clearAll()
  D.bar = true
  let m = D.matches[j]
  D.selected = [m.innings.at(-1).bat, calc(m, m.innings.at(-1), D.teams).x]
  page = 'Studio'
  commit()
}
async function act(id) {
  let [a, k] = id.split(':'),
    j = +k,
    t = D.teams[teamId]
  if (a === 'hero' && !failed) return heroAction(k)
  if (a === 'reload') return location.reload()
  if (a === 'cancel') {
    armed = ''
    return dialog.close()
  }
  if (failed) return
  if (a.startsWith('cup')) return hubAction(id)
  if (a === '@Teams') rosterCup = null
  if (id.startsWith('@')) return navTo(id.slice(1))
  if (
    !M &&
    (id.startsWith('!') ||
      /^[0-6]$/.test(id) ||
      [
        'Wd',
        'Nb',
        'B',
        'Lb',
        'W',
        'Pen',
        'more',
        'line',
        'retire',
        'next',
        'setup',
        'history',
        'pick',
        'swap',
        'shot',
        'redo',
        'undo',
        'csv',
        'take',
      ].includes(a))
  )
    return toast('Open a match first.')
  if (
    M?.cupId &&
    [
      'undo',
      'redo',
      'next',
      'backInn',
      'closeInn',
      'edit',
      'retire',
      'target',
      'setup',
      'line',
      'swap',
      'more',
      'Wd',
      'Nb',
      'W',
      'B',
      'Lb',
      'Pen',
      'shot',
      '0',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
    ].includes(a)
  ) {
    const c = D.cups.find((c) => c.id === M.cupId)
    if (!M.super && (c.finished || c.rounds.length > (M.ko || 0)))
      return toast('Result locked after progression. See Tournaments → Bracket.')
  }
  if (id.startsWith('!')) return take(id.slice(1))
  if (/^[0-6]$/.test(id)) return deliver({ r: +id })
  if (['Wd', 'Nb', 'B', 'Lb', 'W', 'Pen', 'more'].includes(a)) return moreDelivery(a === 'more' ? '' : a)
  switch (a) {
    case 'archiveFinished': {
      const n = completeIds().length
      return modal(
        'Archive finished matches?',
        `<p>Hide ${n} completed fixture(s) in ${esc(matchFilter || 'all tournaments')} from the match list. Your active match and all statistics stay intact.</p>` +
          row(btn('cancel', 'Cancel'), btn('saveFinished', 'Archive finished', 'eye-off', 'primary')),
      )
    }
    case 'saveFinished':
      for (const idx of completeIds()) Competition.alter(D, 'matches', idx, 'archive')
      dialog.close()
      commit()
      toast('Completed matches archived')
      return
    case 'schedule':
      return seriesForm()
    case 'groupTable':
      poolView = summary.standings[j].pool
      D.card = ''
      return take('Points table')
    case 'bracket':
      if (M?.cupId) return hubAction('cupOpen:' + M.cupId + ':Bracket')
      return bracketForm()
    case 'manageTeams':
      rosterCup = null
      dialog.close()
      teamArchive = false
      return navTo('Teams')
    case 'currentMatches':
    case 'pastMatches':
      matchFilter = ''
      matchArchive = a === 'pastMatches'
      return render()
    case 'currentTeams':
    case 'pastTeams':
      teamArchive = a === 'pastTeams'
      return render()
    case 'confirm': {
      let [, type, n, op] = id.split(':')
      return manage(type, +n, op, true)
    }
    case 'archiveTeam':
    case 'restoreTeam':
    case 'deleteTeam':
    case 'archiveMatch':
    case 'restoreMatch':
    case 'deleteMatch':
      return manage(a.endsWith('Team') ? 'teams' : 'matches', j, a.replace(/Team|Match/, ''))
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
      D.hero = { ...D.hero, hidden: true, card: '', effect: null, clear: Date.now() }
      clearAll(true)
      break
    case 'auto':
      D.style.mode = { Auto: 'Semi', Semi: 'Manual', Manual: 'Auto' }[D.style.mode]
      break
    case 'bar':
    case 'bug':
    case 'sponsor':
      if (a === 'sponsor' && !D.sponsor && !(O.sponsors || D.sponsors).some((x) => x.event === 'Rotation'))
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
      const hadPreview = !!preview
      clearAll()
      dialog.close()
      return update(!hadPreview)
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
      if (!(await confirmAction('Close this innings and calculate the result?'))) return
      I.closed = true
      break
    case 'backInn':
      M.innings.pop()
      break
    case 'super':
      return matchForm({ ...M, overs: 1, limit: 1, pp: 0, stage: 'Super over' })
    case 'setup':
      return matchForm(M, true)
    case 'customMatch':
      return customMatchForm()
    case 'new':
      return eligible().length < 2 ? customMatchForm() : matchForm()
    case 'clone':
      if (D.matches[j].cupId) return hubAction('cupOpen:' + D.matches[j].cupId + ':Fixtures')
      return matchForm({ ...D.matches[j], stage: 'Match ' + (D.matches.length + 1) })
    case 'load':
      if (D.matches[j].decision) return hubAction('cupOpen:' + D.matches[j].cupId + ':Fixtures')
      if (D.matches[j].pending) return matchForm(D.matches[j], false, j)
      return switchMatch(j)
    case 'team':
      if (k == null) rosterCup = null
      if (k == null && page !== 'Teams') navTo('Teams')
      if (k != null) {
        teamId = j
        return render()
      }
    case 'editTeam':
      return teamForm(a === 'team' ? null : t)
    case 'playerNames':
      return namesForm(t)
    case 'addPlayer':
    case 'editPlayer': {
      editing = k == null ? -1 : j
      if (editing < 0) editing = t.players.findIndex((p) => p.temporary)
      let p = t.players[editing] || { name: '', no: t.players.length + 1, role: 'Batter' }
      return modal(
        'Player details',
        form(
          'player',
          field(
            'name',
            'Display name',
            p.temporary ? '' : p.name,
            'text',
            'maxlength=35 placeholder="Player name (optional)"',
          ) +
            row(
              num('no', 'Shirt number', p.no, 0, 999),
              field('role', 'Role', p.role, ['Batter', 'Bowler', 'All-rounder', 'Wicketkeeper', 'Captain']),
            ) +
            (editing >= 0
              ? row(file('p' + editing, 'Import photo'), btn('resetImg:p' + editing, 'Remove photo'))
              : ''),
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
      if (!(await confirmAction('Remove this sponsor?'))) return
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
      if (!(await confirmAction('Reset all keyboard shortcuts?'))) return
      D.keys = {}
      break
    case 'backup':
      return serial
        .then(() => api('backup'))
        .then((b) => download('CricCast-' + Date.now() + '.json', JSON.stringify(b)))
    case 'csv':
      return exportStats(reportTables())
    default:
      return
  }
  dialog.close()
  update()
}

async function submit(f) {
  const x = Object.fromEntries(new FormData(f)),
    t = D.teams[teamId]
  let { name, role, code } = x
  if (f.id.startsWith('cup')) return hubSubmit(f, x)
  switch (f.id) {
    case 'hero': {
      const id = heroId(x.source)
      if (!id) throw Error('Paste a CricHeroes modern-edge link or a numeric match ID for Star of Padne.')
      D.hero = { id, effects: !!D.hero?.effects, hidden: !!D.hero?.hidden, clear: Date.now() }
      save()
      toast('Checking Padne match ' + id)
      return
    }

    case 'schedule': {
      x.title = x.title.trim() || Competition.newTitle(D, 'Tournament')
      x.pool = x.pool.trim() || 'A'
      if (D.cups.some((c) => c.title === x.title.trim()))
        throw Error('Schedule managed fixtures in Tournaments.')
      const matches = Competition.fixtures(D, {
        ...x,
        overs: +x.overs,
        teams: new FormData(f).getAll('clubs').map(Number),
      })
      D.matches.push(...matches)
      matchArchive = false
      matchFilter = matches[0].title
      dialog.close()
      commit()
      toast(matches.length + (matches.length === 1 ? ' fixture added' : ' fixtures added'))
      return
    }
    case 'qualify': {
      const { round, pairs } = Competition.nextRound(summary, +x.count)
      if (pairs.flat().some((id) => D.teams[id].archived)) throw Error('Restore the qualifying teams first.')
      proposed = pairs.map((teams, j) => ({
        title: M.title,
        stage: round + (pairs.length > 1 ? ' ' + (j + 1) : ''),
        round,
        teams,
        venue: x.venue,
        overs: +x.overs,
        toss: 0,
        choice: 'Bat',
        bpo: M.bpo,
        pp: Math.min(M.pp, +x.overs),
        limit: Math.ceil(x.overs / 5),
        nb: M.nb,
        wide: M.wide,
        free: M.free,
        pending: true,
        innings: [newInnings()],
      }))
      modal(
        round + ' pairings',
        form(
          'bracketSave',
          table(proposed.map((m) => [m.stage, ...m.teams.map((id) => D.teams[id].name)])) +
            '<p>Check these teams against the official qualifiers. Existing fixtures will stay unchanged if results are corrected later.</p>',
          'Schedule round',
        ),
      )
      return
    }
    case 'bracketSave':
      D.matches.push(...proposed)
      proposed = null
      matchFilter = M.title
      matchArchive = false
      page = 'Matches'
      dialog.close()
      commit()
      return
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
        fielder: x.fielder === '' ? null : +x.fielder,
        other: !!+x.other,
        next: +x.next,
      })
    case 'line':
      if (x.x == null || x.y == null || x.z == null || x.x === x.y)
        throw Error('Select two different batters and a bowler.')
      if (
        M.limit &&
        S.bowlers[x.z].b >= M.limit * M.bpo &&
        !(await confirmAction('Override the bowler limit?'))
      )
        return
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
      if (!S.done && !(await confirmAction('End the first innings now?'))) return
      M.innings.push(newInnings(1 - I.bat, +x.target))
      D.selected = [1 - I.bat, 0]
      clearAll()
      dialog.close()
      commit()
      return lineDialog()
    case 'newMatch':
    case 'editMatch': {
      const quick = x.customA != null
      const sides = quick ? Competition.customSides(D.teams, [x.customA, x.customB], +x.size) : null
      if (quick) {
        const n = +x.overs
        Object.assign(x, {
          toss: 0,
          choice: 'Bat',
          free: 1,
          pp: n === 20 ? 6 : Math.ceil(n / 5),
          limit: Math.ceil(n / 5),
          wide: 1,
          nb: 1,
        })
      }
      x.title = x.title.trim() || (f.id === 'editMatch' ? M.title : Competition.newTitle(D, 'Match'))
      x.stage =
        x.stage.trim() ||
        (f.id === 'editMatch' ? M.stage : quick ? 'Match 1' : 'Match ' + (D.matches.length + 1))
      if (quick && x.stage === 'Super over')
        throw Error('Use a different fixture name. Super over is reserved.')
      let edit = f.id === 'editMatch',
        toss = +(x.toss ?? M?.toss ?? 0),
        choice = x.choice ?? M?.choice ?? 'Bat',
        teams = quick
          ? sides.ids
          : x.a != null
            ? [+x.a, +x.b]
            : (x.startId != null ? D.matches[+x.startId] : M).teams
      const old = edit ? M : x.startId != null ? D.matches[+x.startId] : x.stage === 'Super over' ? M : null
      if (D.cups.some((c) => c.title === x.title.trim() && c.id !== old?.cupId))
        throw Error('Schedule managed fixtures in Tournaments.')
      if (old?.cupId && !old.super && x.stage === 'Super over' && (edit || x.startId != null))
        throw Error('Choose a different fixture name.')
      if (teams[0] === teams[1]) throw Error('Select two different teams.')
      let pool =
        x.round === 'Group'
          ? x.pool
              .trim()
              .replace(/^group\s+/i, '')
              .trim()
              .toUpperCase()
          : ''
      if (x.round === 'Group' && !pool) pool = 'A'
      if (
        pool &&
        x.stage !== 'Super over' &&
        D.matches.some(
          (other, id) =>
            id !== (edit ? D.active : x.startId == null ? -1 : +x.startId) &&
            !other.super &&
            other.title === x.title.trim() &&
            other.round === 'Group' &&
            other.pool !== pool &&
            other.teams.some((t) => teams.includes(t)),
        )
      )
        throw Error('A team already belongs to a different group in this tournament.')
      let m = {
        ...(old?.cupId
          ? { cupId: old.cupId, sourceId: old.sourceId, ko: old.ko, slot: old.slot, when: old.when }
          : {}),
        round: x.round,
        pool,
        startedAt: edit ? M.startedAt : Date.now(),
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
        innings:
          edit && x.a == null && (!M.cupId || I.balls.length || M.innings.length > 1 || M.demo)
            ? M.innings
            : [newInnings(choice === 'Bat' ? toss : 1 - toss)],
      }
      for (let k of ['overs', 'bpo', 'pp', 'limit', 'nb', 'wide']) m[k] = +x[k]
      m.pp = Math.min(m.overs, m.pp)
      if (quick) {
        delete m.startedAt
        m.pending = true
        const staged = [...D.teams, ...sides.added]
        calc(m, m.innings[0], staged)
        D.teams.push(...sides.added)
        const id = D.matches.push(m) - 1
        matchArchive = false
        matchFilter = ''
        dialog.close()
        page = 'Matches'
        main.scrollTop = 0
        commit()
        if (+x.later === 0) return matchForm(m, false, id)
        return toast('Match scheduled. Choose Start match when ready.')
      }
      for (let i of m.innings) calc(m, i, D.teams)
      if (edit && M.demo) m.demo = true
      if (edit) D.matches[D.active] = m
      else if (x.startId != null) D.matches[+x.startId] = m
      else D.matches.push(m)
      dialog.close()
      switchMatch(edit ? D.active : x.startId != null ? +x.startId : D.matches.length - 1)
      if (!edit) lineDialog()
      return
    }
    case 'team':
    case 'editTeam': {
      const add = f.id === 'team'
      name = name.trim()
      const cupId = add ? undefined : t.cupId
      const others = D.teams.filter((other, j) => other.cupId === cupId && (add || j !== teamId))
      const c = x.register != null ? getCup() : null
      code =
        code.trim().toUpperCase() ||
        Competition.teamCode(c ? [...others, ...c.draw.flat().map((i) => D.teams[i])] : others, name)
      if (
        !name ||
        others.some((other) => other.code === code || other.name.toLowerCase() === name.toLowerCase())
      )
        throw Error('Use a unique team name and short code.')
      const obj = { name, code, color: x.color }
      if (add) {
        const players = Competition.squad(x.players, x.size)
        const id = D.teams.push({ ...obj, players }) - 1
        if (c) {
          try {
            Cups.addTeam(D, c, id, +x.register)
          } catch (e) {
            D.teams.pop()
            throw e
          }
        } else {
          teamArchive = false
          teamId = id
        }
      } else Object.assign(t, obj)
      break
    }
    case 'playerNames': {
      if (
        x.size &&
        +x.size !== t.players.length &&
        D.matches.some((m) => m.teams.includes(teamId) && (!m.pending || m.decision))
      )
        throw Error('Squad size is locked after play starts.')
      t.players = Competition.squad(x.players, x.size, t.players)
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
      const slot = editing < 0 ? t.players.length : editing
      const original = t.players[slot]
      t.players[slot] = {
        ...original,
        name: name.trim() || original?.name || 'Player ' + (slot + 1),
        temporary: !name.trim() && (!original || !!original.temporary),
        role,
        no: +x.no,
      }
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
        motion: x.motion,
        strip: x.strip,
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
  if (id.startsWith('cupLogo')) D.cups.find((c) => c.id === id.split(':')[1]).logo = url
  else if (id === 'team') D.teams[teamId].logo = url
  else if (id.startsWith('p')) D.teams[teamId].players[+id.slice(1)].photo = url
  else if (id.startsWith('s')) D.sponsors[+id.slice(1)].logo = url
  else D.style[id] = url
  dialog.close()
  commit()
  toast(url ? 'Image imported' : 'Image removed')
}
document.onchange = async (e) => {
  const el = e.target
  if (el.id === 'fixtureFilter') {
    matchFilter = el.value
    return render()
  }
  if (el.name === 'format' && !+el.value) {
    el.form.elements.overs.focus()
    el.form.elements.overs.select()
  }
  if (el.name === 'overs' && el.validity.valid && el.form?.elements.format) {
    const fields = el.form.elements
    fields.format.value = [5, 10, 20, 50].includes(+el.value) ? el.value : 0
    if (+fields.pp.value > +el.value) fields.pp.value = el.value
  }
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
  const ownerTeam = D.teams[teamId],
    ownerSponsor = D.sponsors[Number(el.dataset.img?.slice(1))]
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
      if (await confirmAction('Replace current shortcuts and quick graphics?')) {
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
        (b.state.active !== -1 &&
          (!b.state.matches[b.state.active] || b.state.matches[b.state.active].archived))
      )
        throw Error('Invalid backup')
      for (let m of b.state.matches) for (let i of m.innings) calc(m, i, b.state.teams)
      if (!(await confirmAction('Replace all matches, teams and settings from this backup?'))) return
      D = b.state
      delete D.resume
      hubId = rosterCup = null
      teamArchive = matchArchive = false
      matchFilter = ''
      poolView = null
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
    let url = await api('upload', png)
    const slot = el.dataset.img
    if (
      ((slot === 'team' || slot.startsWith('p')) && ownerTeam !== D.teams[teamId]) ||
      (slot.startsWith('s') && ownerSponsor !== D.sponsors[Number(slot.slice(1))])
    )
      return toast('Selection changed. Please import the image again.')
    setImg(slot, url)
  } catch (e) {
    showError(e.message)
  }
}
function run(id) {
  try {
    if (/^([0-6]|swap)$/.test(id)) {
      if (Date.now() - lastPress < 210) return
      lastPress = Date.now()
    }
    let res = act(id)
    if (res?.catch) res.catch((e) => showError(e.message))
  } catch (e) {
    showError(e.message)
  }
}
document.onclick = (e) => {
  const b = e.target.closest('[data-a]')
  if (b) {
    e.preventDefault()
    run(b.dataset.a)
  }
}
document.onsubmit = async (e) => {
  e.preventDefault()
  try {
    await submit(e.target)
  } catch (e) {
    showError(e.message)
  }
}
document.onkeydown = async (e) => {
  if (!D || e.repeat || e.isComposing || $('dialog:not(:first-of-type)[open]')) return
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
    if (found && !(await confirmAction(k + ' is assigned to ' + names[found] + '. Reassign it?'))) return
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
  if (page === 'Output') {
    const c =
      { clear: 'clear', bar: 'toggle', '!Player card': 'Player card' }[id] ||
      (id.startsWith('!') ? id.slice(1) : '')
    const n =
      c && [...document.querySelectorAll('.heroDesk [data-a]')].find((b) => b.dataset.a === 'hero:' + c)
    if (n) {
      e.preventDefault()
      if (!n.disabled) run('hero:' + c)
      return
    }
  }
  if (
    page === 'Tournaments' &&
    getCup() &&
    hubTab === 'Broadcast' &&
    ['cupPrev', 'cupNext', 'take'].includes(id)
  ) {
    e.preventDefault()
    return run(id === 'take' ? 'cupLive' : id)
  }
  if (['cupPrev', 'cupNext'].includes(id)) return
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
// Keep drafts separate from submitted data. Rebuild known editors, never replay a saved action.
function workspaceView() {
  const editor = dialog.open && dialog.querySelector('form')
  const forms = [...document.forms]
    .filter((f) => f.id && (!dialog.contains(f) || dialog.open))
    .map((f) => ({
      id: f.id,
      fields: [...f.elements]
        .filter((el) => el.name && el.type !== 'file')
        .map((el) => ({
          name: el.name,
          value: el.value,
          checked: el.checked,
        })),
    }))
  return {
    page,
    teamArchive,
    teamId,
    rosterCup,
    matchArchive,
    matchFilter,
    poolView,
    hubId,
    hubTab,
    cupArchive,
    cueIndex,
    featuredKey,
    filter,
    preview,
    tab,
    scroll: main.scrollTop,
    editor: editor?.id,
    editing,
    forms,
    focus: document.activeElement?.name,
    caret: document.activeElement?.selectionStart,
    dialogScroll: dialog.scrollTop,
  }
}
function restoreView(v) {
  if (!v || !Object.hasOwn(nav, v.page)) return
  page = v.page
  teamArchive = !!v.teamArchive
  if (D.teams[v.teamId]) teamId = v.teamId
  rosterCup = D.cups.find((c) => c.id === v.rosterCup)?.id || null
  matchArchive = !!v.matchArchive
  matchFilter = v.matchFilter || ''
  poolView = v.poolView ?? null
  hubId = D.cups.find((c) => c.id === v.hubId)?.id || null
  if (cupTabs.includes(v.hubTab)) hubTab = v.hubTab
  cupArchive = !!v.cupArchive
  cueIndex = Number(v.cueIndex) || 0
  featuredKey = v.featuredKey || ''
  if (Object.hasOwn(family, v.filter)) filter = v.filter
  if (Object.values(family).flat().includes(v.preview) && group(v.preview) !== 'Events') preview = v.preview
  if (statusInfo.ips[v.tab]) tab = v.tab
}
async function restoreDraft(v) {
  if (!Array.isArray(v?.forms)) return
  const c = getCup(),
    t = D.teams[teamId]
  const fields = v.forms.find((f) => f.id === v.editor)?.fields || []
  const value = (name) => fields.find((x) => x.name === name)?.value
  main.scrollTop = v.scroll || 0
  switch (v.editor) {
    case 'team':
      teamForm(null, value('register') != null ? c : null)
      break
    case 'editTeam':
      if (t) teamForm(t)
      break
    case 'playerNames':
      if (t) namesForm(t)
      break
    case 'player':
      if (t) await act(v.editing < 0 ? 'addPlayer' : 'editPlayer:' + Number(v.editing))
      break
    case 'newMatch': {
      const start = value('startId')
      if (value('customA') != null) customMatchForm()
      else if (start != null && D.matches[+start]?.pending) matchForm(D.matches[+start], false, +start)
      else if (start == null && value('stage') === 'Super over' && M) await act('super')
      else if (start == null) matchForm()
      break
    }
    case 'editMatch':
      if (M) matchForm(M, true)
      break
    case 'schedule':
      seriesForm()
      break
    case 'cupCreate':
      cupForm()
      break
    case 'cupSetup':
      if (c) cupForm(c)
      break
    case 'cupFixture':
      if (c) fixtureForm(c, Competition.report(D, c.title), Number(value('idx')))
      break
    case 'deck':
    case 'pick':
    case 'retire':
      if (M) await act(v.editor)
      break
    case 'cupAwards':
    case 'cupSponsors':
      if (c) await hubAction(v.editor)
      break
    case 'qualify':
      if (M) bracketForm()
      break
    case 'cupRound':
    case 'cupFinish':
      if (c) advanceForm(c, Competition.report(D, c.title))
      break
    case 'cupResult':
      if (c && D.matches[+value('idx')]?.cupId === c.id) await hubAction('cupResult:' + Number(value('idx')))
      break
    case 'line':
      if (M) lineDialog(S.newOver)
      break
    case 'delivery':
      if (M) moreDelivery(value('out') ? 'W' : value('kind'))
      break
    case 'correction':
      if (I?.balls[v.editing]) await act('edit:' + Number(v.editing))
      break
    case 'target':
    case 'chase':
      if (M) innings()
      break
  }
  for (const f of document.forms) {
    const saved = v.forms.find((item) => item.id === f.id)
    if (!saved) continue
    if (f.id === 'cupFixture' && f.elements.group) {
      const group = f.elements.group
      group.value = value('group')
      group.onchange()
    }
    for (const el of f.elements) {
      if (!el.name || el.type === 'file' || el.type === 'hidden' || el.disabled || el.readOnly) continue
      const checkbox = el.type === 'checkbox'
      const field = saved.fields.find((x) => x.name === el.name && (!checkbox || x.value === el.value))
      if (!field) continue
      if (checkbox) el.checked = field.checked
      else if (!el.options || [...el.options].some((opt) => opt.value === field.value)) el.value = field.value
      if (f.id === 'cupCreate' && el.name === 'type') el.onchange?.({ target: el })
    }
  }
  if (dialog.open) dialog.scrollTop = v.dialogScroll || 0
  if (v.focus) {
    const el = [...(dialog.open ? dialog : main).querySelectorAll('input,textarea,select')].find(
      (el) => el.name === v.focus,
    )
    el?.focus({ preventScroll: true })
    if (el && el.selectionStart != null && v.caret != null) el.setSelectionRange(v.caret, v.caret)
  }
}
async function prepareClose() {
  if (!D || failed) throw Error('The workspace is not saved.')
  if ($('#confirmAction')) return false
  if (
    !(await confirmAction(
      'Save this workspace and exit CricCast Pro? Live outputs will disconnect.',
      'Save & exit',
    ))
  )
    return false
  const snapshot = workspaceView()
  const cover = document.createElement('dialog')
  cover.innerHTML = '<div class=pad>Saving workspace…</div>'
  document.body.append(cover)
  cover.showModal()
  cover.oncancel = (e) => e.preventDefault()
  try {
    await serial
    if (failed) return false
    D.resume = snapshot
    save()
    await serial
    return !failed
  } finally {
    if (D) delete D.resume
    cover.close()
    cover.remove()
  }
}

async function boot() {
  let a = await api('state')
  rev = a.rev
  D = a.state || { ...example(), teams: [], matches: [], active: -1, selected: [0, 0], bar: false }
  D.cups ??= []
  let viewState = D.resume
  delete D.resume
  const reloadKey = 'studio-view-' + token
  try {
    const reload = sessionStorage.getItem(reloadKey)
    if (reload) viewState = JSON.parse(reload)
    sessionStorage.removeItem(reloadKey)
  } catch {}
  await ping()
  // Load this edition's schedule once. Keep a live desk, a draft or a saved event intact.
  let setupError
  try {
    viewState = padneStart(D, viewState, Competition, Cups)
  } catch (error) {
    setupError = error.message
  }
  restoreView(viewState)
  commit()
  if (setupError) toast(setupError)
  try {
    await restoreDraft(viewState)
  } catch {
    toast('Workspace restored. Reopen the editor to continue.')
  }
  window.addEventListener('pagehide', () => {
    if (!failed) sessionStorage.setItem(reloadKey, JSON.stringify(workspaceView()))
  })
  setInterval(ping, 2200)
  setInterval(() => {
    let now = Date.now()
    if ((D.until && now > D.until) || D.queue.some((e) => e.end <= now)) {
      if (D.until && D.until < now) {
        D.card = ''
        D.special = null
        D.until = 0
      }
      compute()
      if (page === 'Studio') refreshStudio()
      else if (page === 'Tournaments' && !D.special) render()
      else if ($('.canvas')) view()
    }
    if (
      $('.canvas') &&
      page !== 'Tournaments' &&
      (D.queue.length || D.sponsor || D.card === 'Countdown' || preview)
    )
      view()
  }, 90)
  window.onresize = () => {
    if ($('.canvas')) view()
  }
  document.onfullscreenchange = () => setTimeout(view, 60)
}
boot().catch((e) => modal('Could not open workspace', esc(e.message)))

function exportStats(tables) {
  return download(
    'CricCast-Stats.csv',
    Object.entries(tables)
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
}
