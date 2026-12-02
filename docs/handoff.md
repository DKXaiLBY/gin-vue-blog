# DKXaiLBY 个人博客 · 交接文档 v4

> 交接时间：2026-12-02
> 上一棒：ZCode（v3.51.1 → v3.51.2）
> 本文替代 v3（2026-10-07，git 历史可查）。接手后第一件事：通读本文 + docs/roadmap.md，然后按「交接提示词」行动
> **每次新会话开头先做线上健康检查**：本机 `curl` 首页和 `/api/front/status`，不是 200 再 SSH 看 80 端口监听。2026-11 那次博客挂了 20 天没人知道

---

## 一、项目是什么

**DKXaiLBY 的个人博客**——求职作品集网站，基于开源项目 gin-vue-blog（szluyu99）深度二开，Docker 四容器部署在阿里云 ECS。已从「上游的样子」改造为「DKX 世界观」：终端 Hero、历程地铁图、AI 助手（真模型）、AI 文章摘要、项目截图画廊、年度报告、状态页、Ctrl+K 命令面板等。

- **线上地址**：http://47.121.119.191（IP 直访）
- **管理后台**：http://47.121.119.191/admin/（密码用户自改，AI 不掌握）
- **GitHub**：https://github.com/DKXaiLBY/gin-vue-blog（origin=用户 fork，upstream=szluyu99）
- **当前版本**：v3.51.2（2026-12-02 上线并验收）
- **域名**：lbyaidkx.top（已购、已实名；现解析到旧机时被阿里云「未备案」拦截 403）。**计划迁往香港新机后启用**，境外服务器免备案。备案这条路已作废
- **部署方式**：push 到 main 触发 `.github/workflows/deploy.yml`，云端构建 web/server 镜像 → 传服务器 → `docker compose up -d`。只改文档、脚本、其他流水线时不触发（路径过滤）。耗时波动很大（实测 7 分钟到 1 小时 46 分），上线与否以该次运行的 Roll out 步骤完成时间为准
- **本机 Docker Desktop 损坏**（缺两个 iso 文件，需重装，用户未处理）。没有 Docker 时走 `scripts/v3511-build.sh`（本地编译）+ `scripts/v3511-remote-deploy.sh`（服务器增量打包）通道
- **CI**：`.github/workflows/ci.yml` 五个 job（前台、后台、Go、Docker 构建加冒烟、compose 端到端），2026-12-02 起全绿。镜像推 GHCR 是可选项，仓库变量 `PUBLISH_IMAGES=true` 才推
- **外部看门狗**：`.github/workflows/uptime.yml`，设计是每 30 分钟从 GitHub 的服务器访问 4 个探测点，连续 3 次失败判故障并邮件通知。**状态见 §四**

## 二、路径与工具速查

