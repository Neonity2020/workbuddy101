#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../../../..');
const TIMEZONE = 'Asia/Shanghai';
const BLOG_DIR = path.join(ROOT, 'content', 'blogs');
const BRIEF_PREFIX = 'ai-daily-brief-';

const REDIRECT_PATTERNS = [
  { name: 'vertexaisearch grounding redirect', regex: /vertexaisearch\.cloud\.google\.com/i },
  { name: 'google redirect url', regex: /https?:\/\/(?:www\.)?google\.com\/url\?/i },
  { name: 'bing redirect url', regex: /https?:\/\/(?:www\.)?bing\.com\/ck\/a/i },
  { name: 'google news rss redirect', regex: /https?:\/\/news\.google\.com\/rss\/articles/i },
];

class StepError extends Error {
  constructor(message, note = '') {
    super(message);
    this.note = note;
  }
}

function usage() {
  console.error(`用法:
  node .agents/skills/daily-brief/scripts/daily-brief.mjs preflight [--date YYYY-MM-DD] [--json]
  node .agents/skills/daily-brief/scripts/daily-brief.mjs validate [--date YYYY-MM-DD] [--source-only]
  node .agents/skills/daily-brief/scripts/daily-brief.mjs publish [--date YYYY-MM-DD] [--dry-run]

命令:
  preflight  解析 Asia/Shanghai 当日日期，检查是否已有同日简报，并列出最近简报与来源链接
  validate   校验当日简报（frontmatter、结构、日期窗口、来源链接、重复选题/链接、MDX 风险）
  publish    校验 + pnpm typecheck + pnpm build + 构建产物校验，全部通过后 commit 并 push 到 main
             --dry-run 只执行校验与构建，不 commit、不 push（可在临时分支使用）`);
  process.exit(2);
}

