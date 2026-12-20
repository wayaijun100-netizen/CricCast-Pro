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
  <section class="card monitor"><div class="bar">${ico('monitor-play', 17)}<span id="monitorLabel">Program</span><div class="push"></div><span id="themeLabel">${esc(settings.theme)}</span>${btn('position', 'Position', 'mouse-pointer-2', 'plain', 'Move scoreboard only')}${btn('expand', '', 'maximize', 'plain', 'Expand monitor')}</div>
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
// Twelve stable positions per bank. Missing data disables a key instead of moving it.
let bank = 'Quick',
  replayId = ''
const defaultKeys = '1234567890-='
const storageName = 'criccast.graphicKeys.v1'
function readKeys() {
  try {
    const keys = localStorage.getItem(storageName)
    if (/^[A-Z0-9=\-]{12}$/.test(keys) && new Set(keys).size === 12) return keys
  } catch {}
  return defaultKeys
}
let bankKeys = readKeys(),
  editingKey = -1
function keyDialog() {
  const keys = graphics()
    .map(
      ([, name], i) =>
        `<button data-a="bind:${i}" class="${i === editingKey ? 'picked' : ''}"><kbd>${bankKeys[i]}</kbd>${esc(name)}</button>`,
    )
    .join('')
  modal(
    'Broadcast shortcuts',
    `<div class="keyMap">${keys}</div><p>${editingKey < 0 ? 'Click a key to change it. Each position uses the same key across all tabs.' : 'Press A–Z, 0–9, − or =. If a key is in use the two positions swap.'}</p>` +
      table(
        ['Key', 'Graphic'],
        [
          ...Object.entries(shortcuts),
          ['Esc', 'Return to score'],
          ['Space', 'Hide or show output'],
          ['Ctrl + Shift + X', 'Clear all'],
        ],
      ) +
      row(
        btn('defaultKeys', 'Reset keys', 'rotate-ccw'),
        '<div class="push"></div>',
        btn('cancel', 'Done', 'check', 'primary'),
      ),
  )
}
function saveKeys(keys) {
  try {
    localStorage.setItem(storageName, keys)
  } catch {
    return toast('Unable to save shortcut preferences.')
  }
  bankKeys = keys
  editingKey = -1
  drawDeck()
  keyDialog()
}
const selectReplay = () => day.past.find((g) => g.id === replayId) || day.past[0]
// Selecting a team or typing a name never changes program output.
let rosterFilter = '1',
  query = '',
  previewStyle = {},
  replayBar = false
