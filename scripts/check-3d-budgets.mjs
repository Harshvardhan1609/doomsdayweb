#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const WORLDS_DIR = path.resolve(process.cwd(), 'public/worlds');
const MANIFEST_PATH = path.join(WORLDS_DIR, 'asset-manifest.json');

if (!fs.existsSync(MANIFEST_PATH)) {
  console.error('FAIL: Missing public/worlds/asset-manifest.json');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const {
  initialMobileMaxBytes = 3 * 1024 * 1024,
  initialDesktopMaxBytes = 6 * 1024 * 1024,
  posterMaxBytes = 250 * 1024,
  maxTextureDimMobile = 1024,
  maxTextureDimDesktop = 2048,
} = manifest.budgets ?? {};

const manifestFiles = new Set((manifest.assets ?? []).map((a) => a.file));
const diskFiles = fs.readdirSync(WORLDS_DIR).filter((f) => f !== 'asset-manifest.json');

const errors = [];
let initialMobileBytes = 0;
let initialDesktopBytes = 0;

for (const file of diskFiles) {
  if (!manifestFiles.has(file)) {
    errors.push(`Unregistered file in public/worlds/: ${file} (must appear in asset-manifest.json with source, licence, author).`);
  }
}

for (const asset of manifest.assets ?? []) {
  const fullPath = path.join(WORLDS_DIR, asset.file);
  if (!fs.existsSync(fullPath)) {
    errors.push(`Manifest entry "${asset.id}" references missing file: ${asset.file}`);
    continue;
  }

  for (const required of ['id', 'source', 'licence', 'author', 'approvalStatus', 'fallback']) {
    if (!asset[required]) {
      errors.push(`Manifest entry "${asset.id}" is missing required field "${required}".`);
    }
  }

  const stat = fs.statSync(fullPath);
  const sizeBytes = stat.size;

  if (asset.isHeroPoster && sizeBytes > posterMaxBytes) {
    errors.push(`Hero poster "${asset.file}" is ${sizeBytes} bytes, exceeding ${posterMaxBytes} byte limit.`);
  }

  const dims = asset.textureDims ?? { width: 0, height: 0 };
  const maxDim = Math.max(dims.width ?? 0, dims.height ?? 0);
  if (asset.tier === 'mobile' && maxDim > maxTextureDimMobile) {
    errors.push(`Mobile texture "${asset.file}" dim ${maxDim}px exceeds ${maxTextureDimMobile}px cap.`);
  }
  if (maxDim > maxTextureDimDesktop) {
    errors.push(`Asset "${asset.file}" dim ${maxDim}px exceeds ${maxTextureDimDesktop}px desktop cap.`);
  }

  if (asset.initialPayload !== false) {
    if (asset.tier !== 'desktop-only') initialMobileBytes += sizeBytes;
    initialDesktopBytes += sizeBytes;
  }
}

if (initialMobileBytes > initialMobileMaxBytes) {
  errors.push(`Initial mobile 3D payload ${initialMobileBytes} bytes exceeds 3 MB (${initialMobileMaxBytes} bytes) budget.`);
}

if (initialDesktopBytes > initialDesktopMaxBytes) {
  errors.push(`Initial desktop 3D payload ${initialDesktopBytes} bytes exceeds 6 MB (${initialDesktopMaxBytes} bytes) budget.`);
}

if (errors.length > 0) {
  console.error('3D Asset Budget Check FAILED:\n' + errors.map((e) => ` - ${e}`).join('\n'));
  process.exit(1);
}

console.log(
  `3D Asset Budget OK: ${(manifest.assets ?? []).length} asset(s) verified | Initial payload: mobile ${initialMobileBytes} B / ${(initialMobileMaxBytes / 1048576).toFixed(1)} MB, desktop ${initialDesktopBytes} B / ${(initialDesktopMaxBytes / 1048576).toFixed(1)} MB.`,
);
