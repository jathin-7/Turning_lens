import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const CURATED_DIR = path.join(ROOT_DIR, 'my-curated-images');
const PUBLIC_ROUNDS_DIR = path.join(ROOT_DIR, 'public', 'rounds');
const ROUNDS_DATA_PATH = path.join(ROOT_DIR, 'src', 'data', 'roundsData.js');

const SUPPORTED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.bmp', '.tiff']);

const TIERS = [
  { label: 'Tier 1: Obvious Glitches', timeLimit: 25, accent: '#0EA5E9' },
  { label: 'Tier 2: Lighting & Texture Flaws', timeLimit: 21, accent: '#38BDF8' },
  { label: 'Tier 3: Background & Reflection Traps', timeLimit: 18, accent: '#A855F7' },
  { label: 'Tier 4: Hyper-Real Synthetic', timeLimit: 15, accent: '#F59E0B' },
  { label: 'Tier 5: Turing Nightmare', timeLimit: 12, accent: '#F43F5E' },
];

function detectIsSynthetic(filename) {
  const lower = filename.toLowerCase();
  if (lower.includes('real')) return false;
  if (lower.includes('ai')) return true;
  throw new Error(
    `Cannot auto-detect AI vs Real from filename "${filename}". Include "ai" or "real" in the filename.`
  );
}

function detectIsHard(filename) {
  const lower = filename.toLowerCase();
  return (
    lower.includes('confus') ||
    lower.includes('confues') ||
    lower.includes('hard')
  );
}

