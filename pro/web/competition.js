const Competition = (({ calc, rate, newInnings }) => {
  const rounds = ['League', 'Group', 'Quarterfinal', 'Semifinal', 'Final']
  const poolOf = (m) => (m.round === 'Group' ? m.pool : '')
  function alter(state, kind, index, operation) {
    const items = state[kind],
      item = items?.[index]
    if (!['matches', 'teams'].includes(kind) || !item || !Number.isInteger(index))
      throw Error('Record no longer available.')
    if (!['archive', 'restore', 'delete'].includes(operation)) throw Error('Unknown operation.')
    const remove = operation === 'delete'
    if (kind === 'teams' && remove) {
      if (state.matches.some((m) => m.teams.includes(index)))
        throw Error('This team has linked matches. Archive it to keep the scorecards.')
      const shift = (id) => (id > index ? id - 1 : id)
      if (state.cups?.some((c) => c.draw.flat().includes(index)))
        throw Error('Remove this registration in Tournaments first.')
      for (const c of state.cups || []) {
        c.draw = c.draw.map((g) => g.map(shift))
        c.withdrawn = c.withdrawn.map(shift)
        if (c.finished) c.champion = shift(c.champion)
        for (const r of c.rounds) r.byes = r.byes.map(shift)
      }
      for (const match of state.matches) {
        match.teams = match.teams.map(shift)
        if (match.decision) match.decision.winner = shift(match.decision.winner)
      }
    }
    if (kind === 'matches' && operation !== 'restore') {
      if (index === state.active) {
        Object.assign(state, {
          active: -1,
          card: '',
          queue: [],
          until: 0,
          bar: false,
          sponsor: false,
          bug: false,
          selected: [0, 0],
          output: { idle: true },
        })
      } else if (remove && index < state.active) state.active--
    }
    if (remove) items.splice(index, 1)
    else item.archived = operation === 'archive'
  }
  function squad(text = '', size = 0, existing = []) {
    const names = text
      .replace(/[\r]/g, '')
      .trimEnd()
      .split('\n')
      .map((s) => s.trim())
    const count = Number(size) || existing.length || (names.length < 2 ? 11 : names.length)
    if (!Number.isInteger(count) || count < 2 || count > 11 || names.length > count)
      throw Error('Choose 2 to 11 slots and enter at most one name per slot.')
    if (names.some((name) => name.length > 35)) throw Error('Use up to 35 characters per player name.')
    if (existing.slice(count).some((p) => !p.temporary || p.photo))
      throw Error('Only unused numbered slots can be removed.')
    return Array.from({ length: count }, (_, j) => {
      const p = existing[j] || {
        name: 'Player ' + (j + 1),
        temporary: true,
        role: 'Batter',
        no: j + 1,
        photo: '',
      }
      return names[j] ? { ...p, name: names[j], temporary: false } : p
    })
  }

  function teamCode(teams, name) {
    const words = name.toUpperCase().match(/[\p{L}\p{N}]+/gu) || ['TEAM']
    const base = (words.length > 1 ? words.map((w) => Array.from(w)[0]).join('') : words[0]).slice(0, 3)
    let code = base,
      n = 2
    const used = new Set(teams.map((t) => t.code))
    while (used.has(code)) {
      const suffix = String(n++)
      code = base.slice(0, Math.max(0, 4 - suffix.length)) + suffix
    }
    return code
  }
  // Stage new teams until every match field has passed validation.
  function customSides(teams, names, size) {
    const added = []
    const ids = names.map((value, j) => {
      const all = [...teams, ...added]
      const find = (name) => all.findIndex((t) => !t.cupId && t.name.toLowerCase() === name.toLowerCase())
      let name = value.trim()
      if (!name) {
        const base = j ? 'Team B' : 'Team A'
        name = base
        for (let n = 2; find(name) >= 0; n++) name = base + ' ' + n
      }
      const id = find(name)
      if (id >= 0) {
        if (all[id].archived) throw Error('Restore ' + name + ' in Teams or choose another name.')
        return id
      }
      added.push({
        name,
        code: teamCode(all, name),
        color: j ? '#078bb6' : '#8844ff',
        players: squad('', size),
      })
      return all.length
    })
    if (ids[0] === ids[1]) throw Error('Select two different teams.')
    return { ids, added }
  }
  function newTitle(d, prefix) {
    const used = new Set([...d.matches, ...d.cups].map((m) => m.title.toLowerCase()))
    let n = 1
    while (used.has((prefix + ' ' + n).toLowerCase())) n++
    return prefix + ' ' + n
  }

  function fixtures(state, { title, venue, overs, pool, teams }) {
    pool = pool
      .trim()
      .replace(/^group\s+/i, '')
      .trim()
      .toUpperCase()
    title = title.trim()
    if (!pool || !title || !Number.isInteger(overs) || overs < 1 || overs > 100)
      throw Error('Enter a tournament, group and overs.')
    if (
      teams.length < 2 ||
      new Set(teams).size !== teams.length ||
      teams.some((j) => !state.teams[j] || state.teams[j].archived)
    )
      throw Error('Pick at least two different available teams.')
    const previous = state.matches.filter((m) => m.title === title && !m.super && m.round === 'Group')
    if (previous.some((m) => m.pool === pool))
      throw Error('Group already exists. Add extra fixtures with New match.')
    if (previous.some((m) => m.teams.some((id) => teams.includes(id))))
      throw Error('A selected team already belongs to another group in this tournament.')
    const slots = teams.slice(),
      matches = []
    if (slots.length % 2) slots.push(null)
    for (let r = 1; r < slots.length; r++) {
      for (let k = 0; k < slots.length / 2; k++) {
        let a = slots[k],
          b = slots.at(-1 - k)
        if (a == null || b == null) continue
        matches.push({
          title,
          venue: venue.trim(),
          stage: `Group ${pool} · Match ${matches.length + 1}`,
          teams: [a, b],
          pool,
          round: 'Group',
          overs,
          bpo: 6,
          pp: overs === 20 ? 6 : Math.ceil(overs / 5),
          limit: Math.ceil(overs / 5),
          wide: 1,
          nb: 1,
          free: true,
          toss: 0,
          choice: 'Bat',
          pending: true,
          innings: [newInnings()],
        })
      }
      slots.splice(1, 0, slots.pop())
    }
    return matches
  }
  function report(state, title) {
    const players = new Map(),
      clubs = new Map(),
      pools = new Map(),
      upcoming = [],
      results = [],
      played = []
    const club = (collection, id) => {
      if (!collection.has(id))
        collection.set(id, {
          id,
          name: state.teams[id].name,
          p: 0,
          w: 0,
          l: 0,
          ties: 0,
          pts: 0,
          for: 0,
          against: 0,
          fb: 0,
          ab: 0,
          r: 0,
          wk: 0,
          form: [],
        })
      return collection.get(id)
    }
    function player(team, j) {
      const key = team + ':' + j
      if (!players.has(key))
        players.set(key, {
          key,
          name: state.teams[team].players[j].name,
          code: state.teams[team].code,
          apps: 0,
          r: 0,
          b: 0,
          f: 0,
          s: 0,
          out: 0,
          high: 0,
          w: 0,
          bb: 0,
          runs: 0,
          overs: 0,
          catch: 0,
          stump: 0,
          runout: 0,
          form: [],
          best: null,
        })
      return players.get(key)
    }
    const cup = state.cups?.find((c) => c.title === title)
    const entries = state.matches.filter((m) => (cup ? m.cupId === cup.id : m.title === title) && !m.super)
    entries.sort((a, b) => (a.startedAt || 0) - (b.startedAt || 0))
    for (const m of entries) {
      const inn = m.innings.map((i) => calc(m, i, state.teams)),
        s = inn.at(-1),
        finished = !!m.decision || (s.target && s.done)
      const started = finished || inn.some((i) => i.trail.length)
      const pool = poolOf(m),
        knockout = m.ko || rounds.slice(2).includes(m.round)
      if (!knockout && !pools.has(pool)) pools.set(pool, new Map())
      const board = knockout ? null : pools.get(pool)
      const sides = m.teams.map((id) => club(clubs, id))
      if (board) for (let id of m.teams) club(board, id)
      if (!started) {
        if (!m.archived)
          upcoming.push({
            when: m.when || '',
            codes: m.teams.map((id) => state.teams[id].code).join(' vs '),
            row: [m.stage, sides.map((t) => t.name).join(' vs '), m.venue],
          })
        continue
      }
      const hasPlay = inn.some((i) => i.trail.length)
      if (hasPlay || !m.decision)
        for (const id of m.teams) state.teams[id].players.forEach((p, j) => player(id, j).apps++)
      let win =
        finished && s.need !== 1 ? m.teams[s.need ? 1 - m.innings.at(-1).bat : m.innings.at(-1).bat] : null
      if (m.decision) win = m.decision.winner
      if (finished) {
        played.push({ m, win })
        for (const id of m.teams)
          for (const map of [clubs, board].filter(Boolean)) {
            const t = club(map, id)
            t.p++
            if (win === null) {
              t.pts += cup?.tie ?? 1
              t.ties++
              t.form.push(m.decision?.reason === 'Abandoned' ? 'N' : 'T')
            } else if (id === win) {
              t.w++
              t.pts += cup?.points ?? 2
              t.form.push('W')
            } else {
              t.l++
              t.form.push('L')
            }
          }
      }
      if (m.decision && !hasPlay) {
        results.push([
          m.stage,
          ...sides.map((t) => t.name),
          win === null ? m.decision.reason : state.teams[win].code + ' · ' + m.decision.reason,
        ])
        continue
      }
      results.push([
        m.stage,
        ...[0, 1].map((k) => (inn[k] ? inn[k].bat.code + ' ' + inn[k].score + ' (' + inn[k].ov + ')' : '—')),
        finished ? (win === null ? m.decision?.reason || 'Tie' : state.teams[win].code + ' won') : 'Live',
      ])
      inn.forEach((f, k) => {
        let a = m.teams[m.innings[k].bat],
          b = m.teams[1 - m.innings[k].bat]
        club(clubs, a).r += f.r
        club(clubs, b).wk += f.w
        if (finished && board && (!m.decision || m.decision.reason === 'Tie-break')) {
          let u = club(board, a),
            v = club(board, b),
            length = f.w >= f.maxWickets ? m.overs : f.l / m.bpo
          u.for += f.r
          v.against += f.r
          u.fb += length
          v.ab += length
        }
        f.batters.forEach((p, j) => {
          let x = player(a, j)
          x.r += p.r
          x.b += p.b
          x.f += p.f
          x.s += p.s
          x.out += Number(!!p.out)
          x.high = Math.max(x.high, p.r)
          if (p.b || p.out) x.form.push(p.r + (p.out ? '' : '*'))
        })
        f.bowlers.forEach((p, j) => {
          let x = player(b, j)
          x.w += p.w
          x.bb += p.b
          x.runs += p.r
          x.overs += p.b / m.bpo
          if ((p.b || p.w || p.r) && (!x.best || p.w > x.best.w || (p.w === x.best.w && p.r < x.best.r)))
            x.best = { w: p.w, r: p.r }
        })
        for (const d of m.innings[k].balls) {
          if (d.fielder == null || !state.teams[b].players[d.fielder]) continue
          const x = player(b, d.fielder)
          if (d.out === 'Caught') x.catch++
          if (d.out === 'Run out') x.runout++
          if (d.out === 'Stumped') x.stump++
        }
      })
    }
    const standings = [...pools].map(([pool, map]) => {
      const list = [...map.values()]
      for (let t of list) t.nrr = t.fb && t.ab ? t.for / t.fb - t.against / t.ab : 0
      list.sort((a, b) => b.pts - a.pts || b.nrr - a.nrr || a.name.localeCompare(b.name))
      return {
        pool,
        list,
        rows: [
          ['Team', 'P', 'W', 'L', cup ? 'T/NR' : 'T', 'NRR', 'Pts'],
          ...list.map((t) => [t.name, t.p, t.w, t.l, t.ties, t.nrr.toFixed(3), t.pts]),
        ],
      }
    })
    let all = [...players.values()]
    const bat = all.filter((x) => x.b || x.out).sort((a, b) => b.r - a.r),
      bowl = all.filter((x) => x.best).sort((a, b) => b.w - a.w || a.runs - b.runs)
    const field = all
      .filter((x) => x.catch + x.stump + x.runout)
      .sort((a, b) => b.catch + b.stump + b.runout - a.catch - a.stump - a.runout)
    const timed = upcoming.some((x) => x.when)
    upcoming.sort((a, b) => (a.when || 'z').localeCompare(b.when || 'z'))
    const tables = {
      'Team form': [
        ['Team', 'P', 'W', 'L', 'Runs', 'Wkts', 'Last 5'],
        ...[...clubs.values()].map((t) => [
          t.name,
          t.p,
          t.w,
          t.l,
          t.r,
          t.wk,
          t.form.slice(-5).join(' ') || '—',
        ]),
      ],
      'Top batters': [
        ['Batter', 'Team', 'Runs', 'HS', 'Avg', 'SR'],
        ...bat.map((x) => [
          x.name,
          x.code,
          x.r,
          x.high,
          x.out ? (x.r / x.out).toFixed(2) : '—',
          rate(x.r, x.b, 100),
        ]),
      ],
      'Top bowlers': [
        ['Bowler', 'Team', 'Wkts', 'Balls', 'Best', 'Econ'],
        ...bowl.map((x) => [
          x.name,
          x.code,
          x.w,
          x.bb,
          x.best.w + '/' + x.best.r,
          x.overs ? (x.runs / x.overs).toFixed(2) : '—',
        ]),
      ],
      Fielding: [
        ['Fielder', 'Team', 'Catches', 'Stumpings', 'Run outs'],
        ...field.map((x) => [x.name, x.code, x.catch, x.stump, x.runout]),
      ],
      'Match results': [['Fixture', 'First innings', 'Chase', 'Result'], ...results.reverse()],
      'Upcoming matches': [
        ['Fixture', 'Teams', 'Venue', ...(timed ? ['Local start'] : [])],
        ...upcoming.map(({ row, when }) => (timed ? [...row, when.replace('T', ' ') || '—'] : row)),
      ],
    }
    // Keep the full names in exports. Use team codes to leave room for the time on air.
    const schedule = tables['Upcoming matches']
    const onAirSchedule = timed
      ? [
          schedule[0],
          ...upcoming.map(({ codes }, j) => {
            const [stage, , venue, time] = schedule[j + 1]
            return [stage, codes, venue, time]
          }),
        ]
      : schedule
    return { standings, tables, players, played, entries, onAirSchedule }
  }
  function nextRound(summary, count) {
    const groups = summary.standings.filter((g) => g.pool)
    const stages = rounds.slice(2)
    let last = stages.findLastIndex((r) => summary.entries.some((m) => m.round === r))
    if (last === 2) throw Error('The final is already scheduled.')
    let ids = []
    if (last >= 0) {
      const prev = summary.entries.filter((m) => m.round === stages[last])
      ids = prev.map((m) => summary.played.find((r) => r.m === m)?.win)
      if (ids.some((x) => x == null))
        throw Error('Finish the round first. For ties, add the next fixture manually after the tie-break.')
    } else {
      if (!groups.length || groups.some((g) => g.list.length < count))
        throw Error('Check the group count and number of qualifiers.')
      for (const g of groups) {
        const inGroup = summary.entries.filter((m) => poolOf(m) === g.pool)
        const pairs = new Set(inGroup.map((m) => m.teams.slice().sort().join(':')))
        if (
          pairs.size !== (g.list.length * (g.list.length - 1)) / 2 ||
          inGroup.some((m) => !summary.played.some((x) => x.m === m))
        )
          throw Error('Complete every group fixture first.')
        if (
          g.list.slice(0, count).some((t, k) => g.list[k + 1]?.pts === t.pts && g.list[k + 1]?.nrr === t.nrr)
        )
          throw Error(
            'Teams are level on points and net run rate. Confirm the seeding and create knockouts manually.',
          )
      }
      if (groups.length === 1) ids = groups[0].list.slice(0, count).map((t) => t.id)
      else {
        if (groups.length % 2) throw Error('Use New match to seed an uneven bracket manually.')
        for (let j = 0; j < groups.length; j += 2)
          for (let k = 0; k < count; k++) ids.push(groups[j].list[k].id, groups[j + 1].list[count - k - 1].id)
      }
    }
    let round = { 2: 'Final', 4: 'Semifinal', 8: 'Quarterfinal' }[ids.length]
    if (!round || new Set(ids).size !== ids.length || (last >= 0 && stages[last + 1] !== round))
      throw Error('Choose 2, 4 or 8 distinct qualifiers, or create knockout matches manually.')
    if (groups.length === 1 && last < 0)
      ids = ids.slice(0, ids.length / 2).flatMap((x, j) => [x, ids.at(-1 - j)])
    return { round, pairs: Array.from({ length: ids.length / 2 }, (_, j) => ids.slice(j * 2, j * 2 + 2)) }
  }
  return { squad, teamCode, customSides, newTitle, rounds, fixtures, report, nextRound, alter, poolOf }
})(typeof module === 'undefined' ? { calc, rate, newInnings } : require('./engine'))
if (typeof module !== 'undefined') module.exports = Competition
