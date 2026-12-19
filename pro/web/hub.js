let hubPreview,
  featuredKey = '',
  hubId = null,
  hubTab = 'Overview',
  rosterCup = null,
  cupArchive = false,
  cueIndex = 0,
  dragTeam = null
const getCup = () => D.cups.find((c) => c.id === hubId)
const teamName = (id) => D.teams[id].name
const teamLine = (id) => crest(D.teams[id]) + esc(teamName(id))
const decisionText = (m) =>
  m.decision ? (m.decision.winner == null ? '' : teamName(m.decision.winner) + ' · ') + m.decision.reason : ''
const cupTabs = ['Overview', 'Teams', 'Fixtures', 'Standings', 'Bracket', 'Leaders', 'Broadcast']
function hub() {
  const c = getCup(),
    list = D.cups.filter((x) => !!x.archived === cupArchive)
  if (!c) {
    const legacy = [...new Set(D.matches.filter((m) => !m.cupId && !m.archived).map((m) => m.title))]
    return (
      titles(
        'Tournaments',
        'Manage the draw, fixtures and broadcast through the final.',
        row(
          btn(
            'cupPadne',
            D.cups.some((x) => x.id === 'padne-2332674') ? 'Open Padne Cup' : 'Add Padne Cup',
            'trophy',
            'primary',
          ),
          btn('cupNew', 'New tournament', 'plus'),
        ),
      ) +
      `<div class=tabs>${btn('cupList', 'Current · ' + D.cups.filter((x) => !x.archived).length, '', cupArchive ? '' : 'active')}${btn('cupList:archive', 'Archived · ' + D.cups.filter((x) => x.archived).length, '', cupArchive ? 'active' : '')}</div>` +
      (list.length
        ? `<div class="grid2">${list
            .slice()
            .reverse()
            .map((x) => cupHero(x, Competition.report(D, x.title), true))
            .join('')}</div>`
        : `<section class="cuphero splash"><small>CRICCAST PRO &nbsp; / &nbsp; TOURNAMENTS</small><h1>${cupArchive ? 'No archived tournaments' : 'From the draw to the final'}</h1><p>${cupArchive ? 'Archive a tournament to keep its records here.' : 'Create a league, a knockout or a group stage with playoffs.'}</p>${cupArchive ? '' : btn('cupNew', 'Create tournament', 'trophy', 'primary')}</section>`) +
      (!cupArchive && legacy.length
        ? panel(
            'Standalone matches & earlier groups',
            row(
              ...legacy.map((name, i) =>
                btn('cupOld:' + D.matches.findIndex((m) => m.title === name), esc(name), 'calendar-days'),
              ),
            ),
          )
        : '')
    )
  }
  const r = Competition.report(D, c.title)
  const tabs = cupTabs
  const views = [cupOverview, cupTeams, cupFixtures, cupStandings, cupBracket, cupLeaders, cupBroadcast]
  return (
    `<div class="row cuphead">${btn('cupList' + (c.archived ? ':archive' : ''), 'Tournaments', 'arrow-left')}${img(c.logo, 'crest')}<h2>${esc(c.title)}</h2><div class=push></div>${D.special ? btn('clear', 'Clear graphic', 'eye-off', 'danger') : ''}${btn('cupSetup', 'Settings', 'settings')}${btn('cupArchive', c.archived ? 'Restore' : 'Archive', 'archive')}</div>
 <div class=tabs>${tabs.map((t) => btn('cupTab:' + t, t, '', hubTab === t ? 'active' : '')).join('')}</div>` +
    views[tabs.indexOf(hubTab)](c, r)
  )
}
function cupHero(c, r, compact = false) {
  const count = c.draw.flat().length,
    done = r.played.length,
    total = r.entries.length,
    won = c.finished
  return `<section class=cuphero><small>${esc(Cups.types[c.type])} &nbsp; / &nbsp; ${c.overs} OVERS</small>
 <h1>${esc(won ? teamName(c.champion) : c.title)}</h1><p>${won ? 'Champions &nbsp; · &nbsp; ' + esc(c.title) : esc(c.venue)}</p>
 <div class=cupmeter><i style="width:${(100 * done) / (total || 1)}%"></i></div><p>${count} / ${c.capacity} teams &nbsp; · &nbsp; ${done} / ${total} matches complete</p>${compact ? btn('cupOpen:' + c.id, 'Open tournament', 'arrow-right', 'primary') : row(won ? btn('cupTab:Broadcast', 'Show champions', 'trophy', 'primary') : !total ? btn('cupTab:Teams', 'Manage draw', 'users', 'primary') : done < total ? btn('cupTab:Fixtures', 'View fixtures', 'calendar-days', 'primary') : btn('cupAdvance', 'Review next step', 'trophy', 'primary'), btn('cupTab:Broadcast', 'Broadcast', 'radio'))}</section>`
}
function cupOverview(c, r) {
  const next = r.entries
    .filter((m) => !r.played.some((x) => x.m === m))
    .sort(byDate)
    .slice(0, 3)
  return (
    cupHero(c, r) +
    `<div class=grid2>${panel('Up next', next.map((m) => fixtureLine(c, r, m, true)).join('') || '<p>No outstanding fixtures.</p>', btn('cupTab:Fixtures', 'View all'))}${panel(
      'Tournament leaders',
      Object.entries(c.awards || Cups.awards(r))
        .map(([label, v]) => `<div class=leaderline><span>${esc(label)}</span><b>${esc(v || '—')}</b></div>`)
        .join(''),
      btn('cupTab:Leaders', 'Statistics'),
    )}</div>` +
    panel(
      'Tournament rules',
      row(
        `<p>${c.bpo} balls per over &nbsp; · &nbsp; ${c.points} points per win &nbsp; · &nbsp; ${c.tie} per tie or no result ${c.type === 'groups' ? '&nbsp; · &nbsp; Top ' + c.qualify + ' from each group advance' : ''} </p><div class=push></div>`,
        file('cupLogo:' + c.id, 'Tournament logo'),
        c.logo ? btn('cupNoLogo', 'Remove logo') : '',
        btn('cupSponsors', 'Sponsors', 'megaphone'),
      ),
    )
  )
}
function cupTeams(c, r) {
  const open = !c.archived && !c.rounds.length && !c.finished,
    free = open && !r.entries.length
  const options = eligible().filter(
    ([j]) => !c.draw.flat().some((i) => D.teams[i].code === D.teams[j].code || teamName(i) === teamName(j)),
  )
  return (
    (open
      ? panel(
          'Register squads',
          options.length && c.draw.flat().length < c.capacity
            ? form(
                'cupAdd',
                row(
                  field('club', 'Copy team and players', null, options),
                  field(
                    'pool',
                    'Place in',
                    c.draw.findIndex((g) => g.length === Math.min(...c.draw.map((a) => a.length))),
                    c.draw.map((g, j) => [j, c.draw.length > 1 ? 'Group ' + Cups.label(j) : 'Team list']),
                  ),
                ),
                'Add to tournament',
              )
            : c.draw.flat().length >= c.capacity
              ? '<p>All slots filled. Check your draw before scheduling.</p>'
              : '<p>Add another team to your library, then return here to register it.</p>',
          row(
            c.draw.flat().length < c.capacity ? btn('cupNewTeam', 'New team', 'plus') : '',
            go('Teams', 'Team library', 'users'),
          ),
        )
      : '') +
    `<div class="row cupspace"><p>${Cups.active(c).length} active teams · ${free ? 'Drag teams to arrange the draw.' : 'Existing fixtures keep their original pairings.'}</p><div class=push></div>${free ? btn('cupMix', 'Random draw', 'shuffle') : ''}${cupGeneration(c)}</div>
 <div class=grid2>${c.draw.map((g, j) => `<div class=pool data-pool="${j}">${panel(c.draw.length > 1 ? 'Group ' + Cups.label(j) : 'Tournament teams', g.map((i) => `<div class=club draggable="${free}" data-squad="${i}">${free ? ico('grip-vertical') : ''}${teamLine(i)}<div class=push></div>${c.withdrawn.includes(i) ? '<small>WITHDRAWN</small>' : ''}${!c.finished ? btn('cupEdit:' + i, 'Squad', 'users') : ''}${open ? btn('cupWithdraw:' + i, c.withdrawn.includes(i) ? 'Reinstate' : 'Withdraw', '', 'subtle') : ''}${free ? btn('cupRemove:' + i, '', 'x', 'plain', 'Remove registration') : ''}</div>`).join('') || '<p>Place squads here</p>', String(g.length))}</div>`).join('')}</div>`
  )
}
function cupGeneration(c) {
  if (c.finished || c.archived) return ''
  if (c.rounds.length || ['knockout', 'semi'].includes(c.type))
    return btn('cupAdvance', 'Review next round', 'trophy', 'primary')
  return (
    (c.type === 'manual' || c.customSchedule
      ? ''
      : btn('cupGenerate', 'Generate fixtures', 'calendar-days', 'primary')) +
    btn('cupManual', 'Add fixture', 'plus', c.customSchedule || c.type === 'manual' ? 'primary' : '')
  )
}
const byDate = (a, b) => (a.when || 'z').localeCompare(b.when || 'z')
function fixtureLine(c, r, m, small = false) {
  const j = D.matches.indexOf(m),
    done = r.played.find((v) => v.m === m)
  const result =
    decisionText(m) ||
    (done
      ? done.win == null
        ? 'Tied'
        : teamName(done.win) + ' won'
      : m.pending
        ? 'Scheduled'
        : 'In progress')
  const editable = !small && Cups.canEdit(D, c, m)
  const tools = !c.archived && !c.finished && (!c.rounds.length || m.ko === c.rounds.length)
  return `<div class="fixtureLine"><div><small>${esc(m.stage)} · ${m.pool && !m.stage.startsWith('Group ' + m.pool + ' ·') ? 'Group ' + esc(m.pool) + ' · ' : ''}${m.overs} ov${m.venue ? ' · ' + esc(m.venue) : ''} ${esc(m.when?.replace('T', ' '))}</small>
 <div class=pair>${teamLine(m.teams[0])}<em>VS</em>${teamLine(m.teams[1])}</div>
 <p>${esc(result)} ${m.archived ? ' · Archived' : ''}${m.pending ? '' : ' · ' + m.innings.map((i) => calc(m, i, D.teams).score).join(' / ')}</p></div>
 <div class=push></div>${row(!small && tools ? btn('cupResult:' + j, m.decision ? 'Edit result' : 'Official result') : '', editable ? btn('cupEditGame:' + j, 'Edit', 'pencil', '', 'Edit fixture') : '', editable && !m.ko ? btn('cupRemoveGame:' + j, '', 'trash-2', 'danger', 'Delete fixture') : '', m.archived ? (c.archived ? '' : btn('restoreMatch:' + j, 'Restore')) : m.decision ? '' : btn('load:' + j, m.pending ? 'Start match' : 'Open match', 'arrow-right', done ? '' : 'primary'))}</div>`
}
function cupFixtures(c, r) {
  const list = r.entries
    .slice()
    .sort(byDate)
    .sort((a, b) => Number(r.played.some((x) => x.m === a)) - Number(r.played.some((x) => x.m === b)))
  const custom = c.type === 'manual' || c.customSchedule
  const settings = Cups.canSchedule(c)
    ? row(
        `<p>${custom ? 'Custom schedule · Only saved fixtures count.' : 'Round robin · All pairings required.'}</p>`,
        '<div class=push></div>',
        c.type === 'manual' ? '' : btn('cupMode', custom ? 'Use round robin' : 'Use custom schedule'),
        list.some((m) => Cups.canEdit(D, c, m)) ? btn('cupClear', 'Clear unplayed', '', 'danger') : '',
      )
    : ''
  return panel(
    'Fixtures · ' + list.length,
    (c.id === 'padne-2332674'
      ? '<p>Padne, Kannur · Tennis ball · 6 overs · Manual scoring. Verify playing squads and local rules before starting. Universal Padne has only two published names. Match 1 already began on CricHeroes. No live scores are imported.</p>'
      : '') +
      settings +
      (list.map((m) => fixtureLine(c, r, m)).join('') || '<p>Register teams, then create your fixtures.</p>'),
    row(cupGeneration(c), Cups.canSchedule(c) ? btn('cupAdvance', 'Review progression', 'trophy') : ''),
  )
}
function cupStandings(c, r) {
  return `<p>Ranked by points, then net run rate. T/NR includes tied and abandoned matches. Knockouts do not affect league points.</p><div class=grid2>${r.standings.map((g) => panel(g.pool ? 'Group ' + esc(g.pool) : 'League', table(g.rows))).join('') || panel('No league table', '<p>Group or league fixtures create standings.</p>')}${panel('Team performance', table(r.tables['Team form']))}</div>`
}
function cupBracket(c, r) {
  const blocks = c.rounds.map(
    (stage, j) =>
      `<section><h3>${esc(stage.name)}</h3>${r.entries
        .filter((m) => m.ko === j + 1)
        .sort((a, b) => a.slot - b.slot)
        .map((m) => {
          const winner = r.played.find((v) => v.m === m)?.win
          return `<div class="tie card"><small>${esc(m.stage)}</small>${m.teams.map((i) => `<div class="${i === winner ? 'won' : ''}">${teamLine(i)}${i === winner ? ico('check') : ''}</div>`).join('')}</div>`
        })
        .join('')}${stage.byes.map((i) => `<p>Bye · ${esc(teamName(i))}</p>`).join('')}</section>`,
  )
  return panel(
    'Road to the trophy',
    `<div class=brackets>${blocks.join('') || '<p>Review the draw or league standings to confirm the next step.</p>'}${c.finished ? `<section><h3>Champions</h3><div class="won pair">${teamLine(c.champion)}</div></section>` : ''}</div>`,
    c.finished
      ? btn('cupReopen', 'Reopen tournament')
      : row(
          blocks.length ? btn('cupUndo', 'Roll back pending round') : '',
          btn('cupAdvance', 'Review next step', 'trophy', 'primary'),
        ),
  )
}
function cupLeaders(c, r) {
  return (
    panel(
      'Awards',
      table(Object.entries(c.awards || Cups.awards(r))),
      row(btn('cupCsv', 'Export CSV', 'download'), btn('cupAwards', 'Review awards', 'trophy')),
    ) +
    `<div class=grid2>${['Top batters', 'Top bowlers', 'Fielding', 'Match results'].map((k) => panel(k, table(r.tables[k]))).join('')}</div>`
  )
}
function cueList(c, r) {
  const items = []
  function add(title, rows, kind = 'data', extra = {}) {
    const sliceSize = kind === 'bracket' ? 6 : 8
    if (!rows.length) return
    for (let j = 0; j < rows.length; j += sliceSize)
      items.push({
        id: c.id,
        title:
          title +
          (rows.length > sliceSize
            ? ' · ' + (1 + j / sliceSize) + '/' + Math.ceil(rows.length / sliceSize)
            : ''),
        subtitle: c.title,
        kind,
        rows: rows.slice(j, j + sliceSize),
        ...extra,
      })
  }
  const team = (id) => {
    const { name, code, logo, color } = D.teams[id]
    return { name, code, logo, color }
  }
  add(
    'Tournament opener',
    [[Cups.types[c.type]], [c.venue], [Cups.active(c).length + ' teams  •  ' + c.overs + ' overs']],
    'trophy',
    { hero: c.title, logo: c.logo },
  )
  add('Tournament overview', [
    ['Format', Cups.types[c.type]],
    ['Ground', c.venue],
    ['Teams', Cups.active(c).length],
    ['Matches complete', r.played.length + ' / ' + r.entries.length],
    [
      'Stage',
      c.finished
        ? 'Complete'
        : c.rounds.at(-1)?.name ||
          (c.type === 'groups' ? 'Group stage' : r.entries.length ? 'League' : 'Draw'),
    ],
    ...(c.finished ? [['Champions', teamName(c.champion)]] : []),
  ])
  c.draw.forEach((g, j) =>
    add(
      c.draw.length > 1 ? 'Group ' + Cups.label(j) + ' draw' : 'Teams',
      g.map((i) => [D.teams[i].code, teamName(i), c.withdrawn.includes(i) ? 'Withdrawn' : '']),
    ),
  )
  r.standings.forEach((g) =>
    add(g.pool ? 'Group ' + g.pool + ' standings' : 'League table', g.rows.slice(1), 'data', {
      head: g.rows[0],
    }),
  )
  if (c.rounds.length) {
    const first = r.entries.filter((m) => m.ko === 1)
    add(
      'Qualified teams',
      [...first.flatMap((m) => m.teams), ...c.rounds[0].byes].map((i) => [D.teams[i].code, teamName(i)]),
    )
    const games = r.entries.filter((m) => m.ko).sort((a, b) => a.ko - b.ko || a.slot - b.slot)
    const stages = c.rounds.map((round, j) => ({
      name: round.name,
      games: games
        .filter((m) => m.ko === j + 1)
        .map((m) => ({
          stage: m.stage,
          teams: m.teams.map(team),
          win: m.teams.indexOf(r.played.find((x) => x.m === m)?.win),
        })),
    }))
    // Show up to the final eight teams as a connected tree. Earlier rounds use paged results.
    const tree = stages.slice(-3).filter((v) => v.games.length <= 4)
    // Follow the winning teams across rounds before drawing connectors.
    let connected = c.type !== 'playoffs'
    for (let j = tree.length - 2; j >= 0; j--) {
      const prev = tree[j],
        next = tree[j + 1]
      const ordered = next.games.flatMap((g) =>
        g.teams.map((t) => prev.games.find((m) => m.teams[m.win]?.code === t.code)),
      )
      if (
        ordered.length !== prev.games.length ||
        ordered.some((m) => !m) ||
        new Set(ordered).size !== ordered.length
      )
        connected = false
      else prev.games = ordered
    }
    const earlier = games.filter((m) => m.ko <= stages.length - tree.length)
    if (earlier.length)
      add(
        'Early rounds',
        earlier.map((m) => {
          let win = r.played.find((x) => x.m === m)?.win
          return [m.stage, ...m.teams.map((i) => D.teams[i].code), win == null ? '—' : D.teams[win].code]
        }),
        'bracket',
        { head: ['Stage', 'Home', 'Away', 'Winner'] },
      )
    if (tree.length) add('Knockout bracket', [['Draw']], 'tree', { stages: tree, connected })
  }
  const final = r.entries.find((m) => m.round === 'Final')
  if (final) {
    add(
      'Road to the final',
      r.played
        .filter((x) => x.m !== final && x.m.teams.some((i) => final.teams.includes(i)))
        .map((x) => [
          x.m.stage,
          x.m.teams.map((i) => D.teams[i].code).join(' vs '),
          x.win == null ? 'NR / Tie' : D.teams[x.win].code + ' won',
        ]),
    )
    add(
      'Final showdown',
      r.tables['Team form'].slice(1).filter((x) => final.teams.some((i) => teamName(i) === x[0])),
      'duel',
      { teams: final.teams.map(team), head: r.tables['Team form'][0] },
    )
  }
  for (const k of [
    'Top batters',
    'Top bowlers',
    'Team form',
    'Fielding',
    'Upcoming matches',
    'Match results',
  ]) {
    const rows = k === 'Upcoming matches' ? r.onAirSchedule : r.tables[k]
    add(k === 'Top batters' ? 'Most runs' : k === 'Top bowlers' ? 'Most wickets' : k, rows.slice(1), 'data', {
      head: rows[0],
    })
  }
  const featured = r.players.get(featuredKey) || [...r.players.values()].find((p) => p.apps)
  if (featured) {
    const [idx, slot] = featured.key.split(':').map(Number)
    add(
      'Player spotlight',
      [
        ['Matches', featured.apps],
        ['Runs', featured.r],
        ['Best', featured.high],
        ['SR', rate(featured.r, featured.b, 100)],
        ['Wickets', featured.w],
      ],
      'profile',
      { person: D.teams[idx].players[slot], team: team(idx) },
    )
  }
  const awards = Object.entries(c.awards || Cups.awards(r)).filter(([k, v]) => v)
  if (c.awards || c.finished) add('Tournament awards', awards)
  if (c.finished)
    add('Champions', [[c.title], [c.venue]], 'trophy', { hero: teamName(c.champion), team: team(c.champion) })
  return items
}
function cupBroadcast(c, r) {
  const cues = cueList(c, r)
  if (!cues[cueIndex]) cueIndex = 0
  hubPreview = cues[cueIndex]
  const people = [...r.players.values()].filter((p) => p.apps).map((p) => [p.key, p.name + ' · ' + p.code])
  const pick = people.length
    ? panel(
        'Tournament player',
        form(
          'cupFeatured',
          field('featured', 'Select from played matches', featuredKey, people),
          'Preview spotlight',
        ),
      )
    : ''
  return `<div class="director"><section>${monitor()}${row(btn('cupLive', 'Take live', 'play', 'primary'), btn('clear', 'Clear graphic', 'eye-off'), go('Output', 'vMix URLs'))}<p>Preview · ${esc(cues[cueIndex].title)} &nbsp; / &nbsp; Takes use Live and Fullscreen.</p>${pick}</section>${panel('Tournament graphics', `<div class=library>${cues.map((x, j) => btn('cupCue:' + j, esc(x.title), 'eye', j === cueIndex ? 'active' : '')).join('')}</div>`)}</div>`
}