| 项 | 位置 |
|---|---|
| 项目根 | `D:\Projects\Personal\blog` |
| 三个应用 | `gin-blog-front`（Vue3+Vite+UnoCSS）；`gin-blog-admin`（Vue3+naive-ui）；`gin-blog-server`（Go+Gin+GORM） |
| **进度权威** | `docs/roadmap.md`（终点线、里程碑、工作协议、铁律、进度日志） |
| 陷阱清单 | 本文档 §六（34 条，动工前必读） |
| 文章草稿 | `docs/article-drafts/`（4 篇定稿；`publish/` 里是可直接粘贴的纯正文；`references/` 是 khazix-writer 文风 skill 副本） |
| 面试演示脚本 | `docs/demo-script.md` |
| 香港迁移图纸 | `docs/m3-domain-prep.md`（v2） |
| 线上数据备份 | 本机 `D:\Projects\Personal\blog-server-backups\`（按日期分目录，仓库外） |
| pnpm | `~/.local/bin/pnpm`（corepack） |
| Go | `%LOCALAPPDATA%\Programs\go\bin`（Git Bash 里写 `/c/Users/DKX/AppData/Local/Programs/go/bin`，`$LOCALAPPDATA` 拼出来的路径 bash 不认）；swag：`~/go/bin/swag.exe` |
| gh CLI | **在本目录必须带 `-R DKXaiLBY/gin-vue-blog`**，不带会指到上游仓库 |
| 服务器 | root@47.121.119.191（SSH 免密），Ubuntu 24.04，2核1.6G/40G。**宝塔 SSH 频率防护还在，尽量单连接** |
| 服务器代码 | `/opt/blog`；compose 在 `/opt/blog/deploy/start`；密钥同目录 `.env.secrets`（含 AI_API_*，不进仓库） |
| 容器 | gvb-web / gvb-server / gvb-mysql / gvb-redis（博客）；lovegirl-* 是用户另一个项目，不要动 |
| 定时备份 | 服务器 `/opt/blog/backup.sh`（每日 3 点，/opt/backups 7 天轮转）；手动备份在 `/opt/backups/manual/` |

## 三、秋招就绪计划（长期目标，七项清单制）

终点线：①HTTPS 新域名可访问 ②AI 助手真数据+摘要 ③项目截图全部真实 ④技术文章≥5 篇 ⑤Lighthouse≥90 ⑥测试全绿+lint 零错误 ⑦3 分钟演示脚本。**状态以 docs/roadmap.md 为准**（2026-12-02：②⑥⑦ 达成；③④进行中；①等香港新机；⑤停在 75 分，差首屏打字动画的取舍）。

版本纪律：里程碑=新版本，授权即发布（CHANGELOG + tag `vX.Y-stable` + 部署 + 线上验收）。

## 四、⚠️ 当前卡点（按优先级）

1. **等香港新服务器**（用户购买中，旧机约 2026-12-09 到期）。到位后一次冲刺 M3/v3.49：迁移 → 切解析 → 签 HTTPS → sitemap/robots/OG 图里的旧 IP 统一换域名。**LoveGirl 的数据只在旧机上**，到期会一起没，那是用户自己的项目，提醒即可。新机建议不装宝塔、用系统 nginx + systemd 开机自启（旧机 nginx 没开机自启是 11 月事故的直接原因，旧机上至今未加固）
2. **看门狗的定时触发从未生效**（`schedule` 事件运行数一直是 0）。已查清原因：**GitHub 官方文档写明「公开仓库被 fork 时，定时触发的 workflow 默认禁用」**，本仓库是 fork。已排除的其他可能：workflow 状态是 active、在默认分支上、Actions 权限正常、cron 表达式有效、官方文档对 fork 的 schedule 没有别的限制。已试过且**无效**的办法：把 cron 从整点半点挪开；用 `gh workflow disable/enable`（接口显示 active 但不会开始跑）；加一个每分钟触发的探针 workflow（同样零运行，已删）。检查逻辑本身没问题，手动触发四个探测点全绿。**需要用户做的（二选一）**：①登录 GitHub 打开仓库 Actions 页面，点「Uptime check」里的 Enable workflow（或页面顶部关于 fork 的横幅里的启用按钮），社区反馈这种方式可能过段时间又被禁用；②更稳的做法是把定时任务放进一个完全属于自己的非 fork 小仓库（推荐，需用户点头，AI 两分钟能建好）。**在看到第一次定时运行之前，不能对外说「博客挂了会通知我」**
3. **文章等用户校准后自行发布**：4 篇定稿都在 `docs/article-drafts/`，发布步骤在该目录 README。用户多次没看，被问到时主动指路，不要替他发
4. Lighthouse 性能 90 未达（75），差首屏终端打字动画的取舍，等用户拍板

## 五、立即待办

1. 看门狗定时触发：等用户选方案（网页上点启用，或新建非 fork 小仓库），之后用 `gh run list -R DKXaiLBY/gin-vue-blog --workflow uptime.yml` 确认出现 event 为 schedule 的运行，再回头给第 4 篇文章草稿补一两句、放开演示脚本里的相关提醒
2. 等用户给香港新机 IP → 开 M3/v3.49
3. 每次会话开头做健康检查；`gh run list -R DKXaiLBY/gin-vue-blog --limit 5` 看最近一次 CI 和部署是否成功
4. 用户校准完文章后提醒发布节奏（隔 2~3 天一篇）

## 六、⚠️ 陷阱清单（34 条，动工前必读）

### v3.45.1 前旧账（精华版，全文见 git 历史里 handoff v2）

1. eslint --fix 会把 `:src="'/xxx'"` 字面量绑定转回静态 src → vitest 全崩；public 资源一律 script 常量再 `:src="CONST"`
2. Vue Transition 在被遮挡的后台标签页冻结（rAF 节流）；IAB 里 setTimeout 被钳 1s+；**排查环境先于排查代码**
3. Vue3 setup 漏导入不报错、组件静默不渲染——用「后续兄弟组件正常渲染」反常点定位
4. 追加 YAML/配置段必须确认前一行有换行（曾有 `falseAI:` 连写炸掉 server 循环重启）
5. mysqldump 恢复：dump 自带 CREATE DATABASE+USE，灌「临时库」实际覆盖正式库；验证用 utf8mb4（latin1 乱码是假象，HEX 才作数）
6. Windows 端口排除范围吞 dev 端口（EACCES）→ 换 5500/5199 等
7. eslint Windows 段错误（exit 139）→ `node node_modules/eslint/bin/eslint.js` 直跑，整目录跑随机崩就按改动文件清单逐个跑
8. git push 失败=家宽阻断 → 循环重试（`timeout 120 git push origin main`，最多 4~6 次，间隔 10 秒一般就过）；报错要看具体内容，别默认当网络问题
9. Docker Desktop 空闲自动退出 → PowerShell Start-Process 拉起等引擎（**现已损坏，见 §一**）
10. 宝塔 SSH 频率防护：高频连接触发**长惩罚期**（实测 1h+）。改线上数据用单连接（做法见第 34 条）
11. 服务器上 lovegirl 系容器 / MongoDB / `/opt/love-girl` 是用户另一个项目，不要动（番茄相关已于 2026-11-24 按用户指令删除，铁律里的 `/opt/tomat` 从未存在）
12. IAB（内置浏览器）测试：Playwright fill/press 常不触发页面 keydown，用 evaluate→cua；后台标签页动画冻结是假象；**clip 截图坐标系是文档级**，验证用整页截图
13. SPA 导航中断类故障：首页注入 console.error/window.onerror/unhandledrejection 钩子，再用 router.push 复现——整页 goto 会丢现场
14. 路由 meta 深链进入时 watch 不触发初始值，需 onMounted 主动拉数据

### 2026-10-05~07 新增

15. **本站是 history 路由**：文章 URL 是 `/article/:id` **没有 # 前缀**
16. **MySQL `desc` 是保留字**：GORM 手写 Select/Where 列名必须反引号
17. **推理模型（glm-4.7-flash）思维链计入 max_tokens**；该模型免费档常过载（429），线上用的是 glm-4-flash；模型切换改服务器 `.env.secrets` 的 AI_MODEL
18. **bash heredoc 转义会丢层**：含 `\n` 字面量的 JS/Go 字符串修改用 Edit 工具；`node -e '…'` 里一出现单引号就炸，稍长的脚本写成文件再跑
19. **Lighthouse 无需装 Chrome**：`CHROME_PATH=Edge` + `npx lighthouse` headless 可跑
20. **本机 curl 对域名解析受 Clash TUN/fake-ip 影响**；测 IP 可通，测域名用 `curl --resolve` 或浏览器
21. **用户贴的长 hex.secret 格式字符串 = 智谱 API key**（不是 DNS 凭证），先问清用途再定性
22. **版本 tag 必须在部署完成后立即打**；文档回填与 tag 同一轮
23. **判断「线上是否已更新」**：看首页入口文件 hash 是否等于本地构建产物，或进容器 grep；懒加载 chunk 里的特征串不能只 grep 入口 JS
24. **含中文的输出别用 `cut -c` / `sed` 截断**（切出非法 UTF-8，整段输出乱码）：落文件后用 Read 工具看，或在 SQL 里 `LEFT()`

### 2026-12-02 新增

25. **`gh` 在本目录默认指向上游仓库 szluyu99**：查运行记录、触发 workflow 必须带 `-R DKXaiLBY/gin-vue-blog`，否则看到的是别人的流水线
26. **workflow 的 `run:` 脚本里不要用 `${{ }}` 插值拼带引号的值**：`'"code":0'` 拼进去引号错配，站点正常也判故障（每 30 分钟一封误报）。值一律走 `env:`；注释里出现字面量 `${{ }}` 也会被解析。写完 workflow 要**手动触发一次看真实结果**，语法通过不等于逻辑正确
27. **主题色带透明度**：UnoCSS 主题色要写成 `rgb(var(--x-rgb) / <alpha-value>)`，`bg-primary/10` 才真带透明度，直接 `var(--x)` 会静默变成实心色。前台 `--c-primary-rgb`/`--c-accent-rgb` 在 `src/styles/index.css`（明暗各一套，手写）；后台由 `setupThemeVars` 自动写 `--*-color-rgb`。前后台各有一份 `src/uno-theme.spec.js` 锁住生成结果。**改品牌色必须同时改颜色和分量**
28. **vitest（jsdom）里 `import.meta.url` 不是 file 协议、`URL` 是 jsdom 的**：读文件用 `path.resolve(process.cwd(), …)`，和 vitest.config.js 的别名保持一致
29. **Mimosa 安全钩子会把正则的 `.exec(` 当成命令执行拦下**：改用 `String.prototype.match`。被拦后按它的建议换等价写法，不要绕。命令行里含 PASSWORD 字样也会被拦（从容器 env 取，见第 34 条）
30. **IAB 不出帧时的三种假象**（窗口被遮挡时出现，`requestAnimationFrame` 完全停摆）：①SPA 跳转卡在离场动画（元素带 `page-leave-from page-leave-active`），整页加载或直接操作组件实例绕开；②`loading="lazy"` 的图片不加载，手动 `img.loading='eager'` 并重设 `src`；③已加载的图片不重绘，重设 `src` 触发一次。截图前注入全局样式把 animation/transition 时长压到 .001s
31. **自动部署的后端重启会自动迁移表结构**（`DbAutoMigrate: true`）：加了字段的版本上线后不需要手动 ALTER，`deploy/migrate-*.sql` 只是备用
32. **后台测试能在 Windows 本机全跑的前提**是模板里没有静态 `src="/..."`（Logo 已改常量绑定）。新写模板图片照约定来，否则整套后台测试直接炸
33. **单条 SSH 连接改线上数据**：脚本写到本机文件 → `tr -d '\r' < 脚本 | ssh root@host 'bash -s' > 本机日志`。脚本里凡是吃 stdin 的命令（`docker exec -i … mysql`）必须用 heredoc 或 `< 文件` 喂，否则会把脚本正文吃掉；备份 dump 用 `echo` 标记夹住打印到 stdout，本机再从日志里截出来落盘；每条 UPDATE 带条件守卫并用 `-vv` 回显影响行数；MySQL 凭证用 `docker exec gvb-mysql sh -c 'p=$(env | grep "^MYSQL_ROOT" | cut -d= -f2-); mysql -uroot -p"$p" …'`，客户端带 `--default-character-set=utf8mb4`
34. **GitHub 对 fork 仓库默认禁用定时触发**（官方文档原话：When a public repository is forked, scheduled workflows are disabled by default）。本仓库是 fork，`uptime.yml` 这类 `on: schedule` 的 workflow 一次都不会自己跑，而 push、手动触发完全正常，workflow 状态还显示 active，`actions/permissions` 也是 enabled，接口层面看不出任何异常。**新写或修改带定时触发的 workflow，不能以「语法通过、手动触发通过」当成它会在跑**，必须用 `gh api "repos/<repo>/actions/runs?event=schedule"` 看到真实的定时运行记录才算数。网页上的启用按钮或非 fork 仓库才是出路，见 §四

## 七、协作偏好（用户特性，必须遵守）

- 通俗中文；**方案先行**，动代码前用户确认；**多选项+每个决策附推荐答案**。选项面板（AskUserQuestion）他常常不答，改成文字列编号选项更顺
- 用户觉得丑/花里胡哨立即停（v3.45 视觉终态；动效只做调音与反馈）。**UI/设计类决策要配可视化效果图**，纯文字方案他选不出来
- **可交互原型式提案**最有效（做出来让他亲手玩）
- 长任务用户会给「一次性做完+对抗性审查」授权：完成后开独立敌意 Agent 挑刺，修复后再部署
- 密码类敏感操作与后台设置用户自己做；AI key 类凭证只进服务器 `.env.secrets`，仓库零字面量
- 文章一律 khazix-writer 文风（skill 副本 docs/article-drafts/references/，写前重读并跑四层自检）；情绪体感描写是还原的，必须提示用户校准；**正文不带一级标题**（页面横幅已显示标题）
- 用户会临时插话更正方向，mid-turn 消息优先级最高；他说「先讨论」就绝不动代码
- 他说「把服务器的内容延后」指的是迁移/域名/性能配置这类服务器侧工程，不是禁止碰服务器；涉及不可逆的线上操作仍然先问

## 八、交接提示词（新会话直接粘贴）

```
【DKX 博客 · 秋招就绪计划 · 交接提示词 v5】

你是 DKXaiLBY 博客项目（D:\Projects\Personal\blog）的长期执行者，刚从上一棒 AI 接手。先读文档再动手：

◆ 阅读顺序（5 分钟）
1. docs/roadmap.md —— 终点线七项、里程碑状态、版本发布纪律、进度日志（唯一进度权威）
2. docs/handoff.md §四~§六 —— 当前卡点、立即待办、34 条陷阱清单
3. 本提示词剩余部分

◆ 第一件事
线上健康检查：curl http://47.121.119.191/ 和 /api/front/status 都要 200；gh run list -R DKXaiLBY/gin-vue-blog --limit 5 看最近一次 CI 与部署。

◆ 总目标
把博客（gin-vue-blog 深度二开，线上 http://47.121.119.191，站名 DKXaiLBY）打造成面试里能讲 30 分钟、每个细节经得起追问的求职作品集。灵魂原则：好看过剩、有用欠账，一切以「有用」优先。

◆ 当前进度锚点（2026-12-02 交接时）
- 线上 v3.51.2：项目截图画廊、主题色透明度修复、文章页单标题已上线验收；CI 五个 job 全绿
- 终点线 ②⑥⑦ 达成；③「个人博客」已有真实截图，LoveGirl/SparkKeeper 等项目做完再补；④线上 1 篇 + 草稿 4 篇等用户校准发布；⑤性能 75 分等用户拍板；①等香港新机
- 看门狗的定时触发在 fork 仓库里从未生效，结论见 roadmap 12-02 日志，未确认前不要假设它会告警
- 旧服务器约 2026-12-09 到期，香港新机由用户购买；LoveGirl 数据只在旧机上

◆ 节奏与授权
每个里程碑一次 2~5 小时冲刺，一次授权内做完：备份 → 施工 → 自验 → 敌意审查 Agent → 修复 → 推送部署 → 线上验收 → 打 tag → 回填 roadmap。

◆ 铁律
动代码前 git tag 备份；文章按 khazix-writer 文风；密码与后台操作用户自己做；gh 命令带 -R DKXaiLBY/gin-vue-blog；服务器上 lovegirl 系不要动；改线上数据走单连接并先备份；34 条陷阱见 docs/handoff.md §六。
```
