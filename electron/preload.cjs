const { contextBridge, ipcRenderer } = require("electron");

const api = {
  getMonthSummary: (month) => ipcRenderer.invoke("salary:getMonthSummary", month),
  getDayRecords: (date) => ipcRenderer.invoke("salary:getDayRecords", date),
  createRecord: (input) => ipcRenderer.invoke("salary:createRecord", input),
  updateRecord: (id, input) => ipcRenderer.invoke("salary:updateRecord", id, input),
  deleteRecord: (id) => ipcRenderer.invoke("salary:deleteRecord", id),
  exportMonthCsv: (month) => ipcRenderer.invoke("salary:exportMonthCsv", month),
  importCsv: () => ipcRenderer.invoke("salary:importCsv")
};

contextBridge.exposeInMainWorld("salaryApi", Object.freeze(api));
