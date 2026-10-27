const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path");

let mainWindow;
let httpServer;
let serverPort;

// Prevent two instances from fighting over port 16888
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      // Pass the dynamic API port to the preload script
      additionalArguments: [`--server-port=${serverPort}`],
    },
    icon: path.join(__dirname, "public", "icon.png"),
  });

  // Load via file:// so the origin stays stable across launches,
  // otherwise localStorage (input history/cache) is lost on every random port
  mainWindow.loadFile(path.join(__dirname, "public", "index.html"));

  if (process.env.DEBUG) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function startServer() {
  return new Promise((resolve, reject) => {
    const serverApp = require("./server");
    // Port 0 = let the OS pick a free port, avoiding conflicts entirely
    httpServer = serverApp.listen(0, "127.0.0.1", () => {
      serverPort = httpServer.address().port;
      console.log(
        `Server running at http://localhost:${serverPort} (Electron mode)`,
      );
      resolve();
    });
    httpServer.on("error", reject);
  });
}

app.whenReady().then(async () => {
  try {
    await startServer();
    createWindow();
  } catch (err) {
    console.error("Failed to start server:", err);
    dialog.showErrorBox("启动失败", `无法启动本地服务：\n${err.message}`);
    app.quit();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (mainWindow === null) {
    createWindow();
  }
});

app.on("before-quit", () => {
  if (httpServer) {
    httpServer.close();
    httpServer = null;
  }
});

ipcMain.handle("select-directory", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openDirectory"],
  });
  return result.filePaths;
});

ipcMain.handle("get-app-version", () => {
  return app.getVersion();
});
