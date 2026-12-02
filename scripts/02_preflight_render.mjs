import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(SCRIPT_DIR, '..');
const WORK_DIR = path.join(ROOT_DIR, 'work');
const CACHE_DIR = path.join(WORK_DIR, 'cache');
const PROPS_DIR = path.join(WORK_DIR, 'props');
const STILLS_DIR = path.join(WORK_DIR, 'stills');
const RENDER_TMP = path.join(WORK_DIR, '.tmp');
const SEG_PATH = path.join(WORK_DIR, 'asr_segments.json');
const MEDIA_DIR = path.join(WORK_DIR, 'media');
const PUBLIC_MEDIA_DIR = path.join(ROOT_DIR, 'public', 'media');
const ITEM_ID_RE = /^[a-zA-Z0-9_-]+$/;
const VALID_BROLL_FITS = new Set(['crop', 'fit']);

const rawArgs = process.argv.slice(2);
const flags = new Set(rawArgs);
const modePreview = flags.has('--preview');
const modeCheck = flags.has('--check');
const modeRender = flags.has('--render') || (!modePreview && !modeCheck);

// --check 只做分镜单结构校验，供 smoke_test 和手工排错使用，不触发 tsc / 渲染。
function argValue(name) {
  const i = rawArgs.indexOf(name);
  if (i >= 0) {
    const value = rawArgs[i + 1];
    if (!value || value.startsWith('--')) throw new Error(`${name} 缺少路径参数`);
    return value;
  }
  const prefix = `${name}=`;
  const hit = rawArgs.find((arg) => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : undefined;
}

const boardArg = argValue('--storyboard');
const BOARD_PATH = boardArg ? path.resolve(boardArg) : path.join(WORK_DIR, 'storyboard.json');

function readJson(file) {
  // 去掉 BOM：PowerShell / 记事本写出的 json 常见
  return JSON.parse(fs.readFileSync(file, 'utf-8').replace(/^\uFEFF/, ''));
}

function validateBoard(board) {
  if (!board || typeof board !== 'object' || !Array.isArray(board.items)) {
    throw new Error('storyboard 必须是对象，且包含 items 数组');
  }
  if (board.items.length === 0) {
    throw new Error('storyboard.items 不能为空');
  }

  const seen = new Set();
  board.items.forEach((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`非法 item: items[${index}] 必须是对象`);
    }
    // id 会直接拼进 props/stills/cache 的文件名，必须从源头堵死路径穿越。
    if (typeof item.id !== 'string' || !ITEM_ID_RE.test(item.id)) {
      throw new Error(
        `非法 item.id: items[${index}] -> ${JSON.stringify(item.id)}` +
          `（只允许 /^[a-zA-Z0-9_-]+$/，禁止斜杠、点号等路径穿越字符）`
      );
    }
    if (seen.has(item.id)) {
      throw new Error(`重复 item.id: "${item.id}"`);
    }
    seen.add(item.id);

    if (item.mode !== undefined && !VALID_MODES.has(item.mode)) {
      throw new Error(`非法 mode: item=${item.id} -> "${item.mode}"（只允许 top_card / arch_pip / full）`);
    }
    if (typeof item.composition !== 'string' || !item.composition) {
      throw new Error(`缺少 composition: item=${item.id}`);
    }
    if (typeof item.start_seg !== 'string' || typeof item.end_seg !== 'string') {
      throw new Error(`缺少 start_seg / end_seg: item=${item.id}`);
    }

    if (item.broll_video !== undefined) {
      if (typeof item.broll_video !== 'string' || !item.broll_video.trim()) {
        throw new Error(`非法 broll_video: item=${item.id} 必须是非空路径字符串`);
      }
      if ((item.mode || 'top_card') === 'full') {
        throw new Error(`broll_video 只支持 top_card / arch_pip: item=${item.id} 是 full`);
      }
      resolveBrollPath(item.broll_video, item.id); // 只校验路径归属，存在性留到 --render
      if (item.broll_fit !== undefined && !VALID_BROLL_FITS.has(item.broll_fit)) {
        throw new Error(
          `非法 broll_fit: item=${item.id} -> "${item.broll_fit}"（只允许 crop / fit）`
        );
      }
      if (
        item.broll_fade !== undefined &&
        (typeof item.broll_fade !== 'number' || !Number.isFinite(item.broll_fade) ||
          item.broll_fade < 0 || item.broll_fade > 3)
      ) {
        throw new Error(`broll_fade 必须是 0-3 之间的数字: item=${item.id}`);
      }
    }
  });
}

function resolveBrollPath(raw, itemId = '') {
  const resolved = path.isAbsolute(raw) ? path.resolve(raw) : path.resolve(ROOT_DIR, raw);
  const relative = path.relative(MEDIA_DIR, resolved);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error(`broll_video 必须位于 work/media/ 下: item=${itemId} -> ${raw}`);
  }
  return resolved;
}