const connected = () => (settings.id && notice?.id === settings.id ? notice.match : null)
function currentGame() {
  const listed = [...day.live, ...day.upcoming, ...day.past].find((g) => g.id === settings.id)
  const g = connected()
  if (g) return { id: settings.id, teams: g.teams, status: g.ended ? 'past' : 'connected' }
  if (settings.id) return listed || { id: settings.id, teams: [], status: 'waiting' }
  return day.live[0] || day.upcoming[0] || selectReplay()
}
function currentPanel() {
  return (
    heading('Current match', 'Star of Padne  ·  Broadcast controls', btn('find', 'Find by link', 'radio')) +
    '<div id="otherLive"></div>' +
    '<div class="card currentBox" id="nowPlaying"></div>' +
    `<div class="sectionHead">Player cards<div class="push"></div>${btn('roster:1', 'Team 1')}${btn('roster:2', 'Team 2')}${btn('roster:all', 'All teams')}</div>
    <div class="row playerFilter"><input type="search" placeholder="Search players or teams" id="personSearch" aria-label="Search players or teams" value="${esc(query)}">
    <select id="teamFilter" aria-label="Filter squads"><option value="all">All teams</option>${day.teams.map((t) => `<option value="t${t.id}">${esc(t.name)}</option>`).join('')}</select></div>
    <div class="card" id="playerList"></div>`
  )
}
function updateCurrent() {
  if (!$('#nowPlaying')) return
  const g = currentGame(),
    match = connected(),
    ready = !!settings.id
  const live = day.live.filter((v) => v.id !== settings.id && v.id !== g?.id)
  const links = live
    .map(
      (v) =>
        `<div class="joinLive"><strong>${esc(v.teams.map((t) => side(t).code).join(' vs '))}</strong><span class="push"></span>${btn('connect:' + v.id, 'Show live', 'radio', 'primary')}</div>`,
    )
    .join('')
  const other = $('#otherLive')
  if (links !== other._links) {
    other._links = links
    other.innerHTML = links
    icons()
  }
  const names = g?.teams.map((t) => side(t).code).join(' vs ') || 'Waiting for teams'
  const status = match
    ? match.ended
      ? 'Final'
      : match.status === 'live'
        ? 'Live'
        : 'Following'
    : ready
      ? 'Connecting'
      : g?.status === 'past'
        ? 'Last result'
        : g?.status === 'live'
          ? 'Available'
          : 'Upcoming'
  const control = ready
    ? btn('return', 'Scoreboard', 'monitor-play', 'primary')
    : g?.status === 'live'
      ? btn('connect:' + g.id, 'Show live', 'radio', 'primary')
      : g?.status === 'past'
        ? show('finalbar:' + g.id, 'Show final bar')
        : g?.status === 'upcoming'
          ? btn('connect:' + g.id, 'Follow', 'radio', 'primary')
          : ''
  const first = match?.teams.find((t) => t.batting)
  const total = match?.totals.find((t) => t.teamId === first?.id)
  const info =
    match?.error ||
    (match
      ? [
          first && total ? side(first).code + ' ' + total.score + '  (' + total.ov + ' ov)' : '',
          match.summary,
        ]
          .filter(Boolean)
          .join(' · ')
      : ready
        ? notice?.message
        : g?.status === 'live'
          ? g.teams.map((t) => t.name).join(' vs ') + ' · Select Show live for the scorecard.'
          : 'Test the scoreboard privately or select a player to show on air.')
  const header = `<div class="row"><small class="statusBadge">${esc(status)}</small><strong>${esc(names)}</strong><span class="push"></span>${control}</div>
    <p>${esc(info)}</p>`
  const roles = ['Striker', 'Non-striker', 'Bowler']
  const active =
    match?.active.some(Boolean) && !match.ended
      ? `<div class="onField">${roles
          .map((r, i) => {
            const p = match.active[i]
            const figures = p
              ? i === 2
                ? p.w + '–' + p.r + ' (' + Matchday.ov(p.b) + ' ov)'
                : p.r + ' (' + p.b + ')'
              : ''
            return `<button data-a="card:${r}" ${!p ? 'disabled' : ''}><small>${r}</small><b>${esc(p?.name || 'Pending')}</b><strong>${esc(figures)}</strong></button>`
          })
          .join('')}</div>`
      : ready
        ? ''
        : row(btn('previewBar', 'Test scorebar', 'eye'), btn('refresh', 'Check live', 'refresh-cw'))
  const box = $('#nowPlaying')
  if (box._view !== header + active) {
    box._view = header + active
    box.innerHTML = box._view
    icons()
  }
  const input = $('#personSearch')
  input.oninput = () => {
    query = input.value
    drawPlayers()
  }
  $('#teamFilter').onchange = (e) => {
    rosterFilter = e.target.value
    query = ''
    input.value = ''
    drawPlayers()
  }
  drawPlayers()
}
function drawPlayers() {
  const root = $('#playerList')
  if (!root) return
  const g = currentGame(),
    match = connected(),
    selected = g?.teams[Number(rosterFilter) - 1]
  const key = selected ? 't' + selected.id : rosterFilter
  const selector = $('#teamFilter')
  selector.value = key
  for (const b of document.querySelectorAll('[data-a^="roster:"]')) {
    const val = b.dataset.a.slice(7)
    b.classList.toggle('picked', rosterFilter === val)
    b.disabled = val !== 'all' && !g?.teams[Number(val) - 1]
  }
  const filter = query.trim().toLowerCase()
  const teams = day.teams.slice()
  for (const t of match?.teams || []) if (!teams.some((x) => x.id === t.id)) teams.push({ ...t, players: [] })
  const html =
    teams
      .filter((t) => key === 'all' || key === 't' + t.id)
      .map((t) => {
        const onField = match?.teams.find((x) => x.id === t.id)
        const lineup = onField?.players || []
        const figures = (match?.performances || []).filter((x) => x.teamId === t.id)
        const pool = new Map(t.players.map((p) => [p.id, p]))
        for (const p of [...lineup, ...figures]) if (p.id && !pool.has(p.id)) pool.set(p.id, p)
        const people = [...pool.values()].filter((p) =>
          (p.name + ' ' + t.name + ' ' + side(t).code).toLowerCase().includes(filter),
        )
        if (filter && !people.length) return ''
        const role = onField && !match.ended ? (onField.batting ? 'Batting' : 'Bowling') : 'Squad'
        return (
          `<div class="rosterHead">${crest(side(t))}<b>${esc(t.name)}</b><small>${role} · ${people.length}</small><span class="push"></span>${Array.from({ length: Math.ceil(t.players.length / 12) }, (_, i) => show('squad:' + t.id + ':' + i, t.players.length > 12 ? 'Squad ' + (i + 1) : 'Squad')).join('')}</div>` +
          (people
            .map((p) => {
              const perf = figures.filter((x) => x.id === p.id)
              const stats = perf
                .map((x) =>
                  btn(
                    'profile:' + x.key,
                    x.bowl ? 'Bowl ' + x.w + '–' + x.r : 'Bat ' + x.r + ' (' + x.b + ')',
                    '',
                    'mini',
                    'Show this match performance',
                  ),
                )
                .join('')
              const take = t.players.some((v) => v.id === p.id)
                ? show('member:' + t.id + ':' + p.id, 'Card')
                : lineup.some((v) => v.id === p.id)
                  ? btn('profile:' + t.id + '-lineup-' + p.id, 'Card', 'play', 'take')
                  : ''
              return `<div class="personCue"><b>${esc(p.name)}</b>${stats}${take}</div>`
            })
            .join('') || '<p>Waiting for the organizer to publish this roster.</p>')
        )
      })
      .join('') || '<p>No matching players. Try All teams.</p>'
  if (root._view !== html) {
    root.innerHTML = html
    root._view = html
    icons()
  }
  for (const n of root.querySelectorAll('button')) {
    const on = n.dataset.a.startsWith('show:')
      ? n.dataset.a === 'show:' + settings.feature
      : n.dataset.a === 'profile:' + settings.profile
    n.classList.toggle('onAir', on && !settings.hidden)
  }
}

