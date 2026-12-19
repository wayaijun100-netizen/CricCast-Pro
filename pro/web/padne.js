const padneEvent = {
  id: 2332674,
  title: 'STAR OF PADNE ARTS&SPORTS CLUB THANVEER ALI MEMORIAL CRICKET TOURNAMENT',
  source:
    'https://cricheroes.com/tournament/2332674/star-of-padne-arts&sports-club-thanveer-ali-memorial-cricket-tournament/matches/live-matches',
  dates: '18–20 December 2026',
  venue: 'Padne, Kannur (Kerala)',
  ball: 'Tennis',
  teams: [
    {
      id: 15418483,
      name: 'SPU PAYYANUR',
      code: 'SPU',
      players: [
        'Adam Kutty',
        'Afzal Ashref',
        'Ajith K A',
        'FASIL K',
        'Hari',
        'JOMON J K',
        'Sandheep_77',
        'Shan',
        'Sreerag 36',
        'Sumith (S16)',
      ],
    },
    {
      id: 15418487,
      name: 'ELEVEN STAR PADNE',
      code: 'ESP',
      players: [
        'Ani',
        'Biju. B5',
        'Kuttayi',
        'Nisar',
        'SHAJIR RAMANTHALI',
        'Shameem',
        'Shamseer-chinju',
        'Vishnu Prabha',
        'Younus',
        'Yousuf V',
      ],
    },
    {
      id: 15418489,
      name: 'TOWN MADAKKARA',
      code: 'TMD',
      players: [
        'HASHIM VASC',
        'Ismu',
        'Jenu janardhanan',
        'Murshi Thekkil',
        'NIBRAZ CHEMBARIKKA',
        'Nihal Hussain.Uk',
        'Nithish balan',
        'SIDHU KIWIS',
        'Yassar Arafath',
      ],
    },
    {
      id: 15418494,
      name: 'MAGIC LINE HOP PADNE',
      code: 'MLH',
      players: [
        'Afridi Attingal',
        'Akhil44',
        'Amal Jikku',
        'Amal Kannan',
        'Anoop Twins',
        'RAHUL PALAKKAD',
        'Vijoy Jesus',
        'Vineesh',
      ],
    },
    {
      id: 15418500,
      name: 'AMBER STAR OF PADNE',
      code: 'ASP',
      players: [
        'ABHI',
        'Areesh',
        'Harish Mangalore',
        'Jadeer',
        'KROOZO',
        'Manu',
        'Salman Tiger',
        'Sathar Keeran',
        'Sreejith Pakru',
      ],
    },
    {
      id: 15418508,
      name: 'STRIKERS UDINOOR',
      code: 'SUD',
      players: [
        'Ashfak Wass',
        'Chandhu',
        'Nisar Muhammed',
        'Nithin',
        'Sarath K. K',
        'Sarath Unni',
        'Sudheesh Marankavil',
        'VigneshChandu',
      ],
    },
    {
      id: 15418517,
      name: 'UNIVERSAL PADNE',
      code: 'UPD',
      players: ['Razik Pc', 'RAZIQUE PADNE'],
    },
  ],
  matches: [
    {
      id: 29022912,
      a: 15418487,
      b: 15418483,
      overs: 6,
      round: 'League Matches',
      status: 'live',
      toss: 'SPU PAYYANUR won the toss and elected to field',
      url: 'https://cricheroes.com/scorecard/29022912/star-of-padne-arts&sports-club-thanveer-ali-memorial-cricket-tournament-/eleven-star-padne-vs-spu-payyanur/live',
    },
    {
      id: 29022925,
      a: 15418494,
      b: 15418489,
      overs: 6,
      round: 'League Matches',
      status: 'upcoming',
      toss: '',
      url: 'https://cricheroes.com/scorecard/29022925/star-of-padne-arts&sports-club-thanveer-ali-memorial-cricket-tournament-/magic-line-hop-padne-vs-town-madakkara/upcoming',
    },
    {
      id: 29022944,
      a: 15418508,
      b: 15418500,
      overs: 6,
      round: 'League Matches',
      status: 'upcoming',
      toss: '',
      url: 'https://cricheroes.com/scorecard/29022944/star-of-padne-arts&sports-club-thanveer-ali-memorial-cricket-tournament-/strikers-udinoor-vs-amber-star-of-padne/upcoming',
    },
    {
      id: 29022984,
      a: 15418489,
      b: 15418487,
      overs: 6,
      round: 'League Matches',
      status: 'upcoming',
      toss: '',
      url: 'https://cricheroes.com/scorecard/29022984/star-of-padne-arts&sports-club-thanveer-ali-memorial-cricket-tournament-/town-madakkara-vs-eleven-star-padne/upcoming',
    },
    {
      id: 29022962,
      a: 15418517,
      b: 15418483,
      overs: 6,
      round: 'League Matches',
      status: 'upcoming',
      toss: '',
      url: 'https://cricheroes.com/scorecard/29022962/star-of-padne-arts&sports-club-thanveer-ali-memorial-cricket-tournament-/universal-padne-vs-spu-payyanur/upcoming',
    },
  ],
}
// Published tournament snapshot. No start times or score estimates are imported.
function addPadne(d, competition, cups) {
  const id = 'padne-2332674'
  const existing = d.cups.find((c) => c.id === id)
  if (existing) return existing
  const title = 'Star of Padne · Thanveer Ali Memorial Cup'
  if ([...d.cups, ...d.matches].some((m) => m.title.toLowerCase() === title.toLowerCase()))
    throw Error(
      'A tournament with this name already exists. Rename it first to keep both schedules separate.',
    )
  const cup = {
    id,
    title,
    sourceTitle: padneEvent.title,
    type: 'manual',
    draw: [[]],
    withdrawn: [],
    rounds: [],
    venue: padneEvent.venue,
    capacity: 16,
    overs: 6,
    pp: 0,
    bpo: 6,
    limit: 0,
    free: true,
    nb: 1,
    wide: 1,
    points: 2,
    tie: 1,
    qualify: 2,
  }
  const ids = new Map()
  const squads = padneEvent.teams.map(({ name, code, players, id: sourceId }, i) => {
    const key = d.teams.length + i
    ids.set(sourceId, key)
    cup.draw[0].push(key)
    return {
      name,
      code,
      cupId: id,
      sourceId,
      color: ['#0877cf', '#742cea', '#c33832', '#008780', '#ce7419', '#1247b0', '#166450'][i],
      players: competition.squad(players.join('\n'), players.length === 2 ? 11 : players.length),
    }
  })
  const matches = padneEvent.matches.map((item, i) => {
    const pair = [ids.get(item.a), ids.get(item.b)]
    if (pair.some((k) => k == null)) throw Error('Missing team in Padne fixture list.')
    const m = cups.fixture(cup, pair, 'League', 'League · Match ' + (i + 1))
    m.sourceId = item.id
    if (item.id === 29022912) {
      m.toss = 1
      m.choice = 'Bowl'
    }
    return m
  })
  d.teams.push(...squads)
  d.matches.push(...matches)
  d.cups.push(cup)
  return cup
}
function padneStart(d, view, competition, cups) {
  const known = d.cups.some((c) => c.id === 'padne-2332674')
  const event = addPadne(d, competition, cups)
  const active = d.matches[d.active]
  if (event.archived || view?.editor || (active && !active.demo) || (known && view?.page)) return view
  return { page: 'Tournaments', hubId: event.id, hubTab: 'Fixtures' }
}
function heroId(input) {
  const value = String(input).trim()
  if (/^\d{5,12}$/.test(value)) return value
  return value.match(/^https:\/\/webticker\.cricheroes\.com\/modern-edge\/(\d{5,12})\/?(?:[?#].*)?$/i)?.[1]
}
if (typeof module !== 'undefined') module.exports = { padneEvent, addPadne, padneStart, heroId }
