let worker: Worker | null = null;
let nextId = 1;

export type Progress = (message: string) => void;

function getWorker(): Worker {
  if (!worker) worker = new Worker(new URL("./tts.worker.ts", import.meta.url), { type: "module" });
  return worker;
}

/** Generate speech locally in the browser. The first call downloads the model (~90 MB, then cached). */
export function synthesizeInBrowser(text: string, voice: string, speed: number, onProgress?: Progress): Promise<Blob> {
  const w = getWorker();
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const onMessage = (e: MessageEvent) => {
      const m = e.data;
      if (m.type === "progress") {
        if (m.status === "progress" && typeof m.progress === "number")
          onProgress?.(`Downloading voice model… ${Math.round(m.progress)}% (first time only)`);
      } else if (m.id === id && m.type === "chunk") {
        onProgress?.("Generating audio…");
      } else if (m.id === id && m.type === "done") {
        w.removeEventListener("message", onMessage);
        resolve(m.blob);
      } else if (m.id === id && m.type === "error") {
        w.removeEventListener("message", onMessage);
        reject(new Error(m.message));
      }
    };
    w.addEventListener("message", onMessage);
    w.postMessage({ id, text, voice, speed });
  });
}