function graphics() {
  const g = bank === 'Replay' ? selectReplay() : day.past[0]
  const id = g?.id
  const feature = (key, label, icon) => ['show:' + key, label, icon]
  const card = (name, icon, label = name) => ['card:' + name, label, icon]
  const intro = feature('intro:' + day.upcoming[0]?.id, 'Up next', 'arrow-right')
  const result = feature('result:' + id, bank === 'Replay' ? 'Result' : 'Latest result', 'flag')
  const award = feature('player:' + id + ':' + g?.award?.id, 'Player award', 'star')
  const compare = feature('compare:' + id, 'Compare', 'chart-column')
  const toss = feature('toss:' + id, 'Toss', 'shuffle')
  const leaders = [
    feature('leaders:runs', 'Top batters', 'star'),
    feature('leaders:wickets', 'Top bowlers', 'target'),
    feature('leaders:sixes', 'Most sixes', 'zap'),
    feature('leaders:fours', 'Most fours', 'bolt'),
    feature('leaders:high', 'Top scores', 'chart-column'),
    feature('leaders:best', 'Best bowling', 'activity'),
    feature('leaders:dots', 'Most dots', 'target'),
    feature('leaders:totals', 'Team totals', 'users'),
    feature('leaders:teams', 'Team wins', 'trophy'),
    feature('stats:all', 'Cup totals', 'layers'),
    feature('results:0', 'Results', 'history'),
    feature('schedule:0', 'Fixtures', 'calendar-days'),
  ]
  if (bank === 'Current') {
    const target = currentGame()
    return [
      settings.id
        ? ['return', 'Scoreboard', 'monitor-play']
        : target?.status === 'live'
          ? ['connect:' + target.id, 'Show live', 'radio']
          : ['previewBar', 'Test scorebar', 'eye'],
      card('Batting pair', 'users', 'Batters'),
      card('Bowler', 'target'),
      card('Partnership', 'users'),
      card('Striker', 'star'),
      card('Non-striker', 'user-round'),
      card('Batting card', 'list', 'Batting'),
      card('Bowling card', 'list', 'Bowling'),
      ['roster:1', 'Team 1', 'users'],
      ['roster:2', 'Team 2', 'users'],
      ['roster:all', 'All players', 'user-round'],
      ['find', 'Find match', 'radio'],
    ]
  }
  if (bank === 'Cup') return leaders
  if (bank === 'Replay')
    return [
      result,
      award,
      compare,
      toss,
      ...[0, 1].flatMap((i) => [
        feature('bat:' + id + ':' + i, 'Batting ' + (i + 1), 'list'),
        feature('bowl:' + id + ':' + i, 'Bowling ' + (i + 1), 'target'),
        feature('fall:' + id + ':' + i, 'Wickets ' + (i + 1), 'activity'),
        feature('extras:' + id + ':' + i, 'Extras ' + (i + 1), 'plus'),
      ]),
    ]
  if (bank === 'Match')
    return [
      card('Match intro', 'play'),
      card('Toss', 'shuffle'),
      card('Venue', 'flag'),
      card('Team comparison', 'users', 'Teams'),
      card('Playing XI', 'users', 'Batting XI'),
      card('Opposition XI', 'users', 'Fielding XI'),
      card('Last over', 'history'),
      card('Bowling analysis', 'target', 'Bowling stats'),
      card('Fall of wickets', 'list', 'Wickets'),
      card('Extras', 'plus'),
      card('Boundaries', 'zap'),
      card('Match result', 'trophy', 'Result'),
    ]
  if (settings.id)
    return [
      card('Striker', 'star'),
      card('Non-striker', 'user-round'),
      card('Bowler', 'target'),
      card('Partnership', 'users'),
      card('Run rate', 'activity', 'Rate / chase'),
      card('This over', 'timer', 'Recent balls'),
      card('Last wicket', 'zap'),
      card('Player card', 'user-round'),
      card('Batting card', 'list', 'Batting'),
      card('Bowling card', 'list', 'Bowling'),
      card('Match intro', 'play'),
      card('Match result', 'trophy', 'Result'),
    ]
  return [
    result,
    award,
    compare,
    toss,
    ...leaders.slice(0, 4),
    leaders[8],
    leaders[9],
    leaders[10],
    day.upcoming.length ? intro : leaders[4],
  ]
}
function updateDeck() {
  const available = notice?.id === settings.id && notice.available
  for (const n of document.querySelectorAll('#liveControls [data-a^="card:"]')) {
    const name = n.dataset.a.slice(5)
    n.disabled = !available?.[name]
    n.setAttribute('aria-pressed', String(!n.disabled && settings.card === name && !settings.hidden))
    n.title = name + (n.disabled ? ' · Waiting for published figures' : '')
  }
}
function drawDeck() {
  const root = $('#liveControls')
  // Taking another graphic should not rebuild the grid or detach a pressed key.
  const key = [bank, settings.id, bankKeys, selectReplay()?.id].join('|')
  if (root._key === key && root._day === day) {
    for (const button of root.querySelectorAll('.cue')) {
      const active =
        button.dataset.a === 'show:' + settings.feature || button.dataset.a === 'card:' + settings.card
      button.setAttribute('aria-pressed', String(!settings.hidden && active))
    }
    updateDeck()
    return
  }
  root._key = key
  root._day = day
  const picker =
    bank === 'Replay'
      ? `<select id="replay" aria-label="Completed match">${day.past.map((g) => `<option value="${esc(g.id)}" ${selectReplay() === g ? 'selected' : ''}>${esc(g.teams.map((t) => side(t).code).join(' vs ') + ' · ' + g.stage + ' · #' + g.id)}</option>`).join('')}</select>`
      : ''
  const active = settings.hidden
    ? ''
    : settings.feature
      ? 'show:' + settings.feature
      : 'card:' + settings.card
  const buttons = graphics()
    .map(([key, label, icon], i) => {
      const off = key.startsWith('show:') && !Matchday.scene(day, key.slice(5), branding)
      const cue = off ? 'Waiting for published figures' : 'Show ' + label
      return `<button type="button" data-a="${esc(key)}" class="cue" aria-pressed="${key === active}" title="${esc(cue)}" ${off ? 'disabled' : ''}>${ico(icon, 16)}<span>${esc(label)}</span><kbd>${bankKeys[i]}</kbd></button>`
    })
    .join('')
  const banks = ['Quick', 'Current', ...(settings.id ? ['Match'] : []), 'Cup', 'Replay']
  root.innerHTML = panel(
    `<span class="bankLabel">Broadcast graphics</span>${picker}`,
    `<div class="cueGrid">${buttons}</div>`,
    `<div class="bankTabs">${banks.map((k) => btn('bank:' + k, k, '', k === bank ? 'picked' : '')).join('')}</div>` +
      (settings.id ? btn('disconnect', '', 'x', 'plain', 'Disconnect match') : ''),
  )
  updateDeck()
  if ($('#replay'))
    $('#replay').onchange = (e) => {
      replayId = e.target.value
      drawDeck()
      icons()
    }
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
  drawDeck()
  updateCurrent()
  if (current && !notice) $('#heroDetails').textContent = current.result
  icons()
  preview()
}
function testBar(root) {
  const theme = settings.theme,
    [accent, secondary] = Matchday.themes[theme]
  // A captured delivery, rendered locally only. No program command is sent.
  const t = (id) => side(day.teams.find((t) => t.id === id) || { id, name: 'Team' })
  paint(root, {
    style: {
      ...previewStyle,
      scoreX: settings.scoreX,
      scoreY: settings.scoreY,
      theme,
      accent,
      secondary,
      speed: 1,
      motion: 'Balanced',
    },
    mode: previewStyle.mode,
    sponsors: [],
    queue: [],
    bar: true,
    m: { bpo: 6 },
    s: {
      bat: t(15418508),
      bowl: t(15418517),
      score: '50/4',
      ov: '3.5',
      p: { name: 'Midhun n', r: 1, b: 2 },
      u: { name: 'Bavith', r: 10, b: 7 },
      q: { name: 'Rashi', w: 0, r: 12, b: 5 },
      over: ['Wd', 'Wd', '0', '6', '0', '2', 'Nb', '1'],
      feedLine: 'REPLAY  •  NEED 31 OFF 7  •  RRR 26.57',
    },
  })
}
function positionDialog() {
  modal(
    'Scoreboard position',
    `<div class="moveStage screen" tabindex="0" aria-label="Drag the scorebar or use the arrow keys"><div class="canvas"></div></div>
    <div class="moveTools"><label>X offset<input type="number" id="moveX" step="1"></label><label>Y offset<input type="number" id="moveY" step="1"></label>
    ${btn('resetBar', 'Reset', 'rotate-ccw')}<span class="push"></span>${btn('cancel', 'Cancel')}${btn('applyBar', 'Apply position', 'check', 'primary')}</div>
    <p>Private preview at 1920 × 1080. Drag the bar or use arrow keys. Hold Shift for 10 px. Only the scorebar moves.</p>`,
  )
  const stage = $('.moveStage'),
    root = stage.querySelector('.canvas')
  const x = $('#moveX'),
    y = $('#moveY')
  const limits = Matchday.bounds(previewStyle)
  x.min = limits.left
  x.max = limits.right
  y.min = limits.top
  y.max = limits.bottom
  testBar(root)
  const layer = root.querySelector('.score')
  let draft, drag
  function move(dx, dy, typing = false) {
    draft = Matchday.place(previewStyle, dx, dy)
    if (!typing) {
      x.value = draft.scoreX
      y.value = draft.scoreY
    }
    layer.style.transform = `translate(${draft.scoreX}px,${draft.scoreY}px)`
  }
  move(settings.scoreX, settings.scoreY)
  x.oninput = y.oninput = () => move(+x.value, +y.value, true)
  x.onchange = y.onchange = () => move(+x.value, +y.value)
  stage.focus()
  stage.onpointerdown = (e) => {
    if (e.button !== 0) return
    const rect = root.querySelector('.bugbar').getBoundingClientRect()
    const scale = root.getBoundingClientRect().width / 1920
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
      move(
        draft.scoreX + (e.clientX - rect.left - rect.width / 2) / scale,
        draft.scoreY + (e.clientY - rect.top - rect.height / 2) / scale,
      )
    drag = { x: e.clientX, y: e.clientY, ...draft, scale }
    stage.setPointerCapture(e.pointerId)
  }
  stage.onpointermove = (e) => {
    if (drag)
      move(drag.scoreX + (e.clientX - drag.x) / drag.scale, drag.scoreY + (e.clientY - drag.y) / drag.scale)
  }
  stage.onlostpointercapture = () => {
    drag = null
  }
  stage.onkeydown = (e) => {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    const step = e.shiftKey ? 10 : 1
    move(
      draft.scoreX + step * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')),
      draft.scoreY + step * ((e.key === 'ArrowDown') - (e.key === 'ArrowUp')),
    )
  }
  dialog.querySelector('[data-a="resetBar"]').onclick = () => move(0, 0)
  dialog.querySelector('[data-a="applyBar"]').onclick = () => {
    move(+x.value, +y.value)
    select(draft, false).catch((e) => toast(e.message))
  }
}

