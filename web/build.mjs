import {build} from 'esbuild-wasm'
import {compile} from 'tailwindcss'
import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
const tw=await compile(read('node_modules/tailwindcss/index.css'))
const css=tw.build(read('main.jsx').split(/[^\w:-]+/))
fs.writeFileSync('compiled.css',css+read('style.css').split('\n').slice(1).join('\n'))
fs.cpSync('public','dist',{recursive:true})
await build({entryPoints:['main.jsx'],bundle:true,minify:true,outfile:'dist/app.js',loader:{'.woff2':'file'}})
fs.writeFileSync('dist/index.html',read('index.html').replace('/main.jsx','/app.js').replace('</head>','<link rel="stylesheet" href="/app.css"></head>'))
