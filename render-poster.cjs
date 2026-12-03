// Repository entry point for the four poster series that share the Node renderer CLI.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const series = ['city-maker', 'future-unboxed', 'tomorrow-factory', 'future-lab'];
const [template, config, ...extra] = process.argv.slice(2);
if (!series.includes(template) || !config || extra.length) {
  console.error('用法：node render-poster.cjs <模板 ID> <配置 JSON>');
  console.error('可选海报模板：' + series.join(', ') + '。其他作品请查阅 AGENT-GUIDE.md。');
  process.exit(2);
}

const templateDir = path.join(__dirname, 'templates', template);
const configPath = path.resolve(config);
if (!fs.statSync(configPath, { throwIfNoEntry: false })?.isFile()) {
  console.error('找不到配置文件：' + configPath);
  process.exit(2);
}

const parent = path.join(__dirname, 'output', template);
fs.mkdirSync(parent, { recursive: true });
const runDir = fs.mkdtempSync(path.join(parent, 'run-'));
const result = spawnSync(process.execPath, ['render.cjs', configPath, runDir], {
  cwd: templateDir,
  stdio: 'inherit',
});
if (result.error) console.error(result.error.message);
if (result.status !== 0) process.exit(result.status ?? 1);

const poster = path.join(runDir, 'poster.png');
if (!fs.statSync(poster, { throwIfNoEntry: false })?.size) {
  console.error('本次渲染未生成 poster.png。');
  process.exit(1);
}
console.log('本次海报：' + poster);