function parseArgs(argv) {
  const command = argv[0];
  if (!command || command === '--help' || command === '-h') usage();
  const flags = { date: null, json: false, sourceOnly: false, dryRun: false };
  for (let i = 1; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--date') {
      flags.date = argv[i + 1];
      i += 1;
    } else if (arg === '--json') {
      flags.json = true;
    } else if (arg === '--source-only') {
      flags.sourceOnly = true;
    } else if (arg === '--dry-run') {
      flags.dryRun = true;
    } else if (arg === '--help' || arg === '-h') {
      usage();
    } else {
      throw new StepError(`未知参数: ${arg}`);
    }
  }
  if (!['preflight', 'validate', 'publish'].includes(command)) {
    throw new StepError(`未知命令: ${command}`);
  }
  return { command, flags };
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function shanghaiToday() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const byType = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${byType.year}-${byType.month}-${byType.day}`;
}

function shiftDate(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function resolveDate(dateFlag) {
  const date = dateFlag || shanghaiToday();
  if (!isValidIsoDate(date)) {
    throw new StepError(`非法日期 "${date}"，需为合法的 YYYY-MM-DD（Asia/Shanghai 当天）`);
  }
  return date;
}

function briefRelPath(date) {
  return path.join('content', 'blogs', `${BRIEF_PREFIX}${date}.mdx`);
}

function listBriefDates() {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .map((name) => {
      const match = name.match(/^ai-daily-brief-(\d{4}-\d{2}-\d{2})\.mdx$/);
      return match ? match[1] : null;
    })
    .filter(Boolean)
    .sort()
    .reverse();
}

function stripQuotes(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) return null;
  const lines = match[1].split(/\r?\n/);
  const data = {};
  let currentListKey = null;

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const listItemMatch = line.match(/^\s+-\s+(.*)$/);
    if (listItemMatch && currentListKey) {
      data[currentListKey].push(stripQuotes(listItemMatch[1]));
      continue;
    }

    currentListKey = null;
    const kvMatch = line.match(/^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/);
    if (!kvMatch) continue;

    const [, key, rawVal] = kvMatch;
    const val = rawVal.trim();

    if (val === '') {
      data[key] = [];
      currentListKey = key;
    } else if (val.startsWith('[') && val.endsWith(']')) {
      const inner = val.slice(1, -1).trim();
      data[key] = inner
        ? inner
            .split(',')
            .map((item) => stripQuotes(item))
            .filter(Boolean)
        : [];
    } else {
      data[key] = stripQuotes(val);
    }
  }

  return { data, body: raw.slice(match[0].length) };
}

function extractUrls(text) {
  const urls = [];
  for (const match of text.matchAll(/https?:\/\/[^\s)<>"']+/g)) {
    const cleaned = match[0].replace(/[),.;，。；：]+$/u, '');
    urls.push(cleaned);
  }
  return urls;
}

function normalizeUrl(url) {
  return url.replace(/\/+$/, '');
}

function extractTitle(raw) {
  const parsed = parseFrontmatter(raw);
  return parsed?.data?.title || '';
}

function readSourceUrls(filePath) {
  if (!fs.existsSync(filePath)) return [];
  return extractUrls(fs.readFileSync(filePath, 'utf8'));
}

function validateBrief({ date, rel, sourceOnly }) {
  const errors = [];
  const checks = [];
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) {
    return { errors: [`文件不存在: ${rel}`], checks, parsed: null };
  }

  const raw = fs.readFileSync(abs, 'utf8');
  const parsed = parseFrontmatter(raw);
  const expectedSlug = `${BRIEF_PREFIX}${date}`;
  if (path.basename(rel, '.mdx') !== expectedSlug) {
    errors.push(`文件名应为 ${expectedSlug}.mdx，与目标日期 ${date} 一致`);
  }

  if (!parsed) {
    errors.push('缺少合法的 YAML frontmatter（需以 --- 包裹）');
    return { errors, checks, parsed: null };
  }

  const { data, body } = parsed;

  // 1. Frontmatter
  for (const field of ['title', 'description', 'date', 'author']) {
    if (typeof data[field] !== 'string' || !data[field].trim()) {
      errors.push(`frontmatter 缺少或为空: ${field}`);
    }
  }
  if (data.date && data.date !== date) {
    errors.push(`frontmatter date 应为 ${date}（Asia/Shanghai 当天），实际为 ${String(data.date)}`);
  }
  if (data.author && data.author !== 'Neonity') {
    errors.push(`frontmatter author 必须为 Neonity，实际为 "${data.author}"`);
  }
  const title = String(data.title || '');
  if (!title.startsWith(`AI 每日简报｜${date}：`)) {
    errors.push(`title 需以 "AI 每日简报｜${date}：" 开头，实际为 "${title}"`);
  }
  if (typeof data.description !== 'string' || data.description.trim().length < 12) {
    errors.push('description 需为清晰的 1–3 句摘要');
  }
  if (!Array.isArray(data.tags) || data.tags.length === 0 || data.tags.some((t) => !t)) {
    errors.push('frontmatter tags 必须为非空数组');
  } else {
    for (const requiredTag of ['AI', '每日简报']) {
      if (!data.tags.includes(requiredTag)) {
        errors.push(`frontmatter tags 需包含 "${requiredTag}"`);
      }
    }
  }
  checks.push('frontmatter 字段校验完成');

  // 2. Redirect URLs and URL validity
  for (const pattern of REDIRECT_PATTERNS) {
    if (pattern.regex.test(raw)) {
      errors.push(`检测到搜索/聚合重定向链接 (${pattern.name})，请替换为规范直链`);
    }
  }
  checks.push('重定向链接扫描完成');

  // 3. Window note + overview
  if (!/消息窗口[：:]/.test(body)) {
    errors.push('缺少 "消息窗口：" 说明（应写明前一日至当日清晨北京时间）');
  }
  if (!/北京时间/.test(body)) {
    errors.push('正文需明确标注北京时间口径');
  }

  const h2Regex = /^## (.+)$/gm;
  const h2Matches = [...body.matchAll(h2Regex)];
  const sections = h2Matches.map((match, index) => {
    const start = match.index + match[0].length;
    const end = index + 1 < h2Matches.length ? h2Matches[index + 1].index : body.length;
    return { heading: match[1].trim(), content: body.slice(start, end) };
  });

  const overview = sections.find((s) => s.heading === '今日速览');
  if (!overview) {
    errors.push('缺少 "## 今日速览" 章节');
  } else {
    const bulletCount = (overview.content.match(/^\s*-\s+\S/gm) || []).length;
    if (bulletCount < 3) {
      errors.push(`"今日速览" 至少需要 3 条要点，当前 ${bulletCount} 条`);
    }
  }
  checks.push('今日速览校验完成');

  // 4. Numbered news items
  const itemSections = sections
    .map((section) => {
      const match = section.heading.match(/^(\d+)\.\s+(.+)$/);
      return match ? { number: Number(match[1]), title: match[2].trim(), ...section } : null;
    })
    .filter(Boolean);

  if (itemSections.length < 6 || itemSections.length > 10) {
    errors.push(`编号新闻条目需为 6–10 条（建议 8 条左右），当前 ${itemSections.length} 条`);
  }
  itemSections.forEach((item, index) => {
    if (item.number !== index + 1) {
      errors.push(`编号新闻条目序号不连续：第 ${index + 1} 条写成了 "${item.number}."`);
    }
    if (item.title.length < 6) {
      errors.push(`第 ${item.number} 条标题过短`);
    }

    const dateLine = item.content.match(/^\*\*日期[：:](.+?)\*\*\s*$/m);
    if (!dateLine) {
      errors.push(`第 ${item.number} 条缺少 "**日期：YYYY-MM-DD**"`);
    } else {
      const iso = dateLine[1].match(/(\d{4}-\d{2}-\d{2})/);
      if (!iso || !isValidIsoDate(iso[1])) {
        errors.push(`第 ${item.number} 条日期无法解析为 YYYY-MM-DD`);
      } else {
        const allowed = new Set([shiftDate(date, -1), date]);
        if (!allowed.has(iso[1])) {
          errors.push(
            `第 ${item.number} 条日期 ${iso[1]} 不在最近 24 小时窗口内（应为 ${shiftDate(date, -1)} 或 ${date}）`,
          );
        }
      }
    }

    const why = item.content.match(/\*\*为什么值得关注[：:]\s*\*\*\s*([^\n]+)/);
    if (!why || why[1].trim().length < 12) {
      errors.push(`第 ${item.number} 条缺少 "**为什么值得关注：**" 且有实质说明`);
    }

    const sourceLine = item.content.match(/^\*\*来源[：:]\s*\*\*\s*([^\n]+)/m);
    if (!sourceLine) {
      errors.push(`第 ${item.number} 条缺少 "**来源：**" 行`);
    } else {
      const sourceUrls = extractUrls(sourceLine[1]);
      if (sourceUrls.length === 0 || !/\[[^\]]+\]\(https?:\/\//.test(sourceLine[1])) {
        errors.push(`第 ${item.number} 条来源需至少包含一个 Markdown 格式的来源链接`);
      }
    }
  });
  checks.push(`编号新闻条目校验完成（${itemSections.length} 条）`);

  // 5. Trend summary + footer
  const summary = sections.find((s) => s.heading === '当日趋势小结');
  if (!summary) {
    errors.push('缺少 "## 当日趋势小结" 章节');
  } else {
    const subCount = (summary.content.match(/^###\s+\S/gm) || []).length;
    if (subCount < 2) {
      errors.push(`"当日趋势小结" 至少需要 2 个 "###" 小节，当前 ${subCount} 个`);
    }
    if (!/\*\*一句话总结[：:]\s*\*\*\s*\S/.test(summary.content)) {
      errors.push('"当日趋势小结" 缺少 "**一句话总结：**"');
    }
  }
  if (!/编辑说明[：:]/.test(body)) {
    errors.push('文末缺少 "编辑说明：" 声明');
  }
  checks.push('趋势小结与编辑说明校验完成');

  // 6. External URLs: validity, duplicates within article and against recent 3 briefs
  const bodyUrls = extractUrls(body);
  if (bodyUrls.length < itemSections.length) {
    errors.push('来源链接数量不足，每条新闻至少需要一个可核实的来源链接');
  }
  for (const url of bodyUrls) {
    try {
      new URL(url);
    } catch {
      errors.push(`发现非法 URL: ${url}`);
    }
  }

  const seenUrls = new Map();
  for (const url of bodyUrls) {
    const key = normalizeUrl(url);
    if (seenUrls.has(key)) {
      errors.push(`正文内重复使用来源链接: ${url}`);
    } else {
      seenUrls.set(key, true);
    }
  }

  const priorDates = listBriefDates().filter((d) => d < date).slice(0, 3);
  for (const priorDate of priorDates) {
    const priorPath = path.join(ROOT, briefRelPath(priorDate));
    const priorUrls = new Set(readSourceUrls(priorPath).map(normalizeUrl));
    for (const url of bodyUrls) {
      if (priorUrls.has(normalizeUrl(url))) {
        errors.push(`来源链接与最近简报 ${priorDate} 重复: ${url}（请更换选题或改用新的来源链接）`);
      }
    }
  }
  checks.push(`来源链接校验完成（正文 ${bodyUrls.length} 个；已比对最近 ${priorDates.length} 篇简报）`);

  // 7. MDX safety + internal links
  const bareAngleDigits = body.match(/<\s*\d[^\s<>]*/g);
  if (bareAngleDigits && bareAngleDigits.length > 0) {
    errors.push(`检测到裸露 "<数字"（可能触发 MDX 解析错误）: ${bareAngleDigits.slice(0, 5).join(', ')}`);
  }
  for (const match of body.matchAll(/\]\((\/(?:blogs|docs)(?:\/[^)#?\s]*)?)(?:[?#][^)\s]*)?\)/g)) {
    const route = match[1].replace(/\/+$/, '');
    if (route === '/blogs' || route === '/docs') continue;
    if (route.startsWith('/blogs/')) {
      const target = route.slice('/blogs/'.length);
      const exists =
        fs.existsSync(path.join(BLOG_DIR, `${target}.mdx`)) ||
        fs.existsSync(path.join(BLOG_DIR, target, 'index.mdx'));
      if (!exists) errors.push(`站内链接不存在: ${route}`);
    }
    if (route.startsWith('/docs/')) {
      const target = route.slice('/docs/'.length);
      const exists =
        fs.existsSync(path.join(ROOT, 'content', 'docs', `${target}.mdx`)) ||
        fs.existsSync(path.join(ROOT, 'content', 'docs', target, 'index.mdx'));
      if (!exists) errors.push(`站内链接不存在: ${route}`);
    }
  }
  checks.push('MDX 安全与站内链接检查完成');

  // 8. Build artifacts (full mode)
  if (!sourceOnly) {
    const slug = expectedSlug;
    const htmlPath = path.join(ROOT, '.next', 'server', 'app', 'blogs', `${slug}.html`);
    const sitemapPath = path.join(ROOT, '.next', 'server', 'app', 'sitemap.xml.body');
    const llmsPath = path.join(ROOT, '.next', 'server', 'app', 'llms.txt.body');

    if (!fs.existsSync(htmlPath)) {
      errors.push(`缺少构建产物 HTML: ${path.relative(ROOT, htmlPath)}（请先运行 pnpm build）`);
    } else {
      const html = fs.readFileSync(htmlPath, 'utf8');
      const articleStart = html.indexOf('<article');
      const articleEnd = html.indexOf('</article>');
      if (articleStart === -1 || articleEnd <= articleStart) {
        errors.push('构建 HTML 中未找到完整的 <article>...</article> 节点');
      } else {
        const articleHtml = html.slice(articleStart, articleEnd);
        const plainText = articleHtml
          .replace(/<pre[\s\S]*?<\/pre>/gi, '')
          .replace(/<code[\s\S]*?<\/code>/gi, '')
          .replace(/<script[\s\S]*?<\/script>/gi, '')
          .replace(/<style[\s\S]*?<\/style>/gi, '')
          .replace(/<[^>]+>/g, '');
        const strayBoldCount = (plainText.match(/\*\*/g) || []).length;
        if (strayBoldCount > 0) {
          errors.push(`渲染正文中发现残留字面 "**"（共 ${strayBoldCount} 处）`);
        }
      }
    }

    const routeSuffix = `/blogs/${slug}`;
    if (!fs.existsSync(sitemapPath)) {
      errors.push('缺少构建产物 sitemap.xml');
    } else if (!fs.readFileSync(sitemapPath, 'utf8').includes(routeSuffix)) {
      errors.push(`sitemap.xml 未收录 ${routeSuffix}`);
    }
    if (!fs.existsSync(llmsPath)) {
      errors.push('缺少构建产物 llms.txt');
    } else if (!fs.readFileSync(llmsPath, 'utf8').includes(routeSuffix)) {
      errors.push(`llms.txt 未收录 ${routeSuffix}`);
    }
    checks.push('构建产物（HTML / sitemap / llms.txt）校验完成');
  }

  return { errors, checks, parsed };
}

function git(args, { allowFail = false } = {}) {
  const result = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  if (result.status !== 0 && !allowFail) {
    throw new StepError(`git ${args.join(' ')} 失败: ${(result.stderr || result.stdout || '').trim()}`);
  }
  return result;
}

function runCommand(cmd, args) {
  console.log(`\n$ ${cmd} ${args.join(' ')}`);
  const result = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
  return result.status === 0;
}

function cmdPreflight(flags) {
  const date = resolveDate(flags.date);
  const rel = briefRelPath(date);
  const abs = path.join(ROOT, rel);
  const exists = fs.existsSync(abs);
  const recentDates = listBriefDates().filter((d) => d !== date).slice(0, 5);
  const recent = recentDates.map((d) => {
    const file = path.join(ROOT, briefRelPath(d));
    const raw = fs.readFileSync(file, 'utf8');
    return {
      date: d,
      path: briefRelPath(d),
      title: extractTitle(raw),
      sourceUrls: [...new Set(readSourceUrls(file))],
    };
  });

  const result = {
    timezone: TIMEZONE,
    date,
    targetPath: rel,
    exists,
    recentBriefs: recent,
  };

  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.log(`日期（${TIMEZONE}）: ${date}`);
  console.log(`目标文件: ${rel}`);
  if (exists) {
    console.log('状态: SKIP — 当日简报已存在，默认跳过，不覆盖、不重复发布。');
  } else {
    console.log('状态: NEW — 当日简报尚不存在，可开始调研与撰写。');
    console.log(`窗口: ${shiftDate(date, -1)} 至 ${date} 清晨（北京时间）。`);
  }
  console.log(`\n最近简报（用于避免重复选题与来源链接）:`);
  if (recent.length === 0) {
    console.log('  （暂无历史简报）');
  } else {
    for (const brief of recent) {
      console.log(`- ${brief.date}: ${brief.title}`);
      console.log(`  ${brief.path}`);
      const urls = brief.sourceUrls.slice(0, 40);
      if (urls.length > 0) {
        console.log(`  来源链接（${brief.sourceUrls.length}）:`);
        for (const url of urls) console.log(`    ${url}`);
      }
    }
  }
}

function cmdValidate(flags) {
  const date = resolveDate(flags.date);
  const rel = briefRelPath(date);
  const { errors, checks } = validateBrief({ date, rel, sourceOnly: flags.sourceOnly });
  console.log(`校验目标: ${rel} (${flags.sourceOnly ? 'source-only' : 'full'})`);
  for (const line of checks) console.log(`  - ${line}`);
  if (errors.length > 0) {
    throw new StepError(`校验未通过（${errors.length} 项问题）:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  console.log('\n✓ 校验通过');
}

