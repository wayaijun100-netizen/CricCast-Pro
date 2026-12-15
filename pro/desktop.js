const { app, BrowserWindow, dialog } = require('electron'),
  path = require('node:path')
let win
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    win?.restore()
    win?.focus()
  })
  app.whenReady().then(async () => {
    try {
      const url = await require('./server').start(app.getPath('userData'))
      win = new BrowserWindow({
        width: 1500,
        height: 950,
        minWidth: 1050,
        minHeight: 720,
        backgroundColor: '#090a10',
        title: 'CricCast Pro',
        webPreferences: {
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false,
          backgroundThrottling: false,
        },
      })
      win.removeMenu()
      win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
      win.webContents.on('will-navigate', (e) => e.preventDefault())
      win.maximize()
      await win.loadURL(url)
      win.on('close', (e) => {
        if (
          dialog.showMessageBoxSync(win, {
            type: 'question',
            message: 'Stop CricCast Pro and disconnect overlay outputs?',
            buttons: ['Keep running', 'Exit'],
            cancelId: 0,
          }) === 0
        )
          e.preventDefault()
      })
    } catch (e) {
      dialog.showErrorBox('Cannot open CricCast Pro', e.message)
      app.quit()
    }
  })
  app.on('window-all-closed', () => app.quit())
}
