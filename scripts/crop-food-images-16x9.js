const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const root = path.join(__dirname, "..", "public", "food-images");
const sourceDir = path.join(root, "commercial-free");
const backupDir = path.join(root, "commercial-free-original-backup");

const SOURCE_SIZE = 800;
const TARGET_WIDTH = 800;
const TARGET_HEIGHT = 450;
const CENTERED_CROP_TOP = (SOURCE_SIZE - TARGET_HEIGHT) / 2;
const TOP_BIASED_CROP_TOP = SOURCE_SIZE - TARGET_HEIGHT;
const BOTTOM_BIASED_CROP_TOP = 0;

function listJpegs(dir) {
  return fs
    .readdirSync(dir)
    .filter((name) => /\.jpe?g$/i.test(name))
    .sort();
}

async function readSizes(dir, names) {
  return Promise.all(
    names.map(async (name) => {
      const meta = await sharp(path.join(dir, name)).metadata();
      return { width: meta.width, height: meta.height };
    }),
  );
}

function parseArgs(argv) {
  const topBias = argv.includes("--top");
  const bottomBias = argv.includes("--bottom");
  const offsetFlag = argv.indexOf("--offset");
  const offset =
    offsetFlag === -1 ? null : Number.parseInt(argv[offsetFlag + 1], 10);
  const files = argv.filter((arg) => /\.jpe?g$/i.test(arg));
  return { topBias, bottomBias, offset, files };
}

async function main() {
  const { topBias, bottomBias, offset, files: requestedFiles } = parseArgs(
    process.argv.slice(2),
  );
  const biasCount = [topBias, bottomBias, offset !== null].filter(Boolean).length;
  if (biasCount > 1) {
    console.error("Pass only one of --top, --bottom, or --offset.");
    process.exitCode = 1;
    return;
  }
  if (
    offset !== null &&
    (!Number.isInteger(offset) || offset < 0 || offset > TOP_BIASED_CROP_TOP)
  ) {
    console.error(`--offset must be an integer from 0 to ${TOP_BIASED_CROP_TOP}.`);
    process.exitCode = 1;
    return;
  }

  const cropTop =
    offset !== null
      ? offset
      : topBias
        ? TOP_BIASED_CROP_TOP
        : bottomBias
          ? BOTTOM_BIASED_CROP_TOP
          : CENTERED_CROP_TOP;
  const fromBackup = topBias || bottomBias || offset !== null;
  const inputDir = fromBackup ? backupDir : sourceDir;

  if (fromBackup && !fs.existsSync(backupDir)) {
    console.error(
      "public/food-images/commercial-free-original-backup is missing. --top, --bottom, and --offset read the original 800x800 files from that folder, so nothing was changed.",
    );
    process.exitCode = 1;
    return;
  }

  if (!fromBackup) {
    const sizes = await readSizes(sourceDir, listJpegs(sourceDir));
    const alreadyCropped =
      sizes.length > 0 &&
      sizes.every(
        (item) => item.width === TARGET_WIDTH && item.height === TARGET_HEIGHT,
      );
    if (alreadyCropped) {
      console.log(
        "Images in commercial-free are already 800x450. Leaving them unchanged and not creating a backup.",
      );
      return;
    }
    if (!fs.existsSync(backupDir)) {
      const allOriginal =
        sizes.length > 0 &&
        sizes.every(
          (item) => item.width === SOURCE_SIZE && item.height === SOURCE_SIZE,
        );
      if (!allOriginal) {
        console.error(
          "Refusing to back up commercial-free because those images are not all 800x800 originals.",
        );
        process.exitCode = 1;
        return;
      }
      fs.cpSync(sourceDir, backupDir, { recursive: true });
      console.log(
        `Backed up originals to ${path.relative(process.cwd(), backupDir)}`,
      );
    } else {
      console.log(
        `Backup already exists at ${path.relative(process.cwd(), backupDir)}; left it untouched`,
      );
    }
  } else {
    console.log(
      `Backup already exists at ${path.relative(process.cwd(), backupDir)}; left it untouched`,
    );
  }

  if (fromBackup && requestedFiles.length === 0) {
    const flag =
      offset !== null ? "--offset" : topBias ? "--top" : "--bottom";
    console.error(`Pass at least one image filename with ${flag}.`);
    process.exitCode = 1;
    return;
  }

  const files =
    requestedFiles.length > 0
      ? requestedFiles
      : fs
          .readdirSync(inputDir)
          .filter((name) => /\.jpe?g$/i.test(name))
          .sort();

  const trimmedFromBottom = SOURCE_SIZE - cropTop - TARGET_HEIGHT;
  console.log(
    offset !== null
      ? `Offset crop: window y=${cropTop} to y=${cropTop + TARGET_HEIGHT} (${TARGET_WIDTH}x${TARGET_HEIGHT})`
      : topBias
        ? `Top-biased crop: discard the top ${cropTop}px and keep the bottom ${TARGET_HEIGHT}px`
        : bottomBias
          ? `Bottom-biased crop: keep the top ${TARGET_HEIGHT}px and discard the bottom ${trimmedFromBottom}px`
          : `Centered crop: discard ${cropTop}px from the top and bottom`,
  );

  let converted = 0;
  const failures = [];

  for (const name of files) {
    const inputPath = path.join(inputDir, name);
    const outputPath = path.join(sourceDir, name);
    try {
      const meta = await sharp(inputPath).metadata();
      if (meta.width !== SOURCE_SIZE || meta.height !== SOURCE_SIZE) {
        failures.push(
          `${name}: expected ${SOURCE_SIZE}x${SOURCE_SIZE}, found ${meta.width}x${meta.height}`,
        );
        continue;
      }

      const buffer = await sharp(inputPath)
        .extract({
          left: 0,
          top: cropTop,
          width: TARGET_WIDTH,
          height: TARGET_HEIGHT,
        })
        .jpeg({ quality: 95 })
        .toBuffer();

      const output = await sharp(buffer).metadata();
      if (output.width !== TARGET_WIDTH || output.height !== TARGET_HEIGHT) {
        failures.push(
          `${name}: output was ${output.width}x${output.height}`,
        );
        continue;
      }

      fs.writeFileSync(outputPath, buffer);
      converted += 1;
    } catch (error) {
      failures.push(`${name}: ${error.message}`);
    }
  }

  console.log(`Converted ${converted} of ${files.length}`);
  if (failures.length > 0) {
    console.log("Failures:");
    for (const failure of failures) {
      console.log(`  ${failure}`);
    }
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
