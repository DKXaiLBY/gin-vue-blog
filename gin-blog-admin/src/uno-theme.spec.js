import { createGenerator } from 'unocss'
import { describe, expect, it } from 'vitest'
import unoConfig from '../uno.config.js'

// 主题色曾经直接写成 var(--primary-color), 没给透明度留位置, 于是 hover:bg-primary/8 这类写法
// 的透明度被静默丢掉: 仪表盘的柱状图和两处列表行, 一悬停就是整块实心色。

async function generate(classes) {
  const uno = await createGenerator(unoConfig)
  const { css } = await uno.generate(classes, { preflights: false })
  return css
}

describe('主题色带透明度的写法', () => {
  it('透明度要落在生成的样式里', async () => {
    const css = await generate('hover:bg-primary/8 hover:bg-primary/80 bg-info/10 bg-error/20')

    expect(css).toContain(':hover{background-color:rgb(var(--primary-color-rgb) / 0.08);')
    expect(css).toContain(':hover{background-color:rgb(var(--primary-color-rgb) / 0.8);')
    expect(css).toContain('background-color:rgb(var(--info-color-rgb) / 0.1);')
    expect(css).toContain('background-color:rgb(var(--error-color-rgb) / 0.2);')
  })

  it('不带透明度的写法仍是实心色', async () => {
    const css = await generate('bg-primary text-primary')

    expect(css).toContain('--un-bg-opacity:1;background-color:rgb(var(--primary-color-rgb) / var(--un-bg-opacity));')
    expect(css).toContain('--un-text-opacity:1;color:rgb(var(--primary-color-rgb) / var(--un-text-opacity));')
  })
})