function preview() {
  const root = $('.screen .canvas')
  const last = day.past[0]
  const test =
    (replayBar || (bank === 'Current' && !day.live.length && !settings.hidden)) &&
    !settings.id &&
    (!settings.feature || settings.hidden)
  const empty = test || (!settings.hidden && !settings.id && !settings.feature && !!last)
  root.hidden = !empty
  $('#monitorLabel').textContent = empty ? 'Preview only' : settings.hidden ? 'Output hidden' : 'Program'
  if (!empty) {
    root.replaceChildren()
    return
  }
  const theme = settings.theme,
    [accent, secondary] = Matchday.themes[theme]
  if (test) {
    testBar(root)
    $('#heroStatus').title = $('#heroStatus').textContent =
      'Scorebar test · Strikers Udinoor vs Universal Padne'
    $('#heroDetails').textContent =
      'Recorded delivery · Private preview only. Choose Show live for a new match.'
    return
  }
  const listed = bank === 'Current' && day.live[0]
  paint(root, {
    special: Matchday.scene(day, listed ? 'intro:' + listed.id : 'result:' + last.id, branding),
    card: 'Tournament',
    style: { theme, accent, secondary, speed: 1, motion: 'Balanced' },
    sponsors: [],
    queue: [],
  })
  $('#heroStatus').title = $('#heroStatus').textContent = listed
    ? 'Match started · ' + listed.teams.map((t) => t.name).join(' vs ')
    : 'Latest result · ' + last.result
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
    $('#heroStatus').title = $('#heroStatus').textContent = e.data.message
    $('#heroDetails').title = $('#heroDetails').textContent = e.data.details
  }
  updateDeck()
  updateCurrent()
  const match = notice.match
  if (!match || !settings.id || notice.id !== settings.id) return
  const tile = document.querySelector('.game.now[data-match="' + settings.id + '"]')
  if (!tile) return
  for (const total of match.totals) {
    const team = tile.querySelector('[data-team="' + total.teamId + '"]')
    if (team) {
      team.querySelector('small').textContent = total.ov
      team.querySelector('strong').textContent = total.score
    }
  }
  tile.querySelector('.livePill').textContent = match.ended ? 'FINAL' : 'LIVE'
  const foot = tile.querySelector('.gameFoot span')
  if (match.error || match.summary) foot.textContent = match.error || match.summary
})
function fixture(g) {
  const past = g.status === 'past',
    live = g.status === 'live'
  return `<article data-match="${esc(g.id)}" class="game ${live ? 'now' : ''}"><div class="meta">${live ? '<span class="livePill">LIVE</span>' : ''}${esc([date(g.date), g.stage, g.overs ? g.overs + ' overs' : ''].filter(Boolean).join('   ·   '))}<span class="push"></span>#${esc(g.id)}</div>
 ${g.teams.map((t) => `<div class="opponent" data-team="${+t.id}">${crest(side(t))}<b>${esc(t.name)}</b><span class="push"></span><small>${g.innings?.find((x) => x.teamId === t.id)?.ov || ''}</small><strong>${esc(t.score || '')}</strong></div>`).join('')}
 <div class="gameFoot"><span>${esc(g.result || (past ? 'Completed' : live ? 'In progress' : 'Upcoming'))}</span>${past ? btn('view:' + g.id, 'Scorecard', '', 'plain') + show('result:' + g.id) : show('intro:' + g.id, 'Intro') + btn('connect:' + g.id, live ? 'Show live' : 'Follow', 'radio', 'primary')}</div></article>`
}
const heading = (t, sub, right = '') =>
  `<div class="pagehead"><div><h1>${esc(t)}</h1><p>${esc(sub)}</p></div>${right}</div>`
