const $ = (s) => document.querySelector(s),
  esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x],
    )
const safe = (v) => (/^\/media\/[a-f0-9]{64}$/.test(v) ? v : ''),
  color = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : '#9951ff')
const logo = `<svg viewBox="0 0 54 48" class="brand"><path fill="#b479ff" d="M16 3h36l-7 11H22L11 32H0z"/><path fill="#8345ff" d="m24 18 17 0-6 10h-6l-4 6h19l-7 11H6z"/><path fill="#fff" d="m40 22 12 6-20 2z"/></svg>`
const img = (src, cls = '') => (safe(src) ? `<img class="${cls}" src="${src}">` : '')
function crest(t, code = (t.code || '').slice(0, 3)) {
  if (safe(t.logo)) return img(t.logo, 'crest')
  return `<svg viewBox="0 0 80 80" class="crest" style="color:${color(t.color)}"><path d="M40 3 74 16 69 53 40 76 10 53 6 16Z" fill="#0b0b18" stroke="currentColor" stroke-width="4"/>
 ${t.logo === 'shark' ? '<path fill="currentColor" d="M2 55Q18 32 35 30Q36 19 25 8Q48 12 53 29L78 21 67 35 73 47 55 42Q29 43 15 61L29 46Z"/><path fill="white" d="M16 51 37 41 24 54 55 48 38 61Z"/><path d="m23 36 12-3-5 5Z"/>' : t.logo === 'viper' ? '<path fill="currentColor" d="M0 14 40 23 80 14 64 35 60 48 47 60 54 37 40 43 26 37 33 60 20 48 16 35Z"/><path fill="white" d="m16 24 19 8-8 1zm48 0-19 8 8 1zM32 48l8 4 8-4-8 17z"/>' : `<text x="40" y="49" font-size="${Math.min(24, 72 / code.length)}" font-weight="900" text-anchor="middle" fill="currentColor">${esc(code)}</text>`}</svg>`
}
function portrait(p) {
  if (location.pathname === '/padne-live' && /^\/padne-photo\/[a-f0-9]{64}$/.test(p.photo))
    return `<span class="face published">${esc(
      p.name
        .split(/\s+/)
        .map((v) => v[0])
        .join('')
        .slice(0, 2),
    )}<img src="${esc(p.photo)}" alt=""></span>`
  if (safe(p.photo)) return img(p.photo, 'face')
  if (/^sample[0-3]$/.test(p.photo))
    return `<span class="face" style="background-image:url(/players.png);background-size:200%;background-position:${(+p.photo[6] % 2) * 100}% ${+p.photo[6] > 1 ? 100 : 0}%"></span>`
  return `<span class="face">${esc(
    p.name
      .split(' ')
      .map((v) => v[0])
      .join('')
      .slice(0, 2),
  )}</span>`
}
const balls = (a, n) =>
  a
    .slice(-10)
    .map(
      (x) =>
        `<b class="dot ${x.includes('W') && !x.startsWith('Wd') ? 'red' : x === '4' ? 'a' : x === '6' ? 'b' : ''}">${x === '0' ? '•' : esc(x)}</b>`,
    )
    .join('') +
  '<b class="dot empty"></b>'.repeat(
    Math.min(6, Math.max(0, n - a.filter((v) => !/^Wd|^Nb|^Pen/.test(v)).length)),
  )
