#!/usr/bin/env node
'use strict';
/* 把 src/ 下的模板、样式、脚本打包成一个可双击打开的单文件 index.html */
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, 'src');
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(src, 'styles.css'), 'utf8');
const qrcode = fs.readFileSync(path.join(src, 'qrcode.js'), 'utf8');
const card = fs.readFileSync(path.join(src, 'card.js'), 'utf8');
const js = fs.readFileSync(path.join(src, 'app.js'), 'utf8');

html = html.replace('<link rel="stylesheet" href="styles.css">', () => '<style>\n' + css + '\n</style>');
html = html.replace('<script src="qrcode.js"></script>', () => '<script>\n' + qrcode + '\n</script>');
html = html.replace('<script src="card.js"></script>', () => '<script>\n' + card + '\n</script>');
html = html.replace('<script src="app.js"></script>', () => '<script>\n' + js + '\n</script>');

if (!html.includes('<style>') || !html.includes('<script>')) {
  console.error('内联失败：模板里没找到 styles.css / app.js 的引用');
  process.exit(1);
}
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(0);
console.log('已生成 index.html（' + kb + ' KB）');