function prepareNewsImage(item) {
  if (item.composition !== 'NewsSpotlight') return null;
  const src = item.props && item.props.src;
  if (typeof src !== 'string' || !src.trim()) return null;
  if (/^(data:|https?:|blob:)/i.test(src)) return { hash: crypto.createHash('md5').update(src).digest('hex').slice(0, 10) };

  const normalizedSrc = src.replace(/\\/g, '/');
  // 已经是 public/ 下的静态资源：直接用它算缓存指纹。
  const publicCandidate = path.resolve(ROOT_DIR, 'public', normalizedSrc);
  if (normalizedSrc.startsWith('media/') && fs.existsSync(publicCandidate)) {
    item.props.src = normalizedSrc;
    return {
      hash: crypto.createHash('md5').update(fs.readFileSync(publicCandidate)).digest('hex').slice(0, 10),
    };
  }

  const sourcePath = path.isAbsolute(src) ? path.resolve(src) : path.resolve(ROOT_DIR, src);
  if (!fs.existsSync(sourcePath) || !fs.statSync(sourcePath).isFile()) {
    throw new Error(`NewsSpotlight 截图不存在: item=${item.id} -> ${src}`);
  }
  fs.mkdirSync(PUBLIC_MEDIA_DIR, { recursive: true });
  const ext = path.extname(sourcePath) || '.png';
  const filename = `${item.id}${ext}`;
  const targetPath = path.join(PUBLIC_MEDIA_DIR, filename);
  if (sourcePath !== targetPath) fs.copyFileSync(sourcePath, targetPath);
  item.props.src = `media/${filename}`;
  return {
    hash: crypto.createHash('md5').update(fs.readFileSync(targetPath)).digest('hex').slice(0, 10),
  };
}

function run(command, commandArgs, label) {
  const result = spawnSync(command, commandArgs, {
    cwd: ROOT_DIR,
    env: process.env,
    shell: false,
    stdio: 'inherit',
  });
  if (result.error) {
    throw new Error(`无法启动 ${label}: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${label} 失败（退出码 ${result.status ?? 'unknown'}）`);
  }
}

function runNode(cliPath, cliArgs, label) {
  if (!fs.existsSync(cliPath)) {
    throw new Error(`缺少 ${path.relative(ROOT_DIR, cliPath)}，请先在仓库根目录执行 npm install`);
  }
  run(process.execPath, [cliPath, ...cliArgs], label);
}

function canRun(command) {
  const result = spawnSync(command, ['--version'], { shell: false, stdio: 'ignore' });
  return !result.error && result.status === 0;
}

function resolvePython() {
  const configured = (process.env.PYTHON_BIN || '').trim();
  if (configured) {
    if (!canRun(configured)) {
      throw new Error(`PYTHON_BIN 不可用: ${configured}`);
    }
    return configured;
  }
  for (const candidate of ['python3', 'python']) {
    if (canRun(candidate)) return candidate;
  }
  throw new Error('未找到 Python 解释器，请安装 Python 3 或设置环境变量 PYTHON_BIN');
}

// 从 src/ 里扫描已注册的 <Composition id="...">，提前拦住 composition 名写错
function registeredCompositions() {
  const ids = new Set();
  const srcDir = path.join(ROOT_DIR, 'src');
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.tsx?$/.test(e.name)) {
        const src = fs.readFileSync(p, 'utf-8');
        for (const m of src.matchAll(/<Composition[\s\S]*?\bid=["']([^"']+)["']/g)) ids.add(m[1]);
      }
    }
  };
  walk(srcDir);
  return ids;
}

// src/ 的代码指纹：模板改了必须让缓存失效，否则会悄悄复用旧渲染
function sourceFingerprint() {
  const h = crypto.createHash('md5');
  const walk = (dir) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1));
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(tsx?|json)$/.test(e.name)) {
        h.update(path.relative(ROOT_DIR, p).replace(/\\/g, '/'));
        h.update(fs.readFileSync(p));
      }
    }
  };
  walk(path.join(ROOT_DIR, 'src'));
  return h.digest('hex').slice(0, 8);
}

const VALID_MODES = new Set(['top_card', 'arch_pip', 'full']);

if (!fs.existsSync(BOARD_PATH)) {
  throw new Error(`缺少 ${path.relative(ROOT_DIR, BOARD_PATH)}，请先按 work/storyboard.example.json 写出分镜单`);
}
const board = readJson(BOARD_PATH);
validateBoard(board);

if (modeCheck) {
  console.log(`[check] ${path.relative(ROOT_DIR, BOARD_PATH)} 结构合法：${board.items.length} 个镜头`);
  process.exit(0);
}

