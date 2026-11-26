#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const OUT_PATH = path.resolve(process.cwd(), 'public/worlds/throne-poster.webp');
const PORT = 3099;

async function waitForServer(url) {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // ignore until ready
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  const nextBin = path.resolve(process.cwd(), 'node_modules/next/dist/bin/next');
  const srv = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
    stdio: 'ignore',
    windowsHide: true,
  });

  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    const browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
    });
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });

    await page.addInitScript(() => {
      window.localStorage.setItem('sinverse_quality_tier', 'medium');
    });

    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('canvas', { timeout: 15000 });
    await page.waitForTimeout(1600);

    // Temporarily hide DOM hero/nav text cleanly while keeping [data-testid="world-canvas-container"] canvas visible
    await page.addStyleTag({
      content: 'header, footer, aside, main .relative.z-10, [data-testid="world-canvas-container"] > div:last-child { visibility: hidden !important; }',
    });
    await page.waitForTimeout(250);

    const pngBuffer = await page.screenshot({ type: 'png' });

    const pngBase64 = pngBuffer.toString('base64');
    const dataUrl = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      const off = document.createElement('canvas');
      off.width = 960;
      off.height = 540;
      const ctx = off.getContext('2d');
      ctx.fillStyle = '#07120e';
      ctx.fillRect(0, 0, 960, 540);
      ctx.drawImage(img, 0, 0, 960, 540);
      return off.toDataURL('image/webp', 0.85);
    }, pngBase64);

    const base64 = dataUrl.replace(/^data:image\/webp;base64,/, '');
    const buffer = Buffer.from(base64, 'base64');
    fs.writeFileSync(OUT_PATH, buffer);
    console.log(`Captured hero WebP poster: ${OUT_PATH} (${buffer.length} bytes)`);
    await browser.close();
  } finally {
    srv.kill('SIGKILL');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
