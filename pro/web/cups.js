// A draw stores roster indices. Each knockout round is approved and frozen by the operator.
const Cups = ((competition, innings) => {
  const types = {
    groups: 'Groups + knockouts',
    knockout: 'Straight knockout',
    single: 'Single round robin',
    double: 'Double round robin',
    playoffs: 'League + playoffs',
    semi: 'Direct semifinals',
    manual: 'Custom fixtures',
  }
  const label = (j) => String.fromCharCode(65 + j)
  const active = (c) => c.draw.flat().filter((id) => !c.withdrawn.includes(id))
  const leagueOnly = (c) => ['single', 'double'].includes(c.type)
  function addTeam(d, c, id, g) {
    const t = d.teams[id]
    if (!t || t.archived || t.cupId || !c.draw[g]) throw Error('Choose an available team and group.')
    if (c.draw.flat().some((k) => d.teams[k].code === t.code || d.teams[k].name === t.name))
      throw Error('This squad is already registered.')
    if (c.rounds.length || c.finished || c.draw.flat().length >= c.capacity)
      throw Error('Registration is closed or all team slots are full.')
    const slot = d.teams.push({ ...structuredClone(t), cupId: c.id }) - 1
    c.draw[g].push(slot)
    return slot
  }
  function mix(c, random = Math.random) {
    const ids = c.draw.flat()
    for (let k = ids.length - 1; k > 0; k--) {
      let i = Math.floor(random() * (k + 1))
      ;[ids[i], ids[k]] = [ids[k], ids[i]]
    }
    c.draw = c.draw.map((_, j) => ids.filter((id, k) => k % c.draw.length === j))
  }
  function fixture(c, teams, round, stage, pool = '', ko = 0) {
    return {
      cupId: c.id,
      title: c.title,
      teams,
      stage,
      round,
      pool,
      ko,
      venue: c.venue,
      overs: c.overs,
      bpo: c.bpo,
      pp: c.pp,
      limit: c.limit,
      nb: c.nb,
      wide: c.wide,
      free: c.free,
      toss: 0,
      choice: 'Bat',
      pending: true,
      innings: [innings()],
    }
  }
  const canSchedule = (c) =>
    !c.archived && !c.finished && !c.rounds.length && !['knockout', 'semi'].includes(c.type)
  function canEdit(d, c, m) {
    return !!(
      m &&
      m.cupId === c.id &&
      !c.archived &&
      !c.finished &&
      !m.archived &&
      m.pending &&
      !m.startedAt &&
      !m.super &&
      !m.decision &&
      d.matches[d.active] !== m &&
      m.innings.length === 1 &&
      !m.innings[0].balls.length &&
      !m.innings[0].closed &&
      (m.ko ? m.ko === c.rounds.length : canSchedule(c))
    )
  }
  function saveFixture(d, c, index, input) {
    const add = index === -1
    const m = d.matches[index]
    if (add ? !canSchedule(c) : !Number.isInteger(index) || !canEdit(d, c, m))
      throw Error('Only unplayed fixtures in the current stage can be edited.')
    const teams = [input.a, input.b].map((id) => (id === '' || id == null ? NaN : Number(id)))
    const stage =
        input.stage.trim() ||
        m?.stage ||
        'Match ' + (d.matches.filter((game) => game.cupId === c.id).length + 1),
      venue = input.venue.trim(),
      overs = Number(input.overs)
    const when = input.when || ''
    if (!stage || stage.length > 50 || stage.toLowerCase() === 'super over')
      throw Error('Enter a fixture name up to 50 characters. Super over is reserved.')
    if (venue.length > 65) throw Error('Enter a venue up to 65 characters.')
    if (!Number.isInteger(overs) || overs < 1 || overs > 100) throw Error('Use 1 to 100 overs.')
    if (
      when &&
      (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(when) ||
        !Number.isFinite(Date.parse(when + 'Z')) ||
        new Date(when + 'Z').toISOString().slice(0, 16) !== when)
    )
      throw Error('Enter a valid local start time.')
    if (teams[0] === teams[1]) throw Error('Select two different teams.')
    const group = c.draw.findIndex((g) => teams.every((k) => g.includes(k)))
    let current = m
    if (m?.ko) {
      if (!teams.every((k) => m.teams.includes(k))) throw Error('This pairing is locked by the bracket.')
    } else {
      if (group < 0 || !teams.every((k) => active(c).includes(k)))
        throw Error('Choose two active squads from the same group.')
      const pool = c.type === 'groups' ? label(group) : ''
      if (add) current = fixture(c, teams, pool ? 'Group' : 'League', stage, pool)
      current.pool = pool
    }
    Object.assign(current, { teams, stage, venue, when, overs, pp: Math.min(current.pp, overs) })
    if (add) d.matches.push(current)
    return current
  }

  function schedule(d, c) {
    if (c.rounds.length || c.finished || !['groups', 'single', 'double', 'playoffs'].includes(c.type))
      throw Error('The league schedule is closed.')
    const needed = c.type === 'playoffs' ? 4 : c.type === 'groups' ? Math.max(2, c.qualify) : 2
    const added = []
    const current = d.matches.filter((m) => m.cupId === c.id && !m.super)
    c.draw.forEach((group, j) => {
      let teams = group.filter((k) => !c.withdrawn.includes(k))
      if (
        teams.length < needed &&
        !(
          teams.length > 0 &&
          group.length >= needed &&
          group.some((id) => c.withdrawn.includes(id)) &&
          current.some((m) => m.teams.some((i) => group.includes(i)))
        )
      )
        throw Error('Register at least ' + needed + ' teams in each pool.')
      if (teams.length < 2) return
      const pool = c.type === 'groups' ? label(j) : ''
      const pairs = competition.fixtures({ teams: d.teams, matches: [] }, { ...c, teams, pool: label(j) })
      const prefix = (pool ? 'Group ' + pool : 'League') + ' · Match '
      const used = new Set(current.map((m) => m.stage))
      let n = 1
      for (let leg = 0; leg < (c.type === 'double' ? 2 : 1); leg++) {
        for (const p of pairs) {
          const [a, b] = p.teams
          if (current.filter((m) => m.teams.includes(a) && m.teams.includes(b)).length > leg) continue
          const round = pool ? 'Group' : 'League'
          while (used.has(prefix + n)) n++
          added.push(fixture(c, leg ? [b, a] : [a, b], round, prefix + n++, pool))
        }
      }
    })
    return added
  }
  function standings(c, r) {
    return r.standings
      .slice()
      .sort((a, b) => a.pool.localeCompare(b.pool))
      .map((g) => g.list.filter((t) => !c.withdrawn.includes(t.id)))
  }
  function proposal(d, c, r = competition.report(d, c.title)) {
    if (c.finished) throw Error('This tournament has been closed.')
    const keys = active(c),
      n = c.rounds.length
    const win = (m) => r.played.find((x) => x.m === m)?.win
    if (r.entries.some((m) => !r.played.some((x) => x.m === m)))
      throw Error('Complete the remaining fixtures or record an official result.')
    const last = r.entries.filter((m) => m.ko === n && n).sort((a, b) => a.slot - b.slot)
    if (n && (last.length !== c.rounds.at(-1).count || last.some((m) => win(m) == null)))
      throw Error('Record a winner for every knockout. Use Official result after a tie-break.')
    if (n && last[0].round === 'Final') return { champion: win(last[0]) }
    let seeds = [],
      ties = false,
      editable = false
    if (!n) {
      if (keys.length < 2) throw Error('Register at least two teams.')
      if (c.type === 'semi' && keys.length !== 4) throw Error('Direct semifinals require four teams.')
      if (c.customSchedule && canSchedule(c)) {
        const missing = keys.filter((id) => !r.entries.some((m) => m.teams.includes(id)))
        if (missing.length)
          throw Error(
            'Add a fixture or withdraw teams without a game: ' +
              missing.map((id) => d.teams[id].name).join(', '),
          )
        if (c.type === 'groups' && c.draw.some((g) => !g.some((k) => keys.includes(k))))
          throw Error('Every group must have eligible teams.')
      } else if (['groups', 'single', 'double', 'playoffs'].includes(c.type) && schedule(d, c).length)
        throw Error('Generate the missing games or choose Use custom schedule in Fixtures.')
      if (['knockout', 'semi'].includes(c.type)) seeds = keys
      else {
        const groups = standings(c, r)
        if (!groups.length) throw Error('Schedule the first fixtures.')
        const count = c.type === 'playoffs' ? 4 : leagueOnly(c) ? 1 : c.qualify
        if (groups.some((g) => g.length < count))
          throw Error('Too few eligible teams for this qualification rule.')
        for (const group of groups) {
          if (
            group.slice(0, count).some((t, i) => group[i + 1]?.pts === t.pts && group[i + 1]?.nrr === t.nrr)
          )
            ties = true
        }
        if (leagueOnly(c)) {
          let top = groups[0][0]
          return {
            champion: top.id,
            ties,
            choices: groups[0].filter((t) => t.pts === top.pts && t.nrr === top.nrr).map((t) => t.id),
          }
        }
        for (let k = 0; k < count; k++) for (const g of groups) seeds.push(g[k].id)
        editable = true
      }
    } else {
      const prev = c.rounds.at(-1)
      seeds = [...prev.byes, ...last.map(win)]
      if (c.type === 'playoffs') {
        const q1 = r.entries.find((m) => m.round === 'Qualifier 1')
        seeds = n === 1 ? [q1.teams.find((id) => id !== win(q1)), win(last[1])] : [win(q1), win(last[0])]
      }
    }
    if (seeds.length < 2 || new Set(seeds).size !== seeds.length)
      throw Error('Check the number of distinct qualifiers.')
    if (c.type === 'playoffs' && !n)
      return {
        name: 'Playoffs',
        pairs: [seeds.slice(0, 2), seeds.slice(2)],
        labels: ['Qualifier 1', 'Eliminator'],
        byes: [],
        ties,
        editable,
      }
    const size = 2 ** Math.ceil(Math.log2(seeds.length))
    const byes = seeds.splice(0, size - seeds.length)
    const name =
      c.type === 'playoffs' && n === 1
        ? 'Qualifier 2'
        : { 2: 'Final', 4: 'Semifinal', 8: 'Quarterfinal' }[size] || 'Round of ' + size
    // Mirror the opening draw so the highest seeds meet the lowest seeds.
    const pairs = Array.from({ length: seeds.length / 2 }, (_, j) => [seeds[j], seeds.at(-1 - j)])
    return { name, pairs, byes, ties, editable }
  }
  function approve(d, c, p) {
    const ids = [...p.byes, ...p.pairs.flat()]
    if (ids.some((k) => !active(c).includes(k)) || ids.length !== new Set(ids).size)
      throw Error('Each eligible team may appear only once in this round.')
    if (!p.editable) {
      const draw = proposal(d, c)
      const eligible = [...draw.byes, ...draw.pairs.flat()]
      if (ids.length !== eligible.length || ids.some((id) => !eligible.includes(id)))
        throw Error('Use only the teams that reached this round.')
    }
    const index = c.rounds.length + 1
    const matches = p.pairs.map((pair, j) => {
      const round = p.labels?.[j] || p.name
      return {
        ...fixture(c, pair, round, round + (!p.labels && p.pairs.length > 1 ? ' ' + (j + 1) : ''), '', index),
        slot: j,
      }
    })
    c.rounds.push({ name: p.name, count: matches.length, byes: p.byes })
    d.matches.push(...matches)
  }
  function awards(r) {
    const people = [...r.players.values()].filter((x) => x.apps)
    function best(fn) {
      const p = people.slice().sort((a, b) => fn(b) - fn(a))[0]
      return p && fn(p) > 0 ? p.name + ' · ' + p.code : ''
    }
    const field = (p) => p.catch + p.stump + p.runout
    return {
      'Most runs': best((p) => p.r),
      'Most wickets': best((p) => p.w),
      'Best fielder': best(field),
      'Player of the tournament': best((p) => p.r + 20 * p.w + 10 * field(p)),
    }
  }
  return {
    types,
    label,
    active,
    mix,
    addTeam,
    fixture,
    canSchedule,
    canEdit,
    saveFixture,
    schedule,
    standings,
    proposal,
    approve,
    awards,
    leagueOnly,
  }
})(
  typeof module === 'undefined' ? Competition : require('./competition'),
  typeof module === 'undefined' ? newInnings : require('./engine').newInnings,
)
if (typeof module !== 'undefined') module.exports = Cups