function cupForm(c) {
  const v = c || {
    title: '',
    venue: '',
    capacity: 8,
    overs: 10,
    pp: 2,
    limit: 2,
    bpo: 6,
    nb: 1,
    wide: 1,
    free: true,
    type: 'groups',
    qualify: 2,
    points: 2,
    tie: 1,
  }
  modal(
    c ? 'Tournament settings' : 'Create tournament',
    form(
      c ? 'cupSetup' : 'cupCreate',
      row(
        field('title', 'Tournament name', v.title, 'text', 'maxlength=55'),
        field('venue', 'Default venue (optional)', v.venue, 'text', 'maxlength=65'),
      ) +
        row(
          field(
            'type',
            'Competition format',
            v.type,
            c ? [[c.type, Cups.types[c.type]]] : Object.entries(Cups.types),
          ),
          num('capacity', 'Team capacity', v.capacity, 2, 64),
        ) +
        `<div id=cupRules class=row ${!['groups', 'manual'].includes(v.type) ? 'style="display:none"' : ''}>${c ? '' : num('groups', 'Groups', 2, 1, 16)}${num('qualify', 'Qualifiers per group or custom league', v.qualify, 1, 32)}</div>` +
        row(
          field('format', 'Match format', [5, 10, 20, 50].includes(v.overs) ? v.overs : 0, [
            [5, 'T5'],
            [10, 'T10'],
            [20, 'T20'],
            [50, 'ODI'],
            [0, 'Custom'],
          ]),
          num('overs', 'Overs', v.overs, 1),
          num('bpo', 'Balls per over', v.bpo, 1, 12),
        ) +
        row(
          num('points', 'Win points', v.points),
          num('tie', 'Tie / no result', v.tie),
          num('pp', 'Powerplay', v.pp),
          num('limit', 'Bowler limit', v.limit),
        ) +
        row(
          num('nb', 'No-ball penalty', v.nb, 0, 10),
          num('wide', 'Wide penalty', v.wide, 0, 10),
          field('free', 'Free hit', +v.free, [
            [1, 'On'],
            [0, 'Off'],
          ]),
        ) +
        (c
          ? '<p>Default playing conditions apply to future fixtures. Existing fixtures retain their match settings.</p>'
          : '<p>Choose Custom fixtures for manual league scheduling, then approve your knockout draw.</p>'),
      c ? 'Save settings' : 'Create tournament',
    ),
  )
  $('#' + (c ? 'cupSetup' : 'cupCreate') + ' select[name=type]').onchange = (e) =>
    ($('#cupRules').style.display = ['groups', 'manual'].includes(e.target.value) ? 'flex' : 'none')
}
function advanceForm(c, r) {
  const p = Cups.proposal(D, c, r)
  if (p.champion != null) {
    const choices = (p.choices || [p.champion]).map((i) => [i, teamName(i)])
    return modal(
      'Confirm champions',
      form(
        'cupFinish',
        (p.ties ? '<p>Points and NRR are tied. Confirm the official champion.</p>' : '') +
          field('champion', 'Winner', p.champion, choices) +
          awardFields(c, r),
        'Crown champions',
      ),
    )
  }
  const options = (p.editable ? Cups.active(c) : [...p.pairs.flat(), ...p.byes]).map((k) => [k, teamName(k)])
  const select = (id, j) =>
    p.editable || p.pairs.length > 1 || p.byes.length
      ? field('seed' + j, 'Slot ' + (j + 1), id, options)
      : teamLine(id)
  modal(
    'Confirm ' + p.name,
    form(
      'cupRound',
      (p.ties ? '<p class=warn>Teams are tied on points and NRR. Verify the official order.</p>' : '') +
        (p.editable
          ? '<p>Suggested seeds use points and net run rate. Change teams here for official rulings.</p>'
          : '') +
        p.pairs
          .map(
            ([a, b], i) =>
              `<b>${esc(p.labels?.[i] || p.name + ' ' + (i + 1))}</b>` +
              row(select(a, 2 * i), '<em>vs</em>', select(b, 2 * i + 1)),
          )
          .join('') +
        p.byes.map((k, j) => row('Bye', select(k, p.pairs.length * 2 + j))).join(''),
      'Schedule round',
    ),
  )
}
const awardFields = (c, r) =>
  Object.entries(c.awards || Cups.awards(r))
    .map(([k, v], j) => field('award' + j, esc(k), v, 'text', 'maxlength=60'))
    .join('')
