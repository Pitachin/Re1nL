const runtimeUrl = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
const sourceFiles = ["吵架.py", "记账.py", "web_adapter.py"];
let ready;

async function loadPython() {
  importScripts(runtimeUrl + "pyodide.js");
  const interpreter = await loadPyodide({indexURL: runtimeUrl});
  interpreter.FS.mkdir("/experiments");
  await Promise.all(sourceFiles.map(async (name) => {
    const file = new URL("source/" + encodeURIComponent(name), self.location.href);
    file.search = self.location.search;
    const response = await fetch(file);
    if (!response.ok) {
      throw new Error("Could not load " + name);
    }
    interpreter.FS.writeFile("/experiments/" + name, await response.text());
  }));
  interpreter.runPython("import sys\nsys.path.insert(0, '/experiments')\nfrom web_adapter import run_json");
  return interpreter;
}

self.onmessage = async ({data}) => {
  try {
    ready ??= loadPython();
    const interpreter = await ready;
    self.postMessage({state: "running"});
    const run = interpreter.globals.get("run_json");
    try {
      self.postMessage({state: "done", result: JSON.parse(run(JSON.stringify(data)))});
    } finally {
      run.destroy();
    }
  } catch (error) {
    ready = undefined;
    self.postMessage({state: "error", message: String(error)});
  }
};