function seededShuffle(items, seed = 42) {
  const arr = [...items];
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Interleave AI and Real images naturally so they don't cluster in an obvious block.
 */
function interleaveNaturally(aiItems, realItems) {
  const ai = seededShuffle(aiItems, 2026);
  const real = seededShuffle(realItems, 4096);
  const result = [];

  let aiIdx = 0;
  let realIdx = 0;
  // Alternate with slight natural variation so neither side forms long runs
  let preferAi = ai.length >= real.length;

  while (aiIdx < ai.length || realIdx < real.length) {
    if (preferAi && aiIdx < ai.length) {
      result.push(ai[aiIdx++]);
    } else if (!preferAi && realIdx < real.length) {
      result.push(real[realIdx++]);
    } else if (aiIdx < ai.length) {
      result.push(ai[aiIdx++]);
    } else if (realIdx < real.length) {
      result.push(real[realIdx++]);
    }

    // Flip preference normally; occasionally keep parity only if one pool is much larger
    const remainingAi = ai.length - aiIdx;
    const remainingReal = real.length - realIdx;
    if (remainingAi > remainingReal * 2) {
      preferAi = true;
    } else if (remainingReal > remainingAi * 2) {
      preferAi = false;
    } else {
      preferAi = !preferAi;
    }
  }

  return result;
}

function getTierMeta(index, total) {
  const bucket = Math.min(4, Math.floor((index * 5) / Math.max(1, total)));
  return TIERS[bucket];
}

async function main() {
  if (!fs.existsSync(CURATED_DIR)) {
    fs.mkdirSync(CURATED_DIR, { recursive: true });
    console.error(`Created empty ${CURATED_DIR}. Add images and re-run.`);
    process.exit(1);
  }

  const candidateFiles = fs
    .readdirSync(CURATED_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  const rawFiles = [];
  for (const name of candidateFiles) {
    const ext = path.extname(name).toLowerCase();
    if (SUPPORTED_EXTS.has(ext)) {
      rawFiles.push(name);
      continue;
    }
    if (!ext) {
      try {
        const meta = await sharp(path.join(CURATED_DIR, name)).metadata();
        if (meta?.format) {
          rawFiles.push(name);
        }
      } catch {
        // Not a supported image
      }
    }
  }

  if (rawFiles.length === 0) {
    console.error(`No supported images found in ${CURATED_DIR}.`);
    process.exit(1);
  }

  const aiItems = [];
  const realItems = [];

  for (const file of rawFiles) {
    const isSynthetic = detectIsSynthetic(file);
    const isHard = detectIsHard(file);
    const entry = { file, isSynthetic, isHard };
    if (isSynthetic) aiItems.push(entry);
    else realItems.push(entry);
  }

  const ordered = interleaveNaturally(aiItems, realItems);

  // Wipe existing files inside public/rounds/
  fs.mkdirSync(PUBLIC_ROUNDS_DIR, { recursive: true });
  for (const existing of fs.readdirSync(PUBLIC_ROUNDS_DIR)) {
    fs.rmSync(path.join(PUBLIC_ROUNDS_DIR, existing), { recursive: true, force: true });
  }

  const rounds = [];
  const assetVersion = Date.now().toString(36);

  for (let i = 0; i < ordered.length; i++) {
    const roundNumber = i + 1;
    const padded = String(roundNumber).padStart(2, '0');
    const item = ordered[i];
    const srcPath = path.join(CURATED_DIR, item.file);
    const destName = `${padded}.webp`;
    const destPath = path.join(PUBLIC_ROUNDS_DIR, destName);

    await sharp(srcPath)
      .rotate()
      .resize({ width: 1400, height: 1050, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, effort: 5 })
      .toFile(destPath);

    const tierMeta = getTierMeta(i, ordered.length);

    rounds.push({
      id: roundNumber,
      sourceFile: item.file,
      tier: tierMeta.label,
      imageUrl: `/rounds/${destName}?v=${assetVersion}`,
      isSynthetic: item.isSynthetic,
      isHard: item.isHard,
      timeLimit: tierMeta.timeLimit,
      title: `Exhibit ${padded}`,
      explanation: item.isSynthetic
        ? 'AI-generated image — inspect fine textures, lighting direction, and background details. Open ?dev=true to pinpoint exact flaw beacons and customize this note.'
        : 'Authentic real-world photograph — consistent shadows, natural surface texture, and genuine optical detail.',
      beacons: item.isSynthetic
        ? [{ x: 50, y: 50, label: 'Key Flaw' }]
        : [{ x: 50, y: 50, label: 'Real Detail' }],
    });
  }

  const formattedEntries = rounds
    .map((r) => {
      const { sourceFile, ...cleanRound } = r;
      const beaconsStr = cleanRound.beacons
        .map((b) => `{ x: ${b.x}, y: ${b.y}, label: ${JSON.stringify(b.label)} }`)
        .join(', ');
      return `  // Source: ${sourceFile}
  {
    id: ${cleanRound.id},
    tier: ${JSON.stringify(cleanRound.tier)},
    imageUrl: ${JSON.stringify(cleanRound.imageUrl)},
    isSynthetic: ${cleanRound.isSynthetic},
    isHard: ${cleanRound.isHard},
    timeLimit: ${cleanRound.timeLimit},
    title: ${JSON.stringify(cleanRound.title)},
    explanation: ${JSON.stringify(cleanRound.explanation)},
    beacons: [${beaconsStr}],
  }`;
    })
    .join(',\n');

  const fileContent = `/**
 * ============================================================================
 * TURING LENS — CURATED ROUNDS DATA ENGINE (AUTO-GENERATED)
 * ============================================================================
 * Generated by: node scripts/syncCustomRounds.mjs
 * Total Rounds: ${rounds.length} (${aiItems.length} AI, ${realItems.length} Real)
 *
 * HOW TO EDIT BEACONS & EXPLANATIONS:
 * - Run the app with ?dev=true (or press Ctrl+Shift+D) to click directly on
 *   each image, edit title/explanation, and click "COPY roundsData.js".
 * - Or add more images to my-curated-images/ and run:
 *     node scripts/syncCustomRounds.mjs
 * ============================================================================
 */

export const TIER_CONFIG = {
  1: { label: 'Tier 1: Obvious Glitches', accent: '#0EA5E9' },
  2: { label: 'Tier 2: Lighting & Texture Flaws', accent: '#38BDF8' },
  3: { label: 'Tier 3: Background & Reflection Traps', accent: '#A855F7' },
  4: { label: 'Tier 4: Hyper-Real Synthetic', accent: '#F59E0B' },
  5: { label: 'Tier 5: Turing Nightmare', accent: '#F43F5E' },
};

export const roundsData = [
${formattedEntries}
];

export default roundsData;
`;

  fs.writeFileSync(ROUNDS_DATA_PATH, fileContent, 'utf8');
  console.log(
    `Synced ${rounds.length} curated rounds (${aiItems.length} AI, ${realItems.length} Real) -> public/rounds/ & src/data/roundsData.js`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
