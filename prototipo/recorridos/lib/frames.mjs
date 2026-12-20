// Cuts a walkthrough video into frames with the system ffmpeg: one frame every 2 s, 720 px wide,
// rotation applied (same command as scripts/extraer-frames.sh). Frame tNNN.jpg is at second 2*(NNN-1).
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";

export const FRAME_STEP_S = 2;
const FRAME_RE = /^t(\d{3})\.jpg$/;
const POLL_MS = 120;

const MISSING_FFMPEG = "No encuentro ffmpeg en este computador. Instálalo con «brew install ffmpeg» y vuelve a subir el video.";

export const frameTime = (file) => (Number(file.match(FRAME_RE)[1]) - 1) * FRAME_STEP_S;

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args);
    let out = "", err = "";
    proc.stdout.on("data", (d) => (out += d));
    proc.stderr.on("data", (d) => (err += d));
    proc.on("error", (e) => reject(e.code === "ENOENT" ? new Error(MISSING_FFMPEG) : e));
    proc.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`${cmd} no pudo leer el video: ${err.trim().split("\n").pop()}`))));
  });
}

/** Expected number of frames, from the video duration (ffprobe). */
export async function expectedFrames(videoPath) {
  const out = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", videoPath]);
  const seconds = Number(out.trim());
  if (!Number.isFinite(seconds)) throw new Error("ffprobe no pudo leer la duración del video.");
  return Math.round(seconds / FRAME_STEP_S);
}

export async function validateVideo(videoPath) {
  const stream = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_type", "-of", "csv=p=0", videoPath]);
  if (stream.trim() !== "video") throw new Error("El archivo no contiene un video.");
  await expectedFrames(videoPath);
}

/**
 * Extracts frames into outDir and calls onFrame({t, file}, total) for each frame as soon as ffmpeg has
 * finished writing it (the image2 muxer closes tNNN before it opens tNNN+1).
 * The total is an estimate until ffmpeg closes. The last callback always has the exact count.
 */
export async function extractFrames(videoPath, outDir, { onFrame = () => {} } = {}) {
  await fs.mkdir(outDir, { recursive: true });
  const estimate = await expectedFrames(videoPath);
  const frames = [];
  let done = false;
  let failure = null;

  const proc = spawn("ffmpeg", ["-v", "error", "-y", "-i", videoPath, "-vf", `fps=1/${FRAME_STEP_S},scale=720:-2`, "-q:v", "4", path.join(outDir, "t%03d.jpg")]);
  let stderr = "";
  proc.stderr.on("data", (d) => (stderr += d));
  const finished = new Promise((resolve) => {
    proc.on("error", (e) => { failure = e.code === "ENOENT" ? new Error(MISSING_FFMPEG) : e; done = true; resolve(); });
    proc.on("close", (code) => {
      if (code !== 0 && !failure) failure = new Error(`ffmpeg no pudo cortar el video: ${stderr.trim().split("\n").pop() || `código ${code}`}`);
      done = true;
      resolve();
    });
  });

  const flush = async () => {
    const closed = done;
    const names = (await fs.readdir(outDir)).filter((n) => FRAME_RE.test(n)).sort();
    // While ffmpeg runs, the newest file may still be open; it is complete once a later one exists.
    const total = closed ? names.length : Math.max(estimate, names.length);
    const ready = closed ? names : names.slice(0, -1);
    for (const file of ready.slice(frames.length)) {
      const frame = { t: frameTime(file), file };
      frames.push(frame);
      await onFrame(frame, total);
    }
  };

  while (!done) {
    await Promise.race([finished, new Promise((r) => setTimeout(r, POLL_MS))]);
    if (!failure) await flush();
  }
  if (failure) throw failure;
  await flush();
  if (!frames.length) throw new Error("ffmpeg no sacó ningún cuadro del video.");
  return frames;
}
