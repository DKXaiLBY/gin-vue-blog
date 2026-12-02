import { mount } from '@vue/test-utils'
import { NInput } from 'naive-ui'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import UploadList from './UploadList.vue'

vi.mock('@/store', () => ({ useAuthStore: () => ({ token: 'test-token' }) }))

const shots = [
  { url: '/projects/blog/1.jpg', caption: '首页终端' },
  { url: '/projects/blog/2.jpg', caption: '地铁图' },
  { url: '/projects/blog/3.jpg', caption: '' },
]

function mountList(props = {}) {
  return mount(UploadList, { props })
}

// 找到按钮文字对应的原生 button
function buttonByText(wrapper, text) {
  return wrapper.findAll('button').find(b => b.text().trim() === text)
}

describe('uploadList', () => {
  beforeEach(() => {
    window.$message = { warning: vi.fn(), error: vi.fn() }
  })

  it('按顺序渲染已有截图和各自的说明', () => {
    const wrapper = mountList({ list: shots })

    const imgs = wrapper.findAll('img')
    expect(imgs).toHaveLength(3)
    expect(imgs[0].attributes('src')).toBe('/projects/blog/1.jpg')

    const inputs = wrapper.findAll('input[placeholder^="这张图看什么"]')
    expect(inputs).toHaveLength(3)
    expect(inputs[0].element.value).toBe('首页终端')
    expect(inputs[2].element.value).toBe('')
  })

  // 旧项目没有这个字段, 编辑时不能因此打不开表单
  it('list 没传或为空时正常渲染', () => {
    expect(() => mountList()).not.toThrow()
    expect(() => mountList({ list: undefined })).not.toThrow()
    expect(mountList({ list: undefined }).findAll('img')).toHaveLength(0)
  })

  it('填写地址后点添加: 追加一项并清空输入框', async () => {
    const wrapper = mountList({ list: shots.slice(0, 1) })
    await wrapper.find('input[placeholder^="或填写"]').setValue('  /projects/blog/new.jpg  ')
    await buttonByText(wrapper, '添加').trigger('click')

    expect(wrapper.emitted('update:list')[0][0]).toEqual([
      shots[0],
      { url: '/projects/blog/new.jpg', caption: '' },
    ])
  })

  it('地址是空白时点添加不做事', async () => {
    const wrapper = mountList({ list: shots })
    await wrapper.find('input[placeholder^="或填写"]').setValue('   ')
    await buttonByText(wrapper, '添加').trigger('click')

    expect(wrapper.emitted('update:list')).toBeUndefined()
  })

  it('上传成功后把返回的地址追加进去', () => {
    const wrapper = mountList({ list: [] })
    wrapper.vm.handleUploadFinish({
      event: { target: { response: JSON.stringify({ code: 0, data: 'public/uploaded/a.jpg' }) } },
    })

    expect(wrapper.emitted('update:list')[0][0]).toEqual([{ url: 'public/uploaded/a.jpg', caption: '' }])
  })

  // 网关拦截或登录过期时响应不是成功 JSON, 不能当成图片地址存进去
  it('上传失败的响应不入列表, 并提示', () => {
    const wrapper = mountList({ list: [] })
    wrapper.vm.handleUploadFinish({ event: { target: { response: '<html>403</html>' } } })
    wrapper.vm.handleUploadFinish({ event: { target: { response: JSON.stringify({ code: 1, message: '文件过大' }) } } })

    expect(wrapper.emitted('update:list')).toBeUndefined()
    expect(window.$message.error).toHaveBeenCalledWith('文件过大')
  })

  // 断网、网关报错、登录过期时请求本身失败, 走的是 error 回调而不是 finish, 以前点了上传毫无反应
  it('请求本身失败时提示错误, 不入列表', () => {
    const wrapper = mountList({ list: [] })
    wrapper.vm.handleUploadError({ event: { target: { status: 413 } } })
    wrapper.vm.handleUploadError({ event: undefined })

    expect(window.$message.error).toHaveBeenCalledWith(expect.stringContaining('HTTP 413'))
    expect(window.$message.error).toHaveBeenCalledWith(expect.stringContaining('检查网络'))
    expect(wrapper.emitted('update:list')).toBeUndefined()
  })

  it('删除、上移下移、改说明都是发出新数组, 不改传入的那份', async () => {
    const original = shots.map(s => ({ ...s }))
    const wrapper = mountList({ list: original })

    await wrapper.findAll('button[aria-label="删除这张截图"]')[1].trigger('click')
    expect(wrapper.emitted('update:list')[0][0]).toEqual([shots[0], shots[2]])

    await wrapper.findAll('button[aria-label="下移这张截图"]')[0].trigger('click')
    expect(wrapper.emitted('update:list')[1][0]).toEqual([shots[1], shots[0], shots[2]])

    wrapper.findAllComponents(NInput)[0].vm.$emit('update:value', '改过的说明')
    expect(wrapper.emitted('update:list')[2][0][0]).toEqual({ url: '/projects/blog/1.jpg', caption: '改过的说明' })

    expect(original).toEqual(shots)
  })

  it('排头不能上移、排尾不能下移', async () => {
    const wrapper = mountList({ list: shots })

    await wrapper.findAll('button[aria-label="上移这张截图"]')[0].trigger('click')
    await wrapper.findAll('button[aria-label="下移这张截图"]')[2].trigger('click')

    expect(wrapper.emitted('update:list')).toBeUndefined()
  })

  it('到达上限后不再显示添加入口, 再添加会被拦下', async () => {
    const wrapper = mountList({ list: shots, max: 3 })

    expect(wrapper.find('input[placeholder^="或填写"]').exists()).toBe(false)
    expect(wrapper.vm.add({ url: '/x.jpg', caption: '' })).toBe(false)
    expect(window.$message.warning).toHaveBeenCalledWith('最多 3 张截图')
  })
})