function cmdPublish(flags) {
  const date = resolveDate(flags.date);
  const rel = briefRelPath(date);
  const abs = path.join(ROOT, rel);

  if (!fs.existsSync(abs)) {
    throw new StepError(`待发布文件不存在: ${rel}（请先按技能生成当日简报）`);
  }

  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']).stdout.trim();
  if (!flags.dryRun && branch !== 'main') {
    throw new StepError(`当前分支为 "${branch}"，正式发布只允许在 main 分支执行`);
  }

  const tracked = git(['ls-files', '--error-unmatch', '--', rel], { allowFail: true });
  if (tracked.status === 0) {
    throw new StepError(
      `当日简报已存在于 Git HEAD: ${rel}。默认跳过，不覆盖已存在的同日文章，也不重复发布。`,
      '未做任何修改；如需补发或修订历史文章，请由人工明确确认后单独处理。',
    );
  }

  const status = git(['status', '--porcelain']).stdout
    .split('\n')
    .map((line) => line.trimEnd())
    .filter(Boolean);
  const unexpected = status.filter((line) => line.slice(3) !== rel);
  if (unexpected.length > 0) {
    throw new StepError(
      `工作区存在目标文件以外的改动，拒绝发布:\n${unexpected.map((l) => `  ${l}`).join('\n')}`,
      `请清理无关改动后重试（仅允许新增 ${rel}）。`,
    );
  }
  if (status.length === 0) {
    throw new StepError(`未检测到新增文件 ${rel}（可能尚未写入或已被忽略）`);
  }
  const statusCode = status[0].slice(0, 2);
  if (statusCode !== '??') {
    throw new StepError(`目标文件 ${rel} 不是新增文件（git status: ${status[0]}），拒绝发布`);
  }

  if (!flags.dryRun) {
    console.log('\n$ git fetch origin main');
    if (!runCommand('git', ['fetch', 'origin', 'main'])) {
      throw new StepError('git fetch origin main 失败，无法确认远端状态');
    }
    const localHead = git(['rev-parse', 'HEAD']).stdout.trim();
    const originHead = git(['rev-parse', 'origin/main']).stdout.trim();
    if (localHead !== originHead) {
      throw new StepError(
        `本地 main 与 origin/main 不一致（本地 ${localHead.slice(0, 7)} / 远端 ${originHead.slice(0, 7)}）`,
        '请先在干净的 main 上执行 git pull --ff-only 同步远端后重新生成。',
      );
    }
  }

  console.log(`\n[1/5] 源码校验 ${rel}`);
  let validation = validateBrief({ date, rel, sourceOnly: true });
  for (const line of validation.checks) console.log(`  - ${line}`);
  if (validation.errors.length > 0) {
    throw new StepError(
      `源码校验未通过（${validation.errors.length} 项问题）:\n${validation.errors.map((e) => `  - ${e}`).join('\n')}`,
    );
  }

  if (!fs.existsSync(path.join(ROOT, 'node_modules'))) {
    console.log('\n[依赖] node_modules 不存在，执行 pnpm install --frozen-lockfile');
    if (!runCommand('pnpm', ['install', '--frozen-lockfile'])) {
      throw new StepError('pnpm install 失败');
    }
  }

  console.log('\n[2/5] pnpm build（同时生成 Next.js 类型）');
  if (!runCommand('pnpm', ['build'])) {
    throw new StepError('pnpm build 失败');
  }

  console.log('\n[3/5] pnpm typecheck');
  if (!runCommand('pnpm', ['typecheck'])) {
    throw new StepError('pnpm typecheck 失败');
  }

  console.log('\n[4/5] 构建产物校验');
  validation = validateBrief({ date, rel, sourceOnly: false });
  for (const line of validation.checks) console.log(`  - ${line}`);
  if (validation.errors.length > 0) {
    throw new StepError(
      `构建产物校验未通过（${validation.errors.length} 项问题）:\n${validation.errors.map((e) => `  - ${e}`).join('\n')}`,
    );
  }

  if (flags.dryRun) {
    console.log('\n[5/5] DRY-RUN：跳过 commit 与 push');
    console.log(`\n✓ DRY_RUN_OK date=${date} file=${rel}`);
    return;
  }

  console.log('\n[5/5] 提交并推送到 main');
  if (!runCommand('git', ['add', '--', rel])) {
    throw new StepError('git add 失败');
  }
  if (!runCommand('git', ['commit', '-m', `docs(blog): 发布 ${date} AI 每日简报`])) {
    throw new StepError('git commit 失败');
  }
  const commitSha = git(['rev-parse', 'HEAD']).stdout.trim();
  if (!runCommand('git', ['push', 'origin', 'main'])) {
    throw new StepError(
      `git push origin main 失败（本地已生成提交 ${commitSha}，但远端 main 未更新）`,
      '请人工检查推送权限或远端冲突；不要重复提交半成品。',
    );
  }
  console.log(`\n✓ PUBLISHED date=${date} file=${rel} commit=${commitSha}`);
}

function main() {
  const { command, flags } = parseArgs(process.argv.slice(2));
  if (command === 'preflight') cmdPreflight(flags);
  if (command === 'validate') cmdValidate(flags);
  if (command === 'publish') cmdPublish(flags);
}

try {
  main();
} catch (error) {
  if (error instanceof StepError) {
    console.error(`\n✗ 失败: ${error.message}`);
    if (error.note) console.error(error.note);
    if (!error.note) console.error('未提交、未推送；远端 main 未被修改。');
    process.exit(1);
  }
  throw error;
}