async function hubAction(id) {
  const [action, arg, section] = id.split(':'),
    j = +arg,
    c = getCup()
  if (action === 'cupPadne') {
    const event = addPadne(D, Competition, Cups)
    hubId = event.id
    hubTab = 'Fixtures'
    cupArchive = !!event.archived
    cueIndex = 0
    main.scrollTop = 0
    return commit()
  }
  if (action === 'cupNew') return cupForm()
  if (action === 'cupList') {
    hubId = null
    cupArchive = arg === 'archive'
    return navTo('Tournaments')
  }
  if (action === 'cupOld') {
    matchArchive = false
    matchFilter = D.matches[j].title
    return navTo('Matches')
  }
  if (action === 'cupOpen') {
    hubId = arg
    hubTab = section || 'Overview'
    cueIndex = 0
    return navTo('Tournaments')
  }
  if (!c) return
  if (
    c.archived &&
    !['cupArchive', 'cupTab', 'cupLive', 'cupCue', 'cupPrev', 'cupNext', 'cupFeatured', 'cupCsv'].includes(
      action,
    )
  )
    return toast('Restore this tournament before editing it.')
  const r = Competition.report(D, c.title),
    m = D.matches[j]
  switch (action) {
    case 'cupSetup':
      return cupForm(c)
    case 'cupTab':
      hubTab = arg
      cueIndex = 0
      return navTo('Tournaments')
    case 'cupArchive':
      if (
        !c.archived &&
        !(await confirmAction(
          M?.cupId === c.id
            ? 'Archiving this tournament closes its active match and clears the live feed. Continue?'
            : 'Archive this tournament and hide its fixtures from Matches?',
        ))
      )
        return
      c.archived = !c.archived
      for (let [idx, game] of D.matches.entries())
        if (game.cupId === c.id) {
          if (c.archived) {
            game.beforeArchive = !!game.archived
            Competition.alter(D, 'matches', idx, 'archive')
          } else {
            game.archived = game.beforeArchive
            delete game.beforeArchive
          }
        }
      if (D.special?.id === c.id) clearAll()
      hubId = null
      cupArchive = false
      break
    case 'cupNewTeam':
      return teamForm(null, c)
    case 'cupEdit':
      teamId = j
      teamArchive = false
      rosterCup = c.id
      return navTo('Teams')
    case 'cupRemove':
      if (r.entries.length || c.rounds.length)
        throw Error('Keep the registered teams after fixture generation.')
      if (
        !(await confirmAction(
          'Remove this tournament copy of ' + teamName(j) + '? The team library stays unchanged.',
        ))
      )
        return
      c.draw = c.draw.map((g) => g.filter((i) => i !== j))
      c.withdrawn = c.withdrawn.filter((i) => i !== j)
      Competition.alter(D, 'teams', j, 'delete')
      break
    case 'cupMix':
      Cups.mix(c)
      break
    case 'cupWithdraw':
      if (!c.withdrawn.includes(j)) {
        if (
          !(await confirmAction(
            'Exclude ' +
              teamName(j) +
              ' from qualification? Resolve any outstanding fixtures using Official result.',
          ))
        )
          return
        c.withdrawn.push(j)
      } else c.withdrawn = c.withdrawn.filter((i) => i !== j)
      break
    case 'cupNoLogo':
      c.logo = ''
      break
    case 'cupSponsors':
      return modal(
        'Tournament sponsors',
        form(
          'cupSponsors',
          field('mode', 'Sponsor list', c.sponsors ? 'local' : 'all', [
            ['all', 'Follow global Sponsors'],
            ['local', 'Use only selected sponsors'],
          ]) +
            (D.sponsors
              .map(
                (a, i) =>
                  `<label class=check><input type=checkbox name=brand value="${i}" ${c.sponsors?.some((s) => s.name === a.name && s.event === a.event) ? 'checked' : ''}>${esc(a.name)} · ${esc(a.event)}</label>`,
              )
              .join('') || '<p>Add brands and logos on the Sponsors page first.</p>') +
            '<p>Selected sponsors are copied with their current logos and placements.</p>',
        ),
      )
    case 'cupGenerate': {
      const matches = Cups.schedule(D, c)
      if (!matches.length) return toast('All pairs are already scheduled.')
      if (!(await confirmAction('Create ' + matches.length + ' new fixtures for ' + c.title + '?'))) return
      D.matches.push(...matches)
      hubTab = 'Fixtures'
      break
    }
    case 'cupManual':
      return fixtureForm(c, r)
    case 'cupEditGame':
      return fixtureForm(c, r, j)
    case 'cupMode':
      if (!Cups.canSchedule(c) || c.type === 'manual') return
      c.customSchedule = !c.customSchedule
      break
    case 'cupClear':
    case 'cupRemoveGame': {
      if (!Cups.canSchedule(c)) return
      const games = r.entries.filter(
        (game) => Cups.canEdit(D, c, game) && (action === 'cupClear' || game === m),
      )
      if (!games.length) return
      const target =
        action === 'cupClear'
          ? games.length + ' unplayed fixture(s) in ' + c.title
          : m.stage + ' · ' + m.teams.map(teamName).join(' vs ')
      if (
        !(await confirmAction(
          'Delete ' + target + '? Live matches and results are kept. This cannot be undone.',
        ))
      )
        return
      for (const game of games) Competition.alter(D, 'matches', D.matches.indexOf(game), 'delete')
      break
    }
    case 'cupResult': {
      const options = [
        ...(m.decision ? [['reset', 'Remove official ruling']] : []),
        ...(!m.ko
          ? [
              ['nr', 'Abandoned · no result'],
              ['tie', 'Tied match'],
            ]
          : []),
        ...m.teams.map((i) => [i, teamName(i) + ' won']),
      ]
      return modal(
        'Official result',
        form(
          'cupResult',
          `<input type=hidden name=idx value=${j}><p>${esc(m.stage)} · ${esc(m.teams.map(teamName).join(' vs '))}</p>` +
            field('winner', 'Outcome', '', [['', 'Choose the outcome'], ...options], 'required') +
            field('reason', 'Reason for a winner', 'Walkover', ['Walkover', 'Tie-break', 'Official ruling']) +
            '<p>This overrides the match result and preserves recorded deliveries. A tie-break keeps the original match NRR. Record a Super Over separately, then confirm its winner here.</p>',
          'Confirm result',
        ),
      )
    }
    case 'cupAdvance':
      return advanceForm(c, r)
    case 'cupReopen':
      if (!(await confirmAction('Reopen the tournament and remove its champion designation?'))) return
      c.finished = false
      delete c.champion
      if (D.special?.id === c.id) clearAll()
      break
    case 'cupUndo': {
      const pending = r.entries.filter((m) => m.ko === c.rounds.length)
      if (pending.some((m) => !m.pending || m.decision))
        throw Error('Only a completely unplayed round can be rolled back.')
      if (!(await confirmAction('Remove the last unplayed round and review the pairings again?'))) return
      for (const m of pending) Competition.alter(D, 'matches', D.matches.indexOf(m), 'delete')
      c.rounds.pop()
      break
    }
    case 'cupCsv':
      return exportStats({
        ...Object.fromEntries(
          r.standings.map((g) => [g.pool ? 'Group ' + g.pool : 'League standings', g.rows]),
        ),
        ...r.tables,
        Awards: Object.entries(c.awards || Cups.awards(r)),
      })
    case 'cupAwards':
      return modal(
        'Review awards',
        form(
          'cupAwards',
          awardFields(c, r) +
            '<p>Suggested player of the tournament uses one point per run, 20 per wicket and 10 per fielding dismissal. Verify awards with the officials.</p>',
        ),
      )
    case 'cupCue':
      cueIndex = j
      return render()
    case 'cupPrev':
    case 'cupNext': {
      const n = cueList(c, r).length
      cueIndex = (cueIndex + n + (action === 'cupPrev' ? -1 : 1)) % n
      return render()
    }
    case 'cupLive':
      clearAll()
      D.special = cueList(c, r)[cueIndex]
      D.until = D.style.cardTime ? Date.now() + D.style.cardTime * 1000 : 0
      toast('On air · ' + D.special.title)
      break
  }
  commit()
}
function fixtureForm(c, r, index = -1, previous = null) {
  const m = index === -1 ? null : D.matches[index]
  if (index === -1 ? !Cups.canSchedule(c) : !Cups.canEdit(D, c, m))
    throw Error('Only unplayed fixtures in the current stage can be edited.')
  const grouped = !m?.ko && c.type === 'groups'
  const active = Cups.active(c)
  const groups = c.draw.map((g, j) => [j, 'Group ' + Cups.label(j), g.filter((id) => active.includes(id))])
  const available = groups.filter(([, , ids]) => ids.length >= 2)
  if (!m?.ko && !available.length) {
    hubTab = 'Teams'
    render()
    return toast(
      grouped
        ? 'Place two active teams in the same group first.'
        : 'Register two teams first. Player names are optional.',
    )
  }
  const source = m || previous
  const group = available.find(([, , ids]) => ids.includes(source?.teams[0])) || available[0]
  const options = (ids) => ids.map((id) => [id, teamName(id)])
  const ids = m?.ko ? m.teams : group[2]
  const teams = m ? m.teams.filter((id) => ids.includes(id)) : []
  const a = teams[0] ?? ids[0],
    b = teams[1] ?? ids.find((id) => id !== a)
  let n = r.entries.length + 1
  while (r.entries.some((game) => game.stage === 'Match ' + n)) n++
  const changed = m && !m.ko && teams.length < 2
  modal(
    m ? 'Edit fixture' : 'Add fixture',
    form(
      'cupFixture',
      `<input type=hidden name=idx value="${index}">` +
        (m?.ko
          ? '<p>Bracket pairing confirmed. You can swap sides. To change opponents, roll back an entirely unplayed round in Bracket.</p>'
          : '') +
        (changed
          ? '<p class=warn>A team has withdrawn. Check the replacement pairing before saving.</p>'
          : '') +
        row(
          field('stage', 'Fixture name', m?.stage || 'Match ' + n, 'text', 'maxlength=50'),
          grouped
            ? field(
                'group',
                'Group',
                group[0],
                available.map(([j, name]) => [j, name]),
              )
            : '',
        ) +
        row(
          field('a', 'Team A', a, options(ids)),
          '<button type=button id=swapSides title="Swap teams">' + ico('refresh-cw') + 'Swap</button>',
          field('b', 'Team B', b, options(ids)),
        ) +
        row(
          field('venue', 'Venue (optional)', source?.venue || c.venue, 'text', 'maxlength=65'),
          num('overs', 'Overs', source?.overs ?? c.overs, 1, 100),
        ) +
        field('when', 'Local start time (optional)', m?.when || '', 'datetime-local') +
        (m
          ? ''
          : `<label class=check><input type=checkbox name=more ${previous ? 'checked' : ''}>Add another fixture after saving</label>`),
      m ? 'Save changes' : 'Add fixture',
    ),
  )
  const f = $('#cupFixture').elements
  if (grouped)
    f.group.onchange = () => {
      const list = groups[+f.group.value][2]
      if (/^Group [A-Z] · Match [0-9]+$/.test(f.stage.value)) {
        const prefix = groups[+f.group.value][1] + ' · Match '
        let i = 1
        while (r.entries.some((game) => game !== m && game.stage === prefix + i)) i++
        f.stage.value = prefix + i
      }
      f.a.innerHTML = opt(options(list), list[0])
      f.b.innerHTML = opt(options(list), list[1])
    }
  $('#swapSides').onclick = () => {
    const first = f.a.value
    f.a.value = f.b.value
    f.b.value = first
  }
}

