// 从草稿里抽出纯正文, 刷新 publish/ 目录(给后台编辑器直接粘贴用的副本)。
// 在草稿目录下运行: node build-publish.mjs .
// 正文 = 第一个一级标题之后的内容。标题由文章页的横幅显示, 正文里再写一遍会出现两个一级标题。
import fs from 'node:fs'
import path from 'node:path'

const dir = process.argv[2] ?? '.'
const outDir = path.join(dir, 'publish')
fs.mkdirSync(outDir, { recursive: true })

const drafts = fs.readdirSync(dir).filter(f => /^\d\d-.*\.md$/.test(f)).sort()
for (const f of drafts) {
  const lines = fs.readFileSync(path.join(dir, f), 'utf8').split('\n')
  const h1 = lines.findIndex(l => l.startsWith('# '))
  if (h1 === -1)
    throw new Error(`${f} 里没找到一级标题`)

  const body = lines.slice(h1 + 1).join('\n').trim()
  // 正文开头是引用块, 多半是文件顶部的「发布信息」混进来了
  if (body.startsWith('>'))
    throw new Error(`${f} 的正文以引用块开头, 检查一下发布信息是不是写到一级标题后面了`)

  const out = path.join(outDir, f.replace(/^(\d\d)-.*\.md$/, '$1-body.md'))
  fs.writeFileSync(out, `${body}\n`)
  console.log(`${path.basename(out)}  <- ${f}  ${body.replace(/\s/g, '').length} 字`)
}
