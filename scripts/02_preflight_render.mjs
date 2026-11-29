import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = new Set(process.argv.slice(2));
const modePreview = args.has('--preview');
const modeRender = args.has('--render') || !modePreview;

const WORK_DIR = path.resolve('work');
const CACHE_DIR = path.join(WORK_DIR, 'cache');
const PROPS_DIR = path.join(WORK_DIR, 'props');
const STILLS_DIR = path.join(WORK_DIR, 'stills');
const RENDER_TMP = path.join(WORK_DIR, '.tmp');

// Remotion 会把自己 bundle 的 ffmpeg 中间产物写到 os.tmpdir()；某些 Windows 环境下
// 系统 TEMP 会因 ACL / 安全软件拦截而 "Permission denied"（表现为 write EOF）。
// 强制把子进程的 TEMP 指到项目内，彻底绕开这个坑。
fs.mkdirSync(RENDER_TMP, { recursive: true });
process.env.TEMP = RENDER_TMP;
process.env.TMP = RENDER_TMP;

fs.mkdirSync(CACHE_DIR, { recursive: true });
fs.mkdirSync(PROPS_DIR, { recursive: true });
fs.mkdirSync(STILLS_DIR, { recursive: true });

function run(cmd) {
  execSync(cmd, { stdio: 'inherit', shell: true });
}

function readJson(file) {
  // 去掉 BOM：PowerShell / 记事本写出的 json 常见
  return JSON.parse(fs.readFileSync(file, 'utf-8').replace(/^\uFEFF/, ''));
}

// 从 src/ 里扫描已注册的 <Composition id="...">，提前拦住 composition 名写错
function registeredCompositions() {
  const ids = new Set();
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
  walk(path.resolve('src'));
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
        h.update(path.relative(process.cwd(), p));
        h.update(fs.readFileSync(p));
      }
    }
  };
  walk(path.resolve('src'));
  return h.digest('hex').slice(0, 8);
}

if (!fs.existsSync(path.resolve('node_modules'))) {
  throw new Error('缺少 node_modules，请先在 skill 目录执行 npm install');
}

console.log('[1/3] 执行 TypeScript 类型强检 (tsc --noEmit)...');
run('npx tsc --noEmit');

const segPath = path.join(WORK_DIR, 'asr_segments.json');
const boardPath = path.join(WORK_DIR, 'storyboard.json');
if (!fs.existsSync(segPath)) throw new Error('缺少 work/asr_segments.json，请先运行 01_local_asr.py');
if (!fs.existsSync(boardPath)) throw new Error('缺少 work/storyboard.json');

const segments = readJson(segPath);
const segMap = Object.fromEntries(segments.map((s) => [s.id, s]));
const board = readJson(boardPath);

const FPS = board.fps || 30;
const CONCURRENCY = board.concurrency || 4;

// 所有 Composition 在 src/Root.tsx 里写死 fps=30，board.fps 与之不一致会导致帧数错位
if (FPS !== 30) {
  throw new Error(`storyboard.fps=${FPS} 与 src/Root.tsx 中 Composition 的 fps=30 不一致，请改成 30`);
}

const comps = registeredCompositions();
const VALID_MODES = new Set(['top_card', 'arch_pip', 'full']);

for (const item of board.items) {
  if (!comps.has(item.composition)) {
    throw new Error(
      `未注册的 composition: item=${item.id} -> "${item.composition}"（已注册: ${[...comps].join(', ')}）`
    );
  }
  if (item.mode && !VALID_MODES.has(item.mode)) {
    throw new Error(`非法 mode: item=${item.id} -> "${item.mode}"（只允许 top_card / arch_pip / full）`);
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
    .update(JSON.stringify({ comp: item.composition, renderProps, code: CODE_HASH }))
    .digest('hex')
    .slice(0, 10);

  item.hash = hash;
  item.props_path = path.join(PROPS_DIR, `${item.id}.json`);
  item.still_path = path.join(STILLS_DIR, `${item.id}_${hash}.png`);
  item.mov_path = path.join(CACHE_DIR, `${item.id}_${hash}.mov`);
  fs.writeFileSync(item.props_path, JSON.stringify(renderProps, null, 2));
}

fs.writeFileSync(path.join(WORK_DIR, 'storyboard.resolved.json'), JSON.stringify(board, null, 2));

if (modePreview) {
  console.log('[2/3] 生成各镜头 65% 主视觉展开帧用于 15 秒审片...');
  for (const item of board.items) {
    if (fs.existsSync(item.still_path)) {
      console.log(`  [预览缓存命中] ${item.id}`);
      continue;
    }
    const sampleFrame = Math.min(item.duration_frames - 10, Math.floor(item.duration_frames * 0.65));
    console.log(`  [截帧] ${item.id} (${item.composition}, frame=${sampleFrame})...`);
    run([
      'npx remotion still src/index.ts',
      item.composition,
      `"${item.still_path}"`,
      `--props="${item.props_path}"`,
      `--frame=${Math.max(0, sampleFrame)}`,
    ].join(' '));
  }
  console.log('[3/3] 拼装审片大图 work/preview_grid.png...');
  run('python scripts/02b_make_preview_grid.py');
  console.log('完成！请先查看 work/preview_grid.png 确认文案与对轨，确认后运行 --render。');
}

if (modeRender) {
  console.log('[2/3] 增量并发渲染透明 ProRes 4444 短片...');
  for (const item of board.items) {
    if (fs.existsSync(item.mov_path)) {
      console.log(`  [缓存命中跳过] ${item.id} (${item.mode})`);
      continue;
    }
    console.log(`  [渲染中] ${item.id} (${item.composition}, ${item.duration_sec}s)...`);
    run([
      'npx remotion render src/index.ts',
      item.composition,
      `"${item.mov_path}"`,
      `--props="${item.props_path}"`,
      '--codec=prores',
      '--prores-profile=4444',
      '--image-format=png',
      '--pixel-format=yuva444p10le',
      `--concurrency=${CONCURRENCY}`,
    ].join(' '));
  }
  console.log('[3/3] 全部透明短片就绪 -> work/storyboard.resolved.json');
}
