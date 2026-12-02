// 文章文风自检: khazix-writer 的 L1 硬性规则(自动扫描层)。
// 在草稿目录下运行: node l1-check.mjs .
// 只覆盖 L1(禁用词 / 禁用标点 / 罗列与加粗); L2~L4(节奏、内容、活人感)要靠人读, 见 references/khazix-writer-SKILL.md。
// 另外给出字数、一句话短段数量和口语词组命中数, 方便对照 L2 的要求(一句话独立成段 >= 3, 口语词组 8~10 个)。
import fs from 'node:fs'
import path from 'node:path'

const dir = process.argv[2] ?? '.'
const files = fs.readdirSync(dir).filter(f => /^\d\d-.*\.md$/.test(f)).sort()
if (files.length === 0) {
  console.log(`在 ${path.resolve(dir)} 里没找到形如 01-xxx.md 的草稿`)
  process.exit(1)
}

const banned = ['说白了', '意味着', '本质上', '换句话说', '不可否认', '综上所述', '总的来说', '值得注意的是', '不难发现', '让我们', '接下来让我们', '在当今', '随着']
const punctuation = [['：', '全角冒号'], ['——', '破折号'], ['\u201c', '左双引号'], ['\u201d', '右双引号'], ['"', '直双引号']]
const colloquial = ['坦率的讲', '说真的', '其实吧', '你想想看', '我跟你说', '怎么说呢', '回到', '你看', '而且吧', '你猜', '说实话', '= =', '。。。', '？？？', '愚钝如我', '我是真的觉得', '反正我觉得', '我认了', '不敢细想', '不死心', '扎心']

let totalHits = 0
for (const f of files) {
  const lines = fs.readFileSync(path.join(dir, f), 'utf8').split('\n')
  const h1 = lines.findIndex(l => l.startsWith('# '))
  if (h1 === -1) {
    console.log(`${f}\n   没找到一级标题, 跳过`)
    continue
  }
  const body = lines.slice(h1 + 1).join('\n').trim()
  // 代码不按行文规则算: 先去掉围栏代码块和行内代码, 只扫正文
  const prose = body.replace(/```[\S\s]*?```/g, '').replace(/`[^`\n]*`/g, '')
  const hits = []

  for (const w of banned) {
    let i = -1
    while ((i = prose.indexOf(w, i + 1)) !== -1)
      hits.push(`词「${w}」`)
  }
  for (const [ch, name] of punctuation) {
    let i = -1
    let n = 0
    while ((i = prose.indexOf(ch, i + 1)) !== -1)
      n++
    if (n)
      hits.push(`${name}x${n}`)
  }
  const asciiColon = (prose.match(/[\u4e00-\u9fa5]\s*:/g) || []).length
  if (asciiColon)
    hits.push(`中文后紧跟半角冒号x${asciiColon}`)
  const bullets = prose.split('\n').filter(l => /^\s*[-*+]\s/.test(l)).length
  if (bullets)
    hits.push(`bullet行x${bullets}`)
  const bold = (prose.match(/\*\*/g) || []).length / 2
  if (bold)
    hits.push(`加粗x${bold}`)

  const paras = body.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
  const shortAlone = paras.filter(p => /[\u3002？！]$/.test(p) && !/[\u3002？！]\s*\S/.test(p) && p.length <= 40).length
  const chars = prose.replace(/\s/g, '').length
  const collo = colloquial.filter(w => prose.includes(w))

  totalHits += hits.length
  console.log(`${f}\n   字数(去空白)=${chars} | 段落=${paras.length} | 一句话短段≈${shortAlone} | 口语词组命中=${collo.length} [${collo.join('、')}]\n   L1 命中: ${hits.length ? hits.join(', ') : '零命中 ✅'}`)
}
process.exit(totalHits > 0 ? 1 : 0)
