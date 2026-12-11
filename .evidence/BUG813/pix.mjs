// BUG813: sample pixel colors from a PNG via a browser 2D canvas (no image libs).
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const CHROME = "C:/Users/rajib/AppData/Local/Google/Chrome/Application/chrome.exe";
const [file, ptsRaw] = process.argv.slice(2);
const pts = ptsRaw.split(";").map((s) => s.split(",").map(Number));
const dataUrl = "data:image/png;base64," + readFileSync(file).toString("base64");
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
const p = await browser.newPage();
await p.goto("about:blank");
const out = await p.evaluate(async ({ file, pts }) => {
  const img = new Image();
  img.src = file;
  await img.decode();
  const cv = document.createElement("canvas");
  cv.width = img.width; cv.height = img.height;
  const g = cv.getContext("2d");
  g.drawImage(img, 0, 0);
  return pts.map(([x, y]) => {
    const d = g.getImageData(x, y, 1, 1).data;
    return `${x},${y} = rgb(${d[0]},${d[1]},${d[2]})`;
  });
}, { file: dataUrl, pts });
console.log(out.join("\n"));
await browser.close();