function matchDay() {
  if (bank === 'Current') return currentPanel()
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
      show('finalbar:' + g.id, 'Final bar'),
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
  const detail = ['compare', 'toss', 'fall', 'extras'].map((k, i) => {
    const key = k + ':' + g.id + (i > 1 ? ':' + inning : '')
    return Matchday.scene(day, key, branding) ? show(key, ['Compare', 'Toss', 'Wickets', 'Extras'][i]) : ''
  })
  html += row(...detail)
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
          row(...t.players.map((p) => show('member:' + t.id + ':' + p.id, p.name))) +
            table(
              ['Player', 'Runs', 'Balls', '6s', 'Wickets'],
              t.players.map((v) => {
                const p = players.get(v.id)
                return [
                  v.name,
                  p?.bat ? p.r : '—',
                  p?.bat ? p.b : '—',
                  p?.bat ? p.s : '—',
                  p?.bowl ? p.w : '—',
                ]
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
      'Scoreboard position',
      row(
        btn('position', 'Move scoreboard', 'mouse-pointer-2', 'primary'),
        `<span>X ${settings.scoreX} px · Y ${settings.scoreY} px</span>`,
      ),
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
    const moving = Object.hasOwn(patch, 'scoreX')
    if (moving && next.scoreX === settings.scoreX && next.scoreY === settings.scoreY) return dialog.close()
    const revision = await api('program', JSON.stringify({ settings: next, rev }))
    if (settings.id !== next.id) {
      if (bank !== 'Current') bank = 'Quick'
      rosterFilter = '1'
      query = ''
      replayBar = false
      if ($('#personSearch')) $('#personSearch').value = ''
      if (notice?.id !== next.id) notice = null
    }
    if (next.hidden) replayBar = false
    const changedMatch = settings.id !== next.id
    settings = next
    if (changedMatch && page === 'Match day') browse()
    rev = revision
    if (dialog.open && (moving || !dialog.querySelector('.moveStage'))) dialog.close()
    if (moving) {
      if (page === 'Output') browse()
      preview()
      return
    }
    clearTimeout(expire)
    if ((settings.feature || settings.card) && !settings.hold)
      expire = setTimeout(() => select({ hidden: settings.hidden }).catch((e) => toast(e.message)), 10020)
    if (page === 'Output') draw()
    else drawControls()
  })
  serial = run.catch(() => {})
  return run
}
async function cardAction(c) {
  if (!settings.id) return toast('Select a match first.')
  if (notice?.id !== settings.id || !notice.available?.[c]) return toast('Waiting for published figures.')
  if (c === 'Player card') {
    const { game } = await api('padne-data')
    if (!game) return toast('Waiting for a scorecard.')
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
  updateCurrent()
  icons()
}
async function action(id) {
  const [a, k] = id.split(':')
  const value = id.slice(a.length + 1)
  if (a.startsWith('@')) {
    if (bank === 'Current') bank = 'Quick'
    replayBar = false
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
    case 'previewBar':
      if (settings.id) return toast('Disconnect the match before using the private test.')
      if (settings.feature && !settings.hidden)
        return toast('Clear the graphic before previewing the scorebar.')
      replayBar = true
      return preview()
    case 'roster':
      rosterFilter = k
      query = ''
      if (page !== 'Match day' || bank !== 'Current') {
        page = 'Match day'
        bank = 'Current'
        draw()
      }
      if ($('#personSearch')) $('#personSearch').value = ''
      main.scrollTop = 0
      drawPlayers()
      return
    case 'bank':
      replayBar = false
      bank = k
      if (k === 'Current') {
        page = 'Match day'
        main.scrollTop = 0
        chrome()
      }
      if (page === 'Match day') browse()
      preview()
      if (k === 'Replay' && focusId) replayId = focusId
      drawDeck()
      return icons()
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
    case 'position':
      return positionDialog()
    case 'expand':
      return document.fullscreenElement ? document.exitFullscreen() : $('.screen').requestFullscreen()
    case 'keys':
      editingKey = -1
      return keyDialog()
    case 'bind':
      editingKey = +k
      return keyDialog()
    case 'defaultKeys':
      return saveKeys(defaultKeys)
    case 'find':
      return modal(
        'Find a Padne match',
        `<form id="find"><label class="field">CricHeroes ticker link or match ID<input name="source" type="text" required maxlength="512" placeholder="https://webticker.cricheroes.com/modern-edge/…" autocomplete="off"></label><p>This selects a published match for your output. The organizer controls the score.</p><button type="submit" class="primary">Find match</button></form>`,
      )
    case 'view':
      page = 'Results'
      if (bank === 'Current') {
        bank = 'Quick'
        drawControls()
      }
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
  const keyName = e.key.toUpperCase()
  const plain = !e.ctrlKey && !e.shiftKey && !e.metaKey && !e.altKey
  if (
    dialog.open &&
    dialog.querySelector('.keyMap') &&
    editingKey >= 0 &&
    plain &&
    !e.repeat &&
    !e.isComposing &&
    /^[A-Z0-9=-]$/.test(keyName)
  ) {
    e.preventDefault()
    const next = [...bankKeys]
    const prev = next.indexOf(keyName)
    if (prev >= 0) next[prev] = next[editingKey]
    next[editingKey] = keyName
    return saveKeys(next.join(''))
  }
  if (!settings || e.repeat || e.isComposing || dialog.open || e.target.closest('input,select')) return
  if (plain && keyName.length === 1 && bankKeys.includes(keyName)) {
    const key = document.querySelectorAll('.cueGrid .cue')[bankKeys.indexOf(keyName)]
    if (key && !key.disabled) key.click()
    return
  }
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
    if (change) day = next
    else Object.assign(day, next)
    if (change) {
      if (!day.past.some((g) => g.id === focusId)) focusId = ''
      if (!day.teams.some((t) => t.id === chosenSquad)) chosenSquad = 0
      if (!$('#nowPlaying')) browse()
      else {
        if (day.live.length && !settings.id) replayBar = false
        const oldOptions = Array.from($('#teamFilter').options)
          .slice(1)
          .map((o) => o.value)
          .join()
        if (oldOptions !== day.teams.map((t) => 't' + t.id).join()) browse()
        else updateCurrent()
      }
      drawDeck()
      icons()
      preview()
    }
    syncLabel()
  } catch {
    day.warning = 'Studio disconnected · retrying'
    syncLabel()
  } finally {
    loading = false
    nextSync = setTimeout(() => sync(), day.busy ? 650 : 12500)
  }
}
window.onresize = () => {
  if (settings) preview()
  if (dialog.open && $('.moveStage')) fit($('.moveStage .canvas'))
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
  ;({ settings, rev, branding, previewStyle } = config)
  day = initial
  net = status
  studio()
  nextSync = setTimeout(() => sync(), 1800)
}
boot().catch((e) => modal('Could not load the desk', '<p>' + esc(e.message) + '</p>'))