const family = {
  Players: [
    'Player card',
    'Tournament player',
    'Striker',
    'Non-striker',
    'Bowler',
    'Dismissal',
    'Partnership',
    'Player of the match',
  ],
  Presentation: [
    'Tournament opener',
    'Match intro',
    'Toss',
    'Umpires',
    'Commentators',
    'Key players',
    'Team introduction',
    'Playing XI',
    'Opposition XI',
    'Team comparison',
    'Venue',
    'Countdown',
    'Lower third',
    'Innings break',
    'Drinks break',
    'Rain delay',
    'Technical break',
    'Match result',
    'Champions',
  ],
  Scorecards: [
    'Batting card',
    'Bowling card',
    'Fall of wickets',
    'Innings summary',
    'Match summary',
    'Manhattan',
    'Wagon wheel',
    'Run rate',
    'Worm',
    'Points table',
    'Upcoming matches',
    'Team form',
    'Fielding',
    'Match results',
    'Top batters',
    'Top bowlers',
  ],
  'Match data': [
    'Target',
    'Required rate',
    'Run rate now',
    'Powerplay',
    'Last six',
    'Boundary count',
    'Last five overs',
    'Projected score',
    'Last over',
    'Super over',
  ],
  Events: [
    'Four',
    'Six',
    'Wicket',
    'No ball',
    'Wide',
    'Free hit',
    '50 runs',
    '100 runs',
    'Hat-trick',
    'Maiden over',
    '50 partnership',
    '100 partnership',
    'Replay',
    '150 runs',
    '200 runs',
  ],
}
const group = (c) => Object.keys(family).find((k) => family[k].includes(c)) || 'Events'
function teamRibbon(team, side, compact) {
  const role = side === 'bat' ? (compact ? 'Bat' : 'Batting') : compact ? 'Bowl' : 'Bowling'
  return `<div class="teamRibbon ${side}"><div class="teamRole">${role}</div><div class="teamCode">${esc(team.code)}</div><div class="scoreText"><div>${esc(team.name)}</div></div></div>`
}
// Measure unscaled text once per change. Keep the scorebar and both role tags fixed.
function fitScoreText(el) {
  const sizes = Array.from(el.querySelectorAll('.scoreText'), (box) => [
    box.firstElementChild,
    Math.min(1, box.clientWidth / (box.firstElementChild.offsetWidth || 1)),
  ])
  for (const [text, scale] of sizes) text.style.transform = scale < 1 ? `scaleX(${scale})` : ''
}
function scorebar(o) {
  const { s, m, style: v } = o
  const compact = o.mode === 'Compact'
  const bat = teamRibbon(s.bat, 'bat', compact)
  const bowl = teamRibbon(s.bowl, 'bowl', compact)
  const line = s.feedLine
    ? esc(s.feedLine)
    : s.free
      ? 'FREE HIT'
      : s.done
        ? outcome(s) || 'End of innings'
        : s.target
          ? `Need ${s.need} off ${s.left}   •   RRR ${s.rrr}`
          : `CRR  ${s.crr}${s.l < m.pp * m.bpo ? ' <i></i> POWERPLAY' : ''}`
  const lower = o.batterRows?.[1] === s.x
  const marker = s.noStrike ? '' : `<em class="${lower ? 'lower' : ''}">▶</em>`
  const person = (p, lead = '') =>
    `<div>${lead} <span>${esc(p.name)}</span><b>${p.r} <small>${p.b}</small></b></div>`
  return `<div class="bugbar ${compact ? 'compact' : v.strip === 'Aligned' ? 'aligned' : ''}" style="bottom:${+v.bottom}%;transform:translateX(-50%) scale(${v.size / 100})">
 <div class="plate"><div class="texture"></div>${compact ? bat + bowl : crest(s.bat, s.bat.code) + '<strong>VS</strong>' + crest(s.bowl, s.bowl.code)}</div>
 <div class="runs"><strong>${s.score}</strong><span>${s.ov} <small>OV</small></span></div>
 <div class="batting">${person(lower ? s.u : s.p, marker)}${person(lower ? s.p : s.u)}</div>
 <div class="bowling"><div><span>${esc(s.q.name)}</span><b>${s.q.missing ? '' : `${s.q.w}-${s.q.r} <small>${overs(s.q.b, m.bpo)}</small>`}</b></div><div class="dots">${balls(s.over, m.bpo)}</div></div>
 <i class="scoreSeam"></i><div class="scoreline">${compact ? '' : bat}<div class="scoreText matchLine"><div>${line}</div></div>${compact ? '' : bowl}</div></div>`
}
// Preserve the live score, strike marker, separators and existing delivery animations.
function patchScore(node, next) {
  if (node.isEqualNode(next)) return
  if (node.classList.contains('plate') && !node.querySelector('.teamRibbon')) {
    node.replaceChildren(...next.childNodes)
    return
  }
  if (node.matches('.dot, em')) node.className = next.className
  const children = Array.from(next.childNodes)
  children.forEach((value, i) => {
    const current = node.childNodes[i]
    if (!current) node.append(value)
    else if (current.nodeName !== value.nodeName) current.replaceWith(value)
    else if (value.nodeType === Node.ELEMENT_NODE) patchScore(current, value)
    else if (current.data !== value.data) current.data = value.data
  })
  while (node.childNodes.length > children.length) node.lastChild.remove()
}
function playerCard(o) {
  let { s, card: c, m } = o,
    p = s.p,
    t = s.bat,
    bowl = false
  if (c === 'Non-striker') p = s.u
  if (c === 'Bowler') {
    p = s.q
    t = s.bowl
    bowl = true
  }
  if (o.external && c === 'Player card' && o.profile) {
    p = o.profile.player
    t = o.profile.teamId === s.bat.id ? s.bat : s.bowl
    bowl = o.profile.bowl
  } else if (c === 'Tournament player' || c === 'Player card' || c === 'Player of the match') {
    bowl = o.selected[0] !== o.bat
    t = bowl ? s.bowl : s.bat
    p = (bowl ? s.bowlers : s.batters)[o.selected[1]] || p
  }
  let stats = bowl
    ? [
        ['Wickets', p.w],
        ['Runs', p.r],
        ['Overs', overs(p.b, m.bpo)],
        ['Economy', rate(p.r, p.b, m.bpo)],
      ]
    : [
        ['Runs', p.r],
        ['Balls', p.b],
        ['Fours', p.f],
        ['Sixes', p.s],
        ['SR', rate(p.r, p.b, 100)],
      ]
  if (c === 'Tournament player') {
    const x = o.tournamentPlayer
    stats = [
      ['Games', x?.apps || 0],
      ['Runs', x?.r || 0],
      ['Best', x?.high || 0],
      ['SR', x ? rate(x.r, x.b, 100) : '—'],
      ['Wkts', x?.w || 0],
    ]
  }
  return `<div class="pcard" ><div class="texture"></div>${portrait(p)}<section> <label>${esc(t.name)} &nbsp; / &nbsp; ${esc(c === 'Tournament player' ? 'Tournament' : c === 'Player of the match' ? c : p.role)} ${p.no == null ? '' : '&nbsp; #' + esc(p.no)}</label><strong>${esc(p.name)}</strong><div class="figures">${stats.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('')}</div></section>${crest(t)}</div>`
}
function board(o) {
  let { s, m, card: c, innings: ins } = o,
    title = c,
    sub = m.title,
    content = '',
    n = m.bpo
  const rows = (data) =>
    `<table>${data.map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table>`
  const team = (t) => `<div>${crest(t)}<strong>${esc(t.name)}</strong></div>`
  let list = s.batters.filter((p) => p.b || p.out || p === s.p || p === s.u)
  switch (c) {
    case 'Tournament opener':
      content = img(o.style.logo, 'heroLogo') + '<strong>' + esc(m.title) + '</strong>' + esc(m.venue)
      title = m.stage
      sub = 'Cricket'
      break
    case 'Team introduction':
      content = team(s.bat)
      sub = m.stage
      title = m.title
      break
    case 'Key players':
      content =
        '<div class="versus">' +
        [s.p, s.u, s.q]
          .map((p) => '<div>' + portrait(p) + '<strong>' + esc(p.name) + '</strong></div>')
          .join('') +
        '</div>'
      break
    case 'Wagon wheel': {
      let lines = s.shots
        .map(
          (p) =>
            '<line x1="50" y1="50" x2="' +
            +p.x +
            '" y2="' +
            +p.y +
            '" stroke="' +
            (p.r === 4 ? '#43eeda' : p.r === 6 ? '#f487ff' : '#eee') +
            '" stroke-width=".52"/>',
        )
        .join('')
      content =
        '<svg viewBox="0 0 100 100" width="520" height="520"><circle cx="50" cy="50" r="49" fill="#054536" stroke="#ddd"/><circle cx="50" cy="50" r="27" fill="#04513c" stroke="#ffffff60" stroke-width=".4"/><path d="M50 35V65" stroke="#bfac8f" stroke-width="6"/>' +
        lines +
        '</svg><div style="font-size:30px">' +
        s.shots.length +
        ' marked shots   /   <span style="color:#43eeda">FOURS</span>   /   <span style="color:#f487ff">SIXES</span></div>'
      sub = s.bat.name
      break
    }
    case 'Match intro':
    case 'Team comparison':
      title = m.stage
      sub = m.title + '  /  ' + m.overs + ' OVERS'
      content = `<div class="versus">${team(s.bat)}<b>VS</b>${team(s.bowl)}</div>${c === 'Team comparison' ? rows(ins.map((a) => [a.bat.name, a.score, a.ov + ' OV', 'CRR ' + a.crr])) : esc(m.venue)}`
      break
    case 'Playing XI':
    case 'Opposition XI': {
      let t = c === 'Playing XI' ? s.bat : s.bowl
      sub = t.name
      if (o.external) title = t.squad ? 'Tournament squad' : 'Match lineup'
      content = `<div class="xi">${t.players.map((p) => `<div>${portrait(p)}${esc(p.name)} <small>${esc(p.role)}</small></div>`).join('')}</div>`
      break
    }
    case 'Batting card':
      sub = s.bat.name + '   ' + s.score + '   •   ' + s.ov + ' OV'
      content = rows([
        ['Batter', 'Status', 'R', 'B', '4', '6', 'SR'],
        ...list.map((p) => [
          p.name,
          p.out || (p.retired ? 'Retired' : 'Not out'),
          p.r,
          p.b,
          p.f,
          p.s,
          rate(p.r, p.b, 100),
        ]),
      ])
      break
    case 'Bowling card':
      sub = s.bowl.name
      content = rows([
        ['Bowler', 'O', 'R', 'W', 'Econ'],
        ...s.bowlers
          .filter((p) => p.b || p.r || p.w || p === s.q)
          .map((p) => [p.name, overs(p.b, n), p.r, p.w, rate(p.r, p.b, n)]),
      ])
      break
    case 'Fall of wickets':
      content = rows(s.fall.map((f) => [f.r + ' / ' + f.w, f.name, f.out, f.at + ' OV'])) || ''
      if (!s.fall.length) content = 'No wickets'
      break
    case 'Innings summary':
      content = rows([
        [s.bat.name, s.score, s.ov + ' OV', 'CRR ' + s.crr],
        ...list
          .sort((a, b) => b.r - a.r)
          .slice(0, 4)
          .map((p) => [p.name, p.r, p.b + ' balls', p.out || 'Not out']),
        ['Extras', s.extras, '', ''],
      ])
      break
    case 'Match summary':
      content = rows(ins.map((a) => [a.bat.name, a.score, a.ov + ' OV', 'CRR ' + a.crr])) + esc(outcome(s))
      break
    case 'Points table':
      if (o.tableTitle) title = 'Group ' + o.tableTitle + ' standings'
    case 'Team form':
    case 'Match results':
    case 'Fielding':
    case 'Upcoming matches':
    case 'Top batters':
    case 'Top bowlers':
      content = rows(o.league[c].slice(0, 12))
      break
    case 'Manhattan':
    case 'Run rate':
    case 'Worm': {
      let sets = (c === 'Manhattan' ? [s] : ins).map((a) => {
        let r = 0,
          l = 0
        return a.totals.map((t) => {
          r += t.r
          l += t.l
          return c === 'Manhattan' ? t.r : c === 'Worm' ? r : +rate(r, l, n)
        })
      })
      let max = Math.max(1, ...sets.flat()),
        w = 1160 / Math.max(m.overs, ...sets.map((x) => x.length)),
        y = (r) => 370 - (320 * r) / max
      content = `<svg viewBox="0 0 1260 440"><path d="M60 50V370H1230" stroke="#fff9" stroke-width="3" fill="none"/><g fill="white" font-size="25"><text x="0" y="50">${max}</text>${sets.map((set, j) => (c === 'Manhattan' ? set.map((r, k) => `<rect fill="${s.totals[k].w ? '#ff4777' : 'var(--ac)'}" x="${65 + k * w}" y="${y(r)}" width="${w * 0.8}" height="${370 - y(r)}"/>`).join('') : `<polyline points="60,370 ${set.map((r, k) => 60 + w * (k + 1) + ',' + y(r)).join(' ')}" stroke="${color(ins[j].bat.color)}" fill="none" stroke-width="9"/>`)).join('')}${Array.from({ length: m.overs }, (_, k) => (k % Math.ceil(m.overs / 20) ? '' : `<text x="${60 + (k + 0.4) * w}" y="413">${k + 1}</text>`)).join('')}</g></svg>${(c === 'Manhattan' ? [s] : ins).map((a) => `<b style="color:${color(a.bat.color)}">${esc(a.bat.code)} ${a.score}</b>`).join(' &nbsp; ')}`
      break
    }
    default: {
      let f = s.fall.at(-1)
      const copy = {
        Umpires: m.officials || o.text,
        Commentators: m.crew || o.text,
        'Boundary count':
          s.batters.reduce((a, p) => a + p.f, 0) +
          ' fours • ' +
          s.batters.reduce((a, p) => a + p.s, 0) +
          ' sixes',
        'Last five overs': s.totals
          .slice(-5)
          .map((t) => t.r + (t.w ? '/' + t.w : ''))
          .join('   •   '),
        Partnership: s.part + ' runs • ' + s.pb + ' balls',
        Dismissal: f ? f.name + ' • ' + f.out : 'No wickets',
        Toss: (m.toss === o.bat ? s.bat : s.bowl).name + ' chose to ' + m.choice.toLowerCase(),
        Target: s.target ? 'Target ' + s.target : 'First innings',
        Powerplay: 'First ' + m.pp + ' overs',
        'Run rate now': s.crr,
        'Required rate': s.target ? s.rrr : 'First innings',
        'Projected score': Math.round(+s.crr * m.overs) + ' runs',
        'Last six': s.trail.slice(-6).join('  •  '),
        'Match result': o.result || outcome(s) || 'In progress',
        Champions: o.text,
        Venue: m.venue,
        'Lower third': o.text,
        'Last over': s.score + '   /   ' + s.left + ' balls left',
        'Innings break': s.bat.name + '   ' + s.score,
        Countdown: '',
        'Super over': m.stage,
      }
      content = esc(copy[c] ?? m.venue)
      if (c === 'Countdown') content = '<b data-count></b>'
    }
  }
  let slim =
    group(c) === 'Match data' ||
    [
      'Lower third',
      'Partnership',
      'Dismissal',
      'Toss',
      'Venue',
      'Match result',
      'Umpires',
      'Commentators',
    ].includes(c)
  return `<div class="board ${slim ? 'slim' : ''}"><div class="texture"></div><label>${esc(sub)}</label><strong>${esc(title)}</strong><section>${content}</section></div>`
}
const tones = { Four: 295, Six: 0, Wicket: 62, 'Free hit': 140, Wide: 260, 'No ball': 90 }
function streamers(amount = 48) {
  return `<div class="streamers">${Array.from({ length: amount }, (_, i) => `<i style="--x:${(i * 37) % 103}%;--t:${((i * 61) % 20) / 10 + 2.4}s;--d:-${i * 0.17}s"></i>`).join('')}</div>`
}
function arena(x) {
  const label = `<label>${esc(x.subtitle)}</label>`
  if (x.kind === 'insight') {
    const figures = x.rows
      .map(([k, v], i) => `<div style="--index:${i}"><span>${esc(k)}</span><b>${esc(v)}</b></div>`)
      .join('')
    return `<div class="board insight"><div class="texture"></div>
      <div class="factTitle">${label}<strong>${esc(x.title)}</strong></div>
      ${x.over.length ? `<div class="dots">${balls(x.over, 6)}</div>` : `<div class="figures">${figures}</div>`}</div>`
  }
  if (x.kind === 'comparison') {
    const sides = x.teams.map((t) => `<div>${crest(t)}<span>${esc(t.name)}</span></div>`)
    const metrics = x.rows
      .map(([key, a, b], i) => {
        const scale = Math.max(a, b, 1)
        return `<div class="metric" style="--index:${i}"><b>${esc(a)}</b><i style="--pct:${(100 * a) / scale}%"></i><span>${esc(key)}</span><i style="--pct:${(100 * b) / scale}%"></i><b>${esc(b)}</b></div>`
      })
      .join('')
    return `<div class="board comparison"><div class="texture"></div>${label}<strong>${esc(x.title)}</strong><section><div class="sides">${sides.join('<b>VS</b>')}</div>${metrics}</section></div>`
  }
  if (x.kind === 'matchup') {
    return `<div class="board recap"><div class="texture"></div>${label}<strong>${esc(x.title)}</strong><section>
    <div class="versus">${x.teams.map((t) => `<div>${crest(t)}<strong>${esc(t.name)}</strong>${x.result ? `<b>${esc(t.score || '—')}</b>${t.ov ? `<small>${esc(t.ov)} ov</small>` : ''}` : ''}</div>`).join('<b>VS</b>')}</div>
    <div class="decision">${esc(x.result || 'Thanveer Ali Memorial Cup')}</div>
    ${x.award ? `<small>Player of the match  ·  ${esc(x.award)}</small>` : ''}</section></div>`
  }
  if (x.kind === 'roster') {
    return `<div class="board"><div class="texture"></div>${label}<strong>${esc(x.title)}</strong><section class="xi">${x.people.map((p) => `<div>${portrait(p)}${esc(p.name)}</div>`).join('')}</section></div>`
  }

  if (x.kind === 'pair') {
    return `<div class="board pair"><div class="texture"></div>${label}<strong>Current batters</strong><section>${x.people
      .map(
        (p, i) =>
          `<article>${portrait(p)}<div><label>${i ? 'Non-striker' : 'Striker'}</label><strong>${esc(p.name)}</strong><div class="figures">${[
            ['Runs', p.r],
            ['Balls', p.b],
            ['4s', p.f],
            ['6s', p.s],
            ['SR', rate(p.r, p.b, 100)],
          ]
            .map(([k, v]) => `<div>${k}<b>${esc(v)}</b></div>`)
            .join('')}</div></div></article>`,
      )
      .join('')}</section></div>`
  }
  if (x.kind === 'profile') {
    return `<div class="pcard"><div class="texture"></div>${portrait(x.person)}<section><label>${esc(x.club || x.team.code)} &nbsp; / &nbsp; ${esc(x.subtitle || 'Tournament')}</label><strong>${esc(x.person.name)}</strong><div class="figures">${x.rows.map(([k, v]) => `<div>${esc(k)}<b>${esc(v)}</b></div>`).join('')}</div></section>${crest(x.team)}</div>`
  }
  if (x.kind === 'tree') {
    const stages = x.stages
      .map(
        (stage, j) =>
          `<div class="branch"><h4>${esc(stage.name)}</h4><div>${stage.games.map((match, k) => `<article style="--index:${j * 3 + k}"><small>${esc(match.stage)}</small>${match.teams.map((t, idx) => `<div class="${idx === match.win ? 'advanced' : ''}">${crest(t)}${esc(t.code)}${idx === match.win ? '<b>✓</b>' : ''}</div>`).join('')}</article>`).join('')}</div></div>`,
      )
      .join('')
    return `<div class="board treedraw ${x.connected === false ? 'separate' : ''}"><div class="texture"></div>${label}<strong>${esc(x.title)}</strong><section>${stages}</section></div>`
  }
  if (x.kind === 'trophy') {
    return `<div class="coronation">${streamers()}<div class="stageGlow"></div><section>${x.team ? crest(x.team) : img(x.logo, 'crest')}<label>${esc(x.title)}</label><strong>${esc(x.hero)}</strong>${x.rows.map(([text]) => `<p>${esc(text)}</p>`).join('')}</section></div>`
  }
  const duel = x.teams
    ? `<div class="versus">${x.teams.map((t) => `<div>${crest(t)}<strong>${esc(t.code)}</strong></div>`).join('<b>VS</b>')}</div>`
    : ''
  const table = `<table>${[...(x.head ? [x.head] : []), ...x.rows].map((a) => '<tr>' + a.map((v) => '<td>' + esc(v) + '</td>').join('') + '</tr>').join('')}</table>`
  return `<div class="board cupboard ${esc(x.kind)}"><div class="texture"></div>${label}<strong>${esc(x.title)}</strong><section>${duel}${table}</section></div>`
}
function dynamo(c, v) {
  const wicket = ['Wicket', 'Hat-trick'].includes(c)
  const count = v.motion === 'Lite' ? 0 : v.motion === 'Balanced' ? 12 : 36
  const shards = Array.from(
    { length: count },
    (_, i) =>
      `<span style="--a:${(i * 360) / count}deg;--depth:${((i * 59) % 11) / 12 + 0.55};--d:-${((i * 13) % 9) / 10}s"></span>`,
  ).join('')
  const timber = wicket ? '<div class="timber"><b></b><b></b><b></b><em></em><em></em></div>' : ''
  const ball = ['Four', 'Six', 'Wicket', 'Free hit', 'Hat-trick', 'No ball', 'Wide'].includes(c)
  return `<div class="shock"><div></div><div></div><div></div></div><div class="radiant">${shards}</div>${timber}${ball ? '<div class="comet"><div></div></div>' : streamers()}`
}
function burst(c, o) {
  let ad = o.sponsors.find((x) => x.event === c)
  return `<div class="burst" data-event="${esc(c)}" style="--tone:${tones[c] || 0}deg;--dur:${+o.style.duration}s"><div class="texture"></div><div class="flash"></div>${dynamo(c, o.style)}${Array.from({ length: o.style.motion === 'Lite' ? 4 : o.style.motion === 'Balanced' ? 12 : 28 }, (_, j) => `<i style="left:${(j * 73) % 110}%;top:${(j * 61) % 102}%;animation-delay:-${j * 0.17}s"></i>`).join('')}<strong style="font-size:${Math.min(466, 2210 / c.length)}px">${esc(c)}</strong><div class="tag">${ad ? img(ad.logo) + esc(ad.name) : esc(o.s.bat.name) + ' &nbsp; // &nbsp; ' + esc(o.m.title)}</div></div>`
}
function fit(root) {
  let parent = root.parentElement,
    scale = Math.min(parent.clientWidth / 1920, parent.clientHeight / 1080)
  root.style.transform = `translate(-50%,-50%) scale(${scale})`
}
function paint(root, o, route = 'live', now = Date.now()) {
  if (!root || !o) return
  if (o.idle || (o.standalone && (!o.special || (o.until && now >= o.until)))) {
    root.replaceChildren()
    return
  }
  if (!root.hasChildNodes()) {
    root.innerHTML =
      '<div class="watermark"></div><div class="ad"></div><div class="score"></div><div class="graphic"></div><div class="fx"></div>'
    fit(root)
  }
  let v = o.style,
    c = o.card,
    ev = o.queue.find((e) => now >= e.at && now < e.end),
    all = route === 'live'
  if (root.dataset.motion !== (v.motion || 'Ultra')) root.dataset.motion = v.motion || 'Ultra'
  if (root.dataset.theme !== v.theme) root.dataset.theme = v.theme
  const styleCode = `--ac:${color(v.accent)};--sc:${color(v.secondary)};--hue:${v.theme === 'Titan Gold' ? 128 : v.theme === 'Hyper Arena' ? 298 : 0}deg;--metal:url(${safe(v.texture) || '/metal.png'});--speed:${1 / v.speed};`
  if (root._styleCode !== styleCode) {
    root.style.cssText = styleCode
    root._styleCode = styleCode
  }
  fit(root)
  let adlist = o.sponsors.filter((a) => a.event === 'Rotation'),
    ad = adlist[Math.floor(now / 1000 / (v.interval || 15)) % adlist.length]
  const put = (sel, html, key = html) => {
    let el = root.querySelector(':scope > ' + sel)
    if (el._k === key) return
    // Keep outgoing layers separate so fresh score updates and selectors stay deterministic.
    if (
      !html &&
      el.firstElementChild &&
      ['.score', '.graphic', '.ad', '.watermark'].includes(sel) &&
      (o.bar || o.sponsor || o.bug || o.card) &&
      v.motion !== 'Lite'
    ) {
      const ghost = document.createElement('div')
      ghost.className = 'outgoing'
      const layer = el.cloneNode(false)
      // Keep the exit wipe inside the score's shadow, just like the entrance wipe.
      const [outer, inner] = sel === '.score' ? [layer, ghost] : [ghost, layer]
      if (sel === '.score') layer.classList.add('exiting')
      inner.append(...el.childNodes)
      outer.append(inner)
      root.append(outer)
      ghost.onanimationend = (e) => {
        if (e.target === ghost) outer.remove()
      }
      setTimeout(() => outer.remove(), 850)
    }
    // A held lower third can receive a new delivery without re-running its entry.
    if (sel === '.graphic') {
      const faces =
        o.special?.kind === 'pair'
          ? o.special.people
          : ['Striker', 'Non-striker', 'Bowler', 'Player card'].includes(c) && o.external
            ? [
                c === 'Striker'
                  ? o.s.p
                  : c === 'Non-striker'
                    ? o.s.u
                    : c === 'Bowler'
                      ? o.s.q
                      : o.profile?.player,
              ]
            : []
      const held =
        (o.special?.kind === 'insight' || (faces.length && faces.every(Boolean))) && o.s && html
          ? [o.id, o.inning, c, o.profile?.key, ...faces.map((p) => p?.id + '-' + p?.photo)].join(':')
          : ''
      if (held && el._held === held && el.firstElementChild) {
        const next = document.createElement('template')
        next.innerHTML = html
        patchScore(el.firstElementChild, next.content.firstElementChild)
        el._k = key
        return
      }
      el._held = held
    }
    el._k = key
    el.innerHTML = html
    if (sel === '.graphic' && html) {
      // Fit real names in the same title-safe region, including multi-line names.
      for (const n of el.querySelectorAll('.coronation strong,.pcard strong,.board>strong,.versus strong')) {
        const cap = n.closest('.coronation') ? 290 : n.closest('.pcard') ? 152 : 172
        let size = parseFloat(getComputedStyle(n).fontSize)
        while ((n.scrollHeight > cap || n.scrollWidth > n.clientWidth + 2) && size > 36) {
          size -= 4
          n.style.fontSize = size + 'px'
        }
      }
      el.querySelectorAll('tr,.xi>div,.figures>div,svg rect,svg line').forEach((n, j) =>
        n.style.setProperty('--index', Math.min(j, 14)),
      )
      el.querySelectorAll('polyline,line').forEach((n) => n.setAttribute('pathLength', 1))
    }
  }
  if (!o.bar && !o.sponsor && !o.bug && !o.card && !ev)
    root.querySelectorAll('.outgoing').forEach((x) => x.remove())
  let cardRoute = c === 'Lower third' ? 'lowerthird' : group(c) === 'Players' ? 'players' : 'fullscreen'
  let present = c && (!o.until || now < o.until),
    event = ev && (all || route === 'events')
  put('.watermark', (all || route === 'logo') && o.bug ? img(v.logo) || logo : '')
  put('.ad', (all || route === 'sponsors') && o.sponsor && ad ? img(ad.logo) + esc(ad.name) : '')
  let showBar = (all || route === 'scorebar') && o.bar
  if (showBar) {
    let el = root.querySelector('.score'),
      html = scorebar(o)
    const placement = v.scoreX || v.scoreY ? `translate(${+v.scoreX || 0}px,${+v.scoreY || 0}px)` : ''
    if (el._placement !== placement) {
      el.style.transform = placement
      el._placement = placement
    }
    if (el._scale !== v.size) {
      el.style.setProperty('--bar-scale', v.size / 100)
      el._scale = v.size
    }
    const changed = el._k !== html
    if (changed && el.firstChild && el._mode === o.mode) {
      const temp = document.createElement('div')
      temp.innerHTML = html
      let old = el.firstChild,
        next = temp.firstChild
      if (old.className !== next.className) old.className = next.className
      if (old.style.cssText !== next.style.cssText) old.style.cssText = next.style.cssText
      patchScore(old, next)
      el._k = html
    } else put('.score', html)
    if (changed) {
      fitScoreText(el)
      if (document.fonts.status === 'loading') document.fonts.ready.then(() => fitScoreText(el))
    }
    el._mode = o.mode
  } else put('.score', '')
  root.querySelector('.score').style.opacity = all && (present || event) ? 0 : 1
  root.querySelector('.graphic').style.opacity = event ? 0 : 1
  if (present && (all || route === cardRoute)) {
    put(
      '.graphic',
      o.special
        ? arena(o.special)
        : [
              'Striker',
              'Bowler',
              'Tournament player',
              'Non-striker',
              'Player of the match',
              'Player card',
            ].includes(c)
          ? playerCard(o)
          : board(o),
    )
    let counter = root.querySelector(':scope > .graphic [data-count]')
    if (counter) {
      let n = Math.max(0, Math.ceil((o.time - now) / 1000))
      counter.textContent = Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
    }
  } else put('.graphic', '')
  if (event) {
    let fx = root.querySelector('.fx')
    if (fx._k !== ev.at) {
      put('.fx', burst(ev.name, o), ev.at)
      let node = fx.firstChild
      for (const anim of node.getAnimations({ subtree: true })) anim.currentTime = Math.max(0, now - ev.at)
      if (v.sound && location.pathname !== '/')
        try {
          let a = new AudioContext(),
            g = a.createGain(),
            z = a.createOscillator()
          z.frequency.value = 330
          z.frequency.exponentialRampToValueAtTime(55, a.currentTime + 0.38)
          g.gain.value = 0.13
          g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.42)
          z.connect(g).connect(a.destination)
          z.start()
          z.stop(a.currentTime + 0.44)
          z.onended = () => a.close()
        } catch {}
    }
  } else put('.fx', '')
}
