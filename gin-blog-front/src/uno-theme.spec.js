import fs from 'node:fs'
import path from 'node:path'
import { createGenerator } from 'unocss'
import { describe, expect, it } from 'vitest'
import unoConfig from '../uno.config.js'

// 主题色曾经直接写成 var(--c-primary), 没给透明度留位置, 于是 bg-primary/10、ring-primary/40
// 这类写法全部退化成实心色: 首页问候胶囊紫底紫字, 文字直接消失。这个在页面数据层面看不出来,
// 只有真看画面才能发现, 所以在这里锁住生成结果。

// 路径按项目根拼(与 vitest.config.js 的别名一致): jsdom 环境下 import.meta.url 不是 file 协议
const THEME_CSS = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/index.css'), 'utf-8')

// #RRGGBB => "r g b"
function hexToRgb(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/.{2}/g)
    .map(channel => Number.parseInt(channel, 16))
  return `${r} ${g} ${b}`
}

// 取某个选择器块里声明的自定义属性
function themeVars(selector) {
  const start = THEME_CSS.indexOf(`${selector} {`)
  const body = THEME_CSS.slice(start, THEME_CSS.indexOf('}', start))
  return Object.fromEntries(
    [...body.matchAll(/--([\w-]+):([^;]*);/g)].map(([, name, value]) => [name, value.trim()]),
  )
}

async function generate(classes) {
  const uno = await createGenerator(unoConfig)
  const { css } = await uno.generate(classes, { preflights: false })
  return css
}

describe('主题色带透明度的写法', () => {
  it('透明度要落在生成的样式里', async () => {
    const css = await generate('bg-primary/10 ring-primary/40 bg-accent/20 hover:bg-primary/80')

    expect(css).toContain('background-color:rgb(var(--c-primary-rgb) / 0.1)')
    expect(css).toContain('--un-ring-color:rgb(var(--c-primary-rgb) / 0.4)')
    expect(css).toContain('background-color:rgb(var(--c-accent-rgb) / 0.2)')
    expect(css).toContain(':hover{background-color:rgb(var(--c-primary-rgb) / 0.8);')
  })

  it('不带透明度的写法仍是实心色', async () => {
    const css = await generate('bg-primary text-primary border-primary')

    expect(css).toContain('--un-bg-opacity:1;background-color:rgb(var(--c-primary-rgb) / var(--un-bg-opacity))')
    expect(css).toContain('--un-text-opacity:1;color:rgb(var(--c-primary-rgb) / var(--un-text-opacity))')
    expect(css).toContain('--un-border-opacity:1;border-color:rgb(var(--c-primary-rgb) / var(--un-border-opacity))')
  })
})

// 颜色和它的 RGB 分量是两份手写的值, 改了其中一份忘改另一份, 淡底色就会变成别的颜色
describe('品牌色与 RGB 分量保持一致', () => {
  it.each([
    [':root', '亮色'],
    ['html.dark', '暗色'],
  ])('%s 主题', (selector) => {
    const vars = themeVars(selector)

    for (const color of ['primary', 'accent']) {
      expect(vars[`c-${color}-rgb`]).toBe(hexToRgb(vars[`c-${color}`]))
    }
  })
})
