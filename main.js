const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path");
const { spawn } = require("child_process");

let mainWindow;
let serverProcess;
const PORT = 3000;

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
    },
    icon: path.join(__dirname, "public", "icon.png"),
  });

  mainWindow.loadURL(`http://localhost:${PORT}`);

  if (process.env.DEBUG) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function startServer() {
  return new Promise((resolve, reject) => {
    serverProcess = spawn(
      process.execPath,
      [path.join(__dirname, "server.js")],
      {
        env: { ...process.env, ELECTRON_SERVER: "true" },
        stdio: "pipe",
      },
    );

    serverProcess.stdout.on("data", (data) => {
      console.log(`Server: ${data}`);
      if (
        data.toString().includes(`Server running at http://localhost:${PORT}`)
      ) {
        resolve();
      }
    });

    serverProcess.stderr.on("data", (data) => {
      console.error(`Server error: ${data}`);
    });

    serverProcess.on("error", (err) => {
      reject(err);
    });

    setTimeout(() => {
      if (serverProcess && !serverProcess.killed) {
        reject(new Error("Server startup timeout"));
      }
    }, 10000);
  });
}

function killServer() {
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
}

app.whenReady().then(async () => {
  try {
    await startServer();
    createWindow();
  } catch (err) {
    console.error("Failed to start server:", err);
    app.quit();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    killServer();
    app.quit();
  }
});

app.on("activate", () => {
  if (mainWindow === null) {
    createWindow();
  }
});

app.on("before-quit", () => {
  killServer();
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
