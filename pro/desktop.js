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
      let exiting = false,
        waiting = false
      win.on('close', async (e) => {
        if (exiting) return
        e.preventDefault()
        if (waiting) return
        waiting = true
        try {
          if (await win.webContents.executeJavaScript('prepareClose()')) exiting = true
        } catch {
          const result = await dialog.showMessageBox(win, {
            type: 'warning',
            message: 'Unable to save the workspace. Exit without saving recent changes?',
            buttons: ['Keep running', 'Exit without saving'],
            cancelId: 0,
            defaultId: 0,
          })
          exiting = result.response === 1
        } finally {
          waiting = false
          if (exiting) win.close()
          else win.webContents.focus()
        }
      })
    } catch (e) {
      dialog.showErrorBox('Cannot open CricCast Pro', e.message)
      app.quit()
    }
  })
  app.on('window-all-closed', () => app.quit())
}