async function hubSubmit(f, x) {
  let c = getCup(),
    m = D.matches[+x.idx],
    r = c && Competition.report(D, c.title)
  switch (f.id) {
    case 'cupCreate':
    case 'cupSetup': {
      if (f.id === 'cupCreate') c = null
      let config = {
        title: x.title.trim() || c?.title || Competition.newTitle(D, 'Tournament'),
        venue: x.venue.trim(),
        type: x.type,
        free: !!+x.free,
      }
      for (let k of ['capacity', 'qualify', 'overs', 'bpo', 'pp', 'limit', 'points', 'tie', 'nb', 'wide'])
        config[k] = +x[k]
      const count = c?.draw.length || (x.type === 'groups' ? +x.groups : 1)
      if (
        [...D.cups, ...D.matches].some(
          (v) => v !== c && (!c || v.cupId !== c.id) && v.title.toLowerCase() === config.title.toLowerCase(),
        )
      )
        throw Error('Choose a unique tournament name.')
      if (config.capacity < (c?.draw.flat().length || 0) || config.capacity < count * 2)
        throw Error('Allow two or more teams per group and space for registered teams.')
      if (x.type === 'groups' && (count * config.qualify < 2 || count * config.qualify > config.capacity))
        throw Error('Choose at least two qualifiers in total, within the team capacity.')
      if (x.type === 'manual' && (config.qualify < 2 || config.qualify > config.capacity))
        throw Error('Choose at least two qualifiers within the team capacity.')
      if (x.type === 'semi') config.capacity = 4
      if (x.type === 'playoffs' && config.capacity < 4)
        throw Error('League playoffs require four or more teams.')
      if (config.points <= config.tie) throw Error('Win points must exceed tie points.')
      config.pp = Math.min(config.pp, config.overs)
      if (c) {
        if ((c.rounds.length || c.finished) && ['points', 'tie', 'qualify'].some((k) => c[k] !== config[k]))
          throw Error('Points and qualification are locked after approval.')
        Object.assign(c, config)
        for (const game of D.matches) if (game.cupId === c.id) game.title = c.title
      } else {
        c = {
          ...config,
          id: crypto.randomUUID(),
          draw: Array.from({ length: count }, () => []),
          rounds: [],
          withdrawn: [],
        }
        D.cups.push(c)
        hubId = c.id
        hubTab = 'Teams'
        cupArchive = false
      }
      break
    }
    case 'cupFeatured':
      featuredKey = x.featured
      cueIndex = cueList(c, r).findIndex((v) => v.kind === 'profile')
      break
    case 'cupAdd':
      Cups.addTeam(D, c, +x.club, +x.pool)
      break
    case 'cupSponsors':
      c.sponsors =
        x.mode === 'all' ? null : new FormData(f).getAll('brand').map((i) => structuredClone(D.sponsors[+i]))
      break
    case 'cupFixture': {
      const game = Cups.saveFixture(D, c, +x.idx, x)
      hubTab = 'Fixtures'
      if (x.more && +x.idx === -1) {
        dialog.close()
        commit()
        return fixtureForm(c, Competition.report(D, c.title), -1, game)
      }
      break
    }
    case 'cupResult':
      if (x.winner === 'reset') delete m.decision
      else {
        if (+x.idx === D.active) {
          if (!(await confirmAction('This closes the active fixture and clears live graphics. Continue?')))
            return
          clearAll(true)
          D.active = -1
        }
        const nr = ['tie', 'nr'].includes(x.winner)
        m.decision = {
          winner: nr ? null : +x.winner,
          reason: nr ? (x.winner === 'nr' ? 'Abandoned' : 'Tie') : x.reason,
        }
      }
      break
    case 'cupRound': {
      const p = Cups.proposal(D, c, r)
      if (p.editable || p.pairs.length > 1 || p.byes.length) {
        p.pairs = p.pairs.map((a, j) => a.map((_, k) => +x['seed' + (2 * j + k)]))
        p.byes = p.byes.map((_, j) => +x['seed' + (2 * p.pairs.length + j)])
      }
      Cups.approve(D, c, p)
      hubTab = 'Fixtures'
      break
    }
    case 'cupFinish':
      c.champion = +x.champion
      c.finished = true
      hubTab = 'Overview'
    case 'cupAwards':
      c.awards = Object.fromEntries(Object.keys(Cups.awards(r)).map((k, j) => [k, x['award' + j].trim()]))
      break
  }
  dialog.close()
  commit()
}
document.addEventListener('dragstart', (e) => {
  const team = e.target.closest('.club[draggable=true]')
  if (team) {
    dragTeam = +team.dataset.squad
    e.dataTransfer.setData('text/plain', String(dragTeam))
  }
})
document.addEventListener('dragover', (e) => {
  if (dragTeam != null && e.target.closest('.pool')) e.preventDefault()
})
document.addEventListener('dragend', () => (dragTeam = null))
document.addEventListener('drop', (e) => {
  const pool = e.target.closest('.pool'),
    c = getCup()
  if (!pool || dragTeam == null || !c || D.matches.some((m) => m.cupId === c.id)) return
  e.preventDefault()
  const before = e.target.closest('.club')?.dataset.squad
  if (+before === dragTeam) return
  c.draw = c.draw.map((g) => g.filter((i) => i !== dragTeam))
  const g = c.draw[+pool.dataset.pool]
  g.splice(before == null ? g.length : g.indexOf(+before), 0, dragTeam)
  dragTeam = null
  commit()
})