// Remotion 会把自己 bundle 的 ffmpeg 中间产物写到 os.tmpdir()；某些 Windows 环境下
// 系统 TEMP 会因 ACL / 安全软件拦截而 "Permission denied"（表现为 write EOF）。
// 强制把子进程的 TEMP 指到项目内，彻底绕开这个坑。
fs.mkdirSync(RENDER_TMP, { recursive: true });
process.env.TEMP = RENDER_TMP;
process.env.TMP = RENDER_TMP;

fs.mkdirSync(CACHE_DIR, { recursive: true });
fs.mkdirSync(PROPS_DIR, { recursive: true });
fs.mkdirSync(STILLS_DIR, { recursive: true });

if (!fs.existsSync(path.join(ROOT_DIR, 'node_modules'))) {
  throw new Error('缺少 node_modules，请先在仓库根目录执行 npm install');
}

console.log('[1/3] 执行 TypeScript 类型强检 (tsc --noEmit)...');
runNode(path.join(ROOT_DIR, 'node_modules', 'typescript', 'bin', 'tsc'), ['--noEmit'], 'tsc --noEmit');

if (!fs.existsSync(SEG_PATH)) throw new Error('缺少 work/asr_segments.json，请先运行 01_local_asr.py');

const segments = readJson(SEG_PATH);
const segMap = Object.fromEntries(segments.map((s) => [s.id, s]));

const FPS = board.fps || 30;
const CONCURRENCY = board.concurrency || 4;

// 所有 Composition 在 src/Root.tsx 里写死 fps=30，board.fps 与之不一致会导致帧数错位
if (FPS !== 30) {
  throw new Error(`storyboard.fps=${FPS} 与 src/Root.tsx 中 Composition 的 fps=30 不一致，请改成 30`);
}

