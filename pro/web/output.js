let live,
  delta = 0
const stream = new EventSource('/stream'),
  root = $('.canvas'),
  route = location.pathname.slice(1)
const update = () => paint(root, live, route, Date.now() + delta)
stream.onmessage = (e) => {
  live = JSON.parse(e.data)
  if (live) {
    delta = live.clock - Date.now()
    update()
  }
}
window.onresize = update
setInterval(() => {
  if (live && !live.idle) {
    const now = Date.now() + delta
    if (live.queue.length || live.until || live.sponsor || live.card === 'Countdown') {
      live.queue = live.queue.filter((e) => e.end > now)
      if (live.until && live.until <= now) {
        live.until = 0
        live.card = ''
        live.special = null
      }
      update()
    }
  }
}, 90)
