#!/usr/bin/env node
/**
 * 博客封面图优化脚本
 *
 * 用法：
 *   pnpm optimize:covers                        # 扫描 content/blogs 下所有文章的 cover 并优化
 *   pnpm optimize:covers <url或本地路径> [...]  # 只优化指定图片（不修改文章 frontmatter）
 *   pnpm optimize:covers --quality 75 --max-width 1440 --force
 *
 * 输出（默认写入 public/covers/）：
 *   <slug>.webp  网页展示用（默认宽度 ≤ 1600px，质量 80，保留比例）
 *   <slug>.jpg   社交分享 og:image 专用（1200×630，兼容不支持 WebP 的抓取器）
 *
 * 当封面来自文章 frontmatter 时，会自动把 cover 改为 /covers/<slug>.webp，
 * 并在 .cache/covers/manifest.json 记录原始图床地址，方便后续换参数重新压缩。
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import sharp from 'sharp';

const ROOT = process.cwd();
const BLOG_DIR = path.join(ROOT, 'content/blogs');
const PUBLIC_DIR = path.join(ROOT, 'public');
const OUT_DIR = path.join(PUBLIC_DIR, 'covers');
const CACHE_DIR = path.join(ROOT, '.cache/covers');
const MANIFEST_PATH = path.join(CACHE_DIR, 'manifest.json');

const args = process.argv.slice(2);
const options = {
  quality: 80,
  maxWidth: 1600,
  ogQuality: 82,
  og: true,
  force: false,
  dryRun: false,
  name: undefined,
  inputs: [],
};

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--quality') options.quality = Number(args[++i]);
  else if (arg === '--max-width') options.maxWidth = Number(args[++i]);
  else if (arg === '--og-quality') options.ogQuality = Number(args[++i]);
  else if (arg === '--no-og') options.og = false;
  else if (arg === '--force') options.force = true;
  else if (arg === '--dry-run') options.dryRun = true;
  else if (arg === '--name') options.name = args[++i];
  else if (arg === '--help' || arg === '-h') {
    console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0].replace(/^\/\*\*?/, ''));
    process.exit(0);
  } else if (arg.startsWith('-')) {
    throw new Error(`未知参数：${arg}（可用 --help 查看用法）`);
  } else {
    options.inputs.push(arg);
  }
}

if (!Number.isFinite(options.quality) || options.quality < 1 || options.quality > 100) {
  throw new Error('--quality 需在 1-100 之间');
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function sanitizeSlug(raw) {
  return (
    raw
      .toLowerCase()
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[^a-z0-9一-龥]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'cover'
  );
}

function slugFromSource(source) {
  try {
    const pathname = source.startsWith('http') ? new URL(source).pathname : source;
    return sanitizeSlug(path.basename(decodeURIComponent(pathname)));
  } catch {
    return sanitizeSlug(source);
  }
}

async function readManifest() {
  try {
    return JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8'));
  } catch {
    return {};
  }
}

async function writeManifest(manifest) {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  await fs.writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
}

/** 从文章内容中提取 frontmatter 的 cover 值 */
function extractCover(content) {
  const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) return null;
  const coverLine = fmMatch[1].match(/^cover:\s*(?:"([^"]*)"|'([^']*)'|([^\n#]+))\s*$/m);
  if (!coverLine) return null;
  return (coverLine[1] ?? coverLine[2] ?? coverLine[3]).trim();
}

function replaceCover(content, nextCover) {
  return content.replace(
    /^(---\r?\n[\s\S]*?\r?\n---)/,
    (fm) => fm.replace(/^cover:\s*.*$/m, `cover: "${nextCover}"`),
  );
}

async function loadSourceBuffer(source, slug, manifest) {
  const cacheFile = path.join(CACHE_DIR, `${slug}.original`);

  // 已缓存在本地的原图
  try {
    const cached = await fs.readFile(cacheFile);
    if (!options.force) return { buffer: cached, label: '本地缓存原图' };
  } catch {
    // 无缓存，继续走网络或磁盘
  }

  // 远端 URL
  if (/^https?:\/\//i.test(source)) {
    const res = await fetch(source);
    if (!res.ok) throw new Error(`下载失败 HTTP ${res.status}：${source}`);
    const buffer = Buffer.from(await res.arrayBuffer());
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(cacheFile, buffer);
    manifest[slug] = source;
    return { buffer, label: source };
  }

  // 本地文件路径（支持绝对路径、相对项目根目录路径、以及 public 下的 /covers 路径）
  const localPath = source.startsWith('/covers/')
    ? path.join(PUBLIC_DIR, source)
    : path.resolve(ROOT, source);
  const buffer = await fs.readFile(localPath);
  await fs.mkdir(CACHE_DIR, { recursive: true });
  await fs.writeFile(cacheFile, buffer);
  return { buffer, label: localPath };
}

