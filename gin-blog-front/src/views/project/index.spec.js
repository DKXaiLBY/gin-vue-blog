import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import api from '@/api'
import ProjectIndex from './index.vue'

vi.mock('@/api', () => ({
  default: { getProjects: vi.fn() },
}))

// 聚光效果只在真实鼠标移动时生效, 测试里给个空实现
vi.mock('@/composables/useTiltSpotlight', () => ({
  useTiltSpotlight: () => ({ bindTilt: {} }),
}))

const shots = [
  { url: '/projects/blog/1.jpg', caption: '首页终端' },
  { url: '/projects/blog/2.jpg', caption: '地铁图' },
]

const blog = {
  id: 2,
  name: '个人博客',
  cover: '/covers/blog.svg',
  intro: '一句话介绍',
  tech_stack: 'Vue3,Go',
  url: 'http://example.com',
}

function mockProjects(list) {
  api.getProjects.mockResolvedValue({ code: 0, data: list })
}

async function mountPage(list) {
  mockProjects(list)
  const wrapper = mount(ProjectIndex)
  await flushPromises()
  return wrapper
}

function cardOf(wrapper, project) {
  return wrapper
    .findAll('[role="button"]')
    .find(c => c.attributes('aria-label') === `查看 ${project.name} 详情`)
}

async function openDetail(wrapper, project) {
  await cardOf(wrapper, project).trigger('click')
  return wrapper.find('[role="dialog"]')
}

describe('项目页', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('详情弹窗按顺序展示截图, 每张带上说明', async () => {
    const wrapper = await mountPage([{ ...blog, screenshots: shots }])
    const dialog = await openDetail(wrapper, blog)

    const section = dialog.find('section[aria-label="项目截图"]')
    expect(section.exists()).toBe(true)

    const imgs = section.findAll('img')
    expect(imgs).toHaveLength(2)
    expect(imgs[0].attributes('src')).toBe('/projects/blog/1.jpg')
    expect(imgs[0].attributes('alt')).toBe('首页终端')
    expect(imgs[1].attributes('src')).toBe('/projects/blog/2.jpg')

    expect(section.text()).toContain('首页终端')
    expect(section.text()).toContain('地铁图')

    // 有截图的弹窗放宽, 截图才看得清
    expect(dialog.find('.card-view').classes()).toContain('max-w-2xl')
  })

  it('没填说明的截图用项目名当替代文字', async () => {
    const wrapper = await mountPage([{ ...blog, screenshots: [{ url: '/projects/blog/1.jpg', caption: '' }] }])
    const dialog = await openDetail(wrapper, blog)

    expect(dialog.find('section[aria-label="项目截图"] img').attributes('alt')).toBe('个人博客 截图 1')
  })

  // 老数据没有这个字段, 空数组也没有, 两种情况都不该渲染出一块空的截图区
  it.each([
    ['空数组', []],
    ['字段缺失', undefined],
  ])('没有截图（%s）时不显示截图区, 弹窗保持原宽度', async (_, screenshots) => {
    const wrapper = await mountPage([{ ...blog, screenshots }])
    const dialog = await openDetail(wrapper, blog)

    expect(dialog.find('section[aria-label="项目截图"]').exists()).toBe(false)
    expect(dialog.find('.card-view').classes()).toContain('max-w-lg')
  })

  it('点截图放大, 再按 Esc 一次只关灯箱, 再按一次才关弹窗', async () => {
    const wrapper = await mountPage([{ ...blog, screenshots: shots }])
    const dialog = await openDetail(wrapper, blog)

    await dialog.find('button[aria-label^="放大第 1 张截图"]').trigger('click')
    // 灯箱是传送到 body 下的, 不在组件自己的 DOM 里
    const big = document.querySelector('[data-overlay-open="true"] img')
    expect(big?.getAttribute('src')).toBe('/projects/blog/1.jpg')

    await dialog.trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(document.querySelector('[data-overlay-open="true"]')).toBeNull()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)

    await dialog.trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })
})
