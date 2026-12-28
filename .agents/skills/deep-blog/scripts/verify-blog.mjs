#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_JSX_COMPONENTS = new Set([
  'Callout',
  'Steps',
  'Step',
  'Files',
  'Folder',
  'File',
  'Tabs',
  'TabsList',
  'TabsTrigger',
  'TabsContent',
  'Tab',
]);

const REDIRECT_PATTERNS = [
  { name: 'vertexaisearch grounding redirect', regex: /vertexaisearch\.cloud\.google\.com/i },
  { name: 'google redirect url', regex: /https?:\/\/(?:www\.)?google\.com\/url\?/i },
];

function usage() {
  console.error('用法: node .agents/skills/deep-blog/scripts/verify-blog.mjs <slug-or-path> [--source-only]');
  process.exit(2);
}

function normalizeSlug(input, rootDir) {
  let target = input.trim();
  const absBlogsDir = path.join(rootDir, 'content', 'blogs') + path.sep;
  if (path.isAbsolute(target) && target.startsWith(absBlogsDir)) {
    target = target.slice(absBlogsDir.length);
  }
  target = target.replace(/^\.\/?/, '');
  target = target.replace(/^content\/blogs\//, '');
  target = target.replace(/\.mdx$/, '');
  return target;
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

  return {
    data,
    body: raw.slice(match[0].length),
  };
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function stripCode(markdown) {
  // Remove fenced code blocks (``` or ~~~)
  let text = markdown.replace(/(^|\r?\n)(`{3,}|~{3,})[^\r\n]*\r?\n[\s\S]*?\r?\n\2[ \t]*(?=\r?\n|$)/g, '$1');
  // Remove inline code spans (matching backtick run length)
  text = text.replace(/(`+)([^\r\n]*?)\1/g, '');
  return text;
}

function resolveInternalRoute(routePath, rootDir) {
  const clean = routePath.replace(/\/+$/, '') || '/';
  if (clean === '/blogs' || clean === '/docs') return true;

  if (clean.startsWith('/blogs/')) {
    const rel = clean.slice('/blogs/'.length);
    return (
      fs.existsSync(path.join(rootDir, 'content', 'blogs', `${rel}.mdx`)) ||
      fs.existsSync(path.join(rootDir, 'content', 'blogs', rel, 'index.mdx'))
    );
  }

  if (clean.startsWith('/docs/')) {
    const rel = clean.slice('/docs/'.length);
    return (
      fs.existsSync(path.join(rootDir, 'content', 'docs', `${rel}.mdx`)) ||
      fs.existsSync(path.join(rootDir, 'content', 'docs', rel, 'index.mdx'))
    );
  }

  return true;
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const args = process.argv.slice(2);
const sourceOnly = args.includes('--source-only');
const positional = args.filter((arg) => arg !== '--source-only');
if (positional.length !== 1) usage();

const rootDir = process.cwd();
const slug = normalizeSlug(positional[0], rootDir);
if (!slug || slug.includes('..') || slug.includes('/')) {
  console.error(`错误: 无效的博客 slug "${positional[0]}"（应为 content/blogs/ 下的文件名）`);
  process.exit(1);
}

const mdxPath = path.join(rootDir, 'content', 'blogs', `${slug}.mdx`);
const errors = [];
const checks = [];

if (!fs.existsSync(mdxPath)) {
  console.error(`✗ 文件不存在: content/blogs/${slug}.mdx`);
  process.exit(1);
}

const raw = fs.readFileSync(mdxPath, 'utf8');
const parsed = parseFrontmatter(raw);

// 1. Frontmatter validation
if (!parsed) {
  errors.push('缺少合法的 YAML frontmatter（需以 --- 包裹）');
} else {
  const { data } = parsed;
  for (const field of ['title', 'description', 'author']) {
    if (typeof data[field] !== 'string' || !data[field].trim()) {
      errors.push(`frontmatter 缺少或为空: ${field}`);
    }
  }
  if (!isValidIsoDate(data.date)) {
    errors.push(`frontmatter date 非法（需为合法 YYYY-MM-DD）: ${String(data.date ?? '')}`);
  }
  if (!Array.isArray(data.tags) || data.tags.length === 0 || data.tags.some((t) => !t)) {
    errors.push('frontmatter tags 必须为非空数组');
  }
  checks.push('frontmatter 校验完成');

  // 2. Redirect URL check
  for (const pattern of REDIRECT_PATTERNS) {
    if (pattern.regex.test(raw)) {
      errors.push(`检测到搜索重定向链接 (${pattern.name})，请替换为规范直链`);
    }
  }
  checks.push('重定向链接扫描完成');

  const strippedBody = stripCode(parsed.body);

  // 3. Internal link existence check
  const linkRegex = /\]\((\/(?:blogs|docs)(?:\/[^)#?\s]*)?)(?:[?#][^)\s]*)?\)/g;
  const checkedLinks = new Set();
  const brokenLinks = [];
  for (const match of strippedBody.matchAll(linkRegex)) {
    const route = match[1];
    if (checkedLinks.has(route)) continue;
    checkedLinks.add(route);
    if (!resolveInternalRoute(route, rootDir)) {
      brokenLinks.push(route);
    }
  }
  if (brokenLinks.length > 0) {
    errors.push(`存在失效站内链接: ${brokenLinks.join(', ')}`);
  }
  checks.push(`站内链接检查完成（${checkedLinks.size} 条）`);

  // 4. Registered JSX component check
  const jsxRegex = /<\/?([A-Z][A-Za-z0-9]*)\b/g;
  const unknownComponents = new Set();
  for (const match of strippedBody.matchAll(jsxRegex)) {
    const tag = match[1];
    if (!ALLOWED_JSX_COMPONENTS.has(tag)) {
      unknownComponents.add(tag);
    }
  }
  if (unknownComponents.size > 0) {
    errors.push(`检测到未注册的 JSX 组件: ${[...unknownComponents].join(', ')}`);
  }
  checks.push('JSX 组件白名单检查完成');

  // 5. Bare "<digit" risk check (can crash MDX parser)
  const bareAngleDigits = strippedBody.match(/<\s*\d[^\s<>]*/g);
  if (bareAngleDigits && bareAngleDigits.length > 0) {
    errors.push(`检测到裸露 "<数字"（可能触发 MDX 解析错误）: ${bareAngleDigits.slice(0, 5).join(', ')}`);
  }
  checks.push('MDX 裸 "<数字" 风险检查完成');
}

// 6. Build artifact checks
if (!sourceOnly) {
  const htmlPath = path.join(rootDir, '.next', 'server', 'app', 'blogs', `${slug}.html`);
  const sitemapPath = path.join(rootDir, '.next', 'server', 'app', 'sitemap.xml.body');
  const llmsPath = path.join(rootDir, '.next', 'server', 'app', 'llms.txt.body');

  if (!fs.existsSync(htmlPath)) {
    errors.push(`缺少构建产物 HTML: ${path.relative(rootDir, htmlPath)}（请先运行 pnpm build，或使用 --source-only）`);
  } else {
    const html = fs.readFileSync(htmlPath, 'utf8');
    const articleStart = html.indexOf('<article');
    const articleEnd = html.indexOf('</article>');
    if (articleStart === -1 || articleEnd === -1 || articleEnd <= articleStart) {
      errors.push('构建 HTML 中未找到完整的 <article>...</article> 节点');
    } else {
      const articleHtml = html.slice(articleStart, articleEnd);

      // Anchor check against all IDs present in the rendered HTML
      const allIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => safeDecode(m[1])));
      const anchorLinks = [...articleHtml.matchAll(/href="#([^"]+)"/g)]
        .map((m) => safeDecode(m[1]))
        .filter(Boolean);
      const missingAnchors = [...new Set(anchorLinks.filter((id) => !allIds.has(id)))];
      if (missingAnchors.length > 0) {
        errors.push(`存在断链锚点: ${missingAnchors.join(', ')}`);
      }
      checks.push(`锚点检查完成（${new Set(anchorLinks).size} 个）`);

      // Stray literal "**" check outside code/script/style and HTML tags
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
      checks.push('渲染正文残留 "**" 检查完成');
    }
  }

  const routeSuffix = `/blogs/${slug}`;
  if (!fs.existsSync(sitemapPath)) {
    errors.push(`缺少构建产物: ${path.relative(rootDir, sitemapPath)}`);
  } else if (!fs.readFileSync(sitemapPath, 'utf8').includes(routeSuffix)) {
    errors.push(`sitemap.xml 未收录 ${routeSuffix}`);
  } else {
    checks.push('sitemap.xml 收录检查通过');
  }

  if (!fs.existsSync(llmsPath)) {
    errors.push(`缺少构建产物: ${path.relative(rootDir, llmsPath)}`);
  } else if (!fs.readFileSync(llmsPath, 'utf8').includes(routeSuffix)) {
    errors.push(`llms.txt 未收录 ${routeSuffix}`);
  } else {
    checks.push('llms.txt 收录检查通过');
  }
}

console.log(`校验目标: content/blogs/${slug}.mdx (${sourceOnly ? 'source-only' : 'full'})`);
for (const line of checks) {
  console.log(`  - ${line}`);
}

if (errors.length > 0) {
  console.error(`\n✗ 验收未通过（${errors.length} 项问题）:`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log('\n✓ 全部验收通过');
