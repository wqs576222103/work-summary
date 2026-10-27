const { contextBridge, ipcRenderer } = require("electron");

// The API server runs on a random port; main.js passes it via additionalArguments
const portArg = process.argv.find((a) => a.startsWith("--server-port="));
const apiBase = portArg ? `http://127.0.0.1:${portArg.split("=")[1]}` : "";

contextBridge.exposeInMainWorld("electronAPI", {
  apiBase,
  selectDirectory: () => ipcRenderer.invoke("select-directory"),
  getAppVersion: () => ipcRenderer.invoke("get-app-version"),
});