const comps = registeredCompositions();
const REMOTION_CLI = path.join(ROOT_DIR, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');

for (const item of board.items) {
  if (!comps.has(item.composition)) {
    throw new Error(
      `未注册的 composition: item=${item.id} -> "${item.composition}"（已注册: ${[...comps].join(', ')}）`
    );
  }
  if (item.composition === 'BrollHud' && !item.broll_video) {
    console.warn(`警告: item=${item.id} 使用 BrollHud 但没有声明 broll_video，HUD 会叠在原片上。`);
  }
}

// 本地新闻截图复制到 public/media/，并记录内容指纹，图片换了缓存会自动失效。
const imageHashes = new Map();
for (const item of board.items) {
  const prepared = prepareNewsImage(item);
  if (prepared) imageHashes.set(item.id, prepared.hash);
}

// 完整渲染前再确认 B-roll 真实存在；--check 不要求素材已就位。
for (const item of board.items) {
  if (!item.broll_video) continue;
  const brollPath = resolveBrollPath(item.broll_video, item.id);
  if (!fs.existsSync(brollPath)) {
    throw new Error(`broll_video 不存在: item=${item.id} -> ${item.broll_video}`);
  }
}

// 第一遍：把短句编号解析成时间，先排序并处理重叠，再定 duration（否则截断后时长与实际渲染不一致）
for (const item of board.items) {
  const sStart = segMap[item.start_seg];
  const sEnd = segMap[item.end_seg];
  if (!sStart || !sEnd) {
    throw new Error(`无效短句编号: item=${item.id} (${item.start_seg} -> ${item.end_seg})`);
  }
  if (sEnd.end <= sStart.start) {
    throw new Error(`时间倒挂: item=${item.id} (${item.start_seg} -> ${item.end_seg})`);
  }

  item.start_sec = Math.max(0, Number((sStart.start - 0.12).toFixed(2)));
  item.end_sec = Number((sEnd.end + 0.10).toFixed(2));
  item.trigger_text = sStart.text;
}

board.items.sort((a, b) => a.start_sec - b.start_sec);
for (let i = 1; i < board.items.length; i++) {
  const prev = board.items[i - 1];
  const curr = board.items[i];
  if (curr.start_sec < prev.end_sec) {
    console.warn(`警告: ${prev.id} (${prev.end_sec}s) 与 ${curr.id} (${curr.start_sec}s) 存在时间重叠，自动截断前镜头收尾。`);
    prev.end_sec = Number(Math.max(prev.start_sec + 1.0, curr.start_sec - 0.08).toFixed(2));
  }
}

// 第二遍：按最终时间算帧数、写 props、算内容哈希
const CODE_HASH = sourceFingerprint();
console.log(`[缓存键] src 代码指纹 = ${CODE_HASH}`);

for (const item of board.items) {
  item.duration_sec = Number(Math.max(1.2, item.end_sec - item.start_sec).toFixed(2));
  item.duration_frames = Math.ceil(item.duration_sec * FPS);

  // 可选 beats：把镜头内部的关键节拍绑定到具体短句编号，转成相对本镜头起点的帧号，
  // 组件里按 beatFrames 播放，避免手写秒数导致画面对不上台词。
  let beatFrames;
  if (Array.isArray(item.beats) && item.beats.length) {
    beatFrames = item.beats.map((sid) => {
      const s = segMap[sid];
      if (!s) throw new Error(`无效节拍短句编号: item=${item.id} -> ${sid}`);
      return Math.max(0, Math.round((s.start - 0.12 - item.start_sec) * FPS));
    });
    beatFrames = beatFrames.sort((a, b) => a - b);
  }

  const renderProps = {
    ...item.props,
    ...(beatFrames ? { beatFrames } : {}),
    mode: item.mode || 'top_card',
    durationInFrames: item.duration_frames,
  };
  const hash = crypto
    .createHash('md5')
    .update(JSON.stringify({
      comp: item.composition,
      renderProps,
      code: CODE_HASH,
      image: imageHashes.get(item.id) || '',
    }))
    .digest('hex')
    .slice(0, 10);

  item.hash = hash;
  item.props_path = path.join(PROPS_DIR, `${item.id}.json`);
  item.still_path = path.join(STILLS_DIR, `${item.id}_${hash}.png`);
  item.mov_path = path.join(CACHE_DIR, `${item.id}_${hash}.mov`);
  fs.writeFileSync(item.props_path, JSON.stringify(renderProps, null, 2));
}

fs.writeFileSync(path.join(WORK_DIR, 'storyboard.resolved.json'), JSON.stringify(board, null, 2));

const BUNDLE_DIR = path.join(WORK_DIR, '.bundle');

function ensureBundle() {
  console.log('[Bundle] 打包 Remotion 工程（所有镜头复用同一 bundle）...');
  if (fs.existsSync(BUNDLE_DIR)) {
    fs.rmSync(BUNDLE_DIR, { recursive: true, force: true });
  }
  runNode(
    REMOTION_CLI,
    ['bundle', 'src/index.ts', `--out-dir=${BUNDLE_DIR}`],
    'remotion bundle'
  );
  return BUNDLE_DIR;
}

const glFlag = process.env.REMOTION_GL ? `--gl=${process.env.REMOTION_GL}` : '--gl=angle';

if (modePreview) {
  console.log('[2/3] 生成各镜头 65% 主视觉展开帧用于审片...');
  const needStill = board.items.some((item) => !fs.existsSync(item.still_path));
  const entry = needStill ? ensureBundle() : 'src/index.ts';
  for (const item of board.items) {
    if (fs.existsSync(item.still_path)) {
      console.log(`  [预览缓存命中] ${item.id}`);
      continue;
    }
    const sampleFrame = Math.min(item.duration_frames - 10, Math.floor(item.duration_frames * 0.65));
    console.log(`  [截帧] ${item.id} (${item.composition}, frame=${sampleFrame})...`);
    runNode(
      REMOTION_CLI,
      [
        'still',
        entry,
        item.composition,
        item.still_path,
        `--props=${item.props_path}`,
        `--frame=${Math.max(0, sampleFrame)}`,
        glFlag,
      ],
      `remotion still ${item.id}`
    );
  }
  console.log('[3/3] 拼装审片大图 work/preview_grid.png...');
  const python = resolvePython();
  run(python, [path.join(ROOT_DIR, 'scripts', '02b_make_preview_grid.py')], '审片拼图生成');
  console.log('完成！请先查看 work/preview_grid.png 确认文案与对轨，确认后运行 --render。');
}

if (modeRender) {
  console.log('[2/3] 增量缓存渲染透明 ProRes 4444 短片...');
  const needRender = board.items.some((item) => !fs.existsSync(item.mov_path));
  const entry = needRender ? ensureBundle() : 'src/index.ts';
  for (const item of board.items) {
    if (fs.existsSync(item.mov_path)) {
      console.log(`  [缓存命中跳过] ${item.id} (${item.mode})`);
      continue;
    }
    console.log(`  [渲染中] ${item.id} (${item.composition}, ${item.duration_sec}s)...`);
    runNode(
      REMOTION_CLI,
      [
        'render',
        entry,
        item.composition,
        item.mov_path,
        `--props=${item.props_path}`,
        '--codec=prores',
        '--prores-profile=4444',
        '--image-format=png',
        '--pixel-format=yuva444p10le',
        glFlag,
        `--concurrency=${CONCURRENCY}`,
      ],
      `remotion render ${item.id}`
    );
  }
  console.log('[3/3] 全部透明短片就绪 -> work/storyboard.resolved.json');
}