async function optimizeOne({ slug, source, labelPrefix }) {
  const { buffer: input, label } = await loadSourceBuffer(source, slug, globalManifest);
  const meta = await sharp(input).metadata();
  const pipeline = sharp(input).rotate();

  let webpPipeline = pipeline.clone().resize({
    width: options.maxWidth,
    withoutEnlargement: true,
  });
  const webpBuffer = await webpPipeline
    .webp({ quality: options.quality, effort: 6, alphaQuality: 90 })
    .toBuffer();
  const webpMeta = await sharp(webpBuffer).metadata();

  let jpgBuffer = null;
  if (options.og) {
    jpgBuffer = await sharp(input)
      .rotate()
      .resize(1200, 630, { fit: 'cover', position: 'centre' })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: options.ogQuality, mozjpeg: true })
      .toBuffer();
  }

  const publicWebp = `/covers/${slug}.webp`;
  const publicJpg = `/covers/${slug}.jpg`;

  if (!options.dryRun) {
    await fs.mkdir(OUT_DIR, { recursive: true });
    await fs.writeFile(path.join(OUT_DIR, `${slug}.webp`), webpBuffer);
    if (jpgBuffer) await fs.writeFile(path.join(OUT_DIR, `${slug}.jpg`), jpgBuffer);
  }

  const savedPct = ((1 - webpBuffer.length / input.length) * 100).toFixed(1);
  console.log(`\n${labelPrefix} ${slug}`);
  console.log(`  来源：${label}`);
  console.log(
    `  原图：${meta.width}×${meta.height} ${meta.format?.toUpperCase()} · ${formatBytes(input.length)}`,
  );
  console.log(
    `  WebP：${webpMeta.width}×${webpMeta.height} · ${formatBytes(webpBuffer.length)}（减小 ${savedPct}%）→ ${publicWebp}`,
  );
  if (jpgBuffer) {
    console.log(`  OG  ：1200×630 JPEG · ${formatBytes(jpgBuffer.length)} → ${publicJpg}`);
  }

  return { publicWebp, publicJpg };
}

const globalManifest = await readManifest();
const hasExplicitInputs = options.inputs.length > 0;

if (hasExplicitInputs) {
  for (const input of options.inputs) {
    const slug = sanitizeSlug(
      options.name && options.inputs.length === 1 ? options.name : slugFromSource(input),
    );
    await optimizeOne({ slug, source: input, labelPrefix: '封面' });
  }
  if (!options.dryRun) await writeManifest(globalManifest);
} else {
  const files = (await fs.readdir(BLOG_DIR)).filter((f) => /\.(mdx|md)$/.test(f)).sort();
  let changedCount = 0;

  for (const file of files) {
    const filePath = path.join(BLOG_DIR, file);
    const content = await fs.readFile(filePath, 'utf8');
    const cover = extractCover(content);
    const fileSlug = path.basename(file).replace(/\.(mdx|md)$/, '');

    if (!cover) {
      // 文章没有封面时，若此前记录过图床原图，可跳过
      continue;
    }

    // 已经是本站 /covers/*.webp：尝试通过 manifest 找回原始来源，否则跳过
    if (cover.startsWith('/covers/')) {
      const knownSource = globalManifest[fileSlug];
      const isWebpOptimized = cover.endsWith('.webp');
      if (!options.force || !knownSource) {
        if (!isWebpOptimized) {
          console.log(`跳过 ${file}：cover 已是本地路径 ${cover}`);
        }
        continue;
      }
    }

    const { publicWebp } = await optimizeOne({
      slug: fileSlug,
      source: cover,
      labelPrefix: file,
    });

    if (!options.dryRun && cover !== publicWebp) {
      await fs.writeFile(filePath, replaceCover(content, publicWebp));
      changedCount++;
      console.log(`  已更新 frontmatter cover → ${publicWebp}`);
    }
  }

  if (!options.dryRun) await writeManifest(globalManifest);
  console.log(
    `\n完成：${changedCount} 篇文章的 cover 已更新。${options.dryRun ? '（dry-run 模式，未写入任何文件）' : ''}`,
  );
}
