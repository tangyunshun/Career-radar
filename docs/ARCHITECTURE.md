# Career-radar 架构与接口

## 数据与落盘

项目版默认使用 `data/workbench/career-store.sqlite`，Electron 会话放在 `data/workbench/browser` 下。打包安装或项目目录不可写时回到系统用户目录。`openStore` 接收 WebAssembly SQLite 驱动，将业务分到六张表，表内按记录 ID 存放数据。成功的事务先提交，再导出到同目录临时文件并替换正式文件。首次启动可将旧 JSON 迁入新库，旧文件作为备份保留。

| 接口 | 职责 |
| --- | --- |
| `openStore(path, openDatabase)` | 初始化或读取现有数据。主进程传入 SQLite 驱动，测试可使用 `:memory:` |
| `updateProfile(body)` | 保存技能、城市、薪资底线、排除公司与排雷词 |
| `ingest(source, kind, rows)` | 统一写入网页、文章、小程序岗位并返回新增、更新和拒绝数量 |
| `list(query, profile, pageSize, scored)` | 应用粗排与筛选，返回当前列表窗口 |
| `changeTracking(id, fields)` | 保存投递状态、备注和跟进日期 |
| `getSetting('ranking:' + profileId)` | 读取画像对应的精排记录。单条结果包含分数、亮点、风险和处理状态 |

岗位的 `references` 保留来源标识、原始链接、可用的投递与联系链接及来源内岗位编号。跨来源指纹用规范化后的公司、岗位名和地点生成。文章内优先用原文岗位编号，缺少编号时用原文 URL 与岗位指纹组合。职位资料补充后保留同一岗位已有的跟进记录。网页每次完成一页，岗位写入与下一页游标在一个事务中提交。

## 会话与外部配置

下载或复制 [配置模板](../config/adapter.template.json)，用实际获许可的来源、登录信号、规则和地址替换示例值，再在「来源与账号」导入。配置文件内可填写真实站点信息，通用的 JavaScript 模块按配置读取。

- `desktop/sessions.mjs` 为每个来源创建独立的 `persist:<来源 ID>`。登录、采集和内置投递使用相同来源的分区。
- `loginUrl` 指向原站登录页。`loginCookie` 可标记真实登录凭据。`loginStatusUrl` 可指定检查凭据的同源业务页。未配置 `loginCookie` 时，`loginSuccessPath` 可作为当前运行中的登录辅助信号。
- 扫码在原站窗口完成。原站窗口的「登录完成」和来源面板的「我已登录」会刷新同一分区并记录本人确认时间。对配置了凭据名称的来源，确认前检查原站凭据。跨重启登录效果取决于真实站点凭据的有效期。
- 同一来源打开的浏览窗口可继续使用。`clip/source` 按来源提取指定窗口的当前页，`clip/link` 为来源详情链接生成核对稿。两条路径都使用统一的岗位入库接口。

在工作台前端调用：

```js
const off = window.careerDesktop.onAccounts(({ id, state }) => {
  console.log(id, state);
});
await window.careerDesktop.request('login', { id: selectedSourceId });
// 用户确认已在原站登录后调用：
await window.careerDesktop.request('login/confirm', { id: selectedSourceId });
// 页面卸载时调用 off()。
```

## 本机提取与人工接管

`validateAdapter` 检查 JSON 规则和 HTTPS 域名。`startScheduler` 依次执行任务，按来源域名安排访问，相邻访问间隔随机为 3000 至 7000 毫秒。授权网页默认会平滑滚动一次。直接授权 JSON 接口可作为独立来源。允许携带来源会话时，在接口规则里显式设置 `feed.useSession`。

获许可且配置 `network` 后，自动同步窗口和用户打开的原站窗口都会在导航前订阅指定地址的 XHR 或 Fetch 响应。提取时先确认没有原站验证。完整职位 JSON 可直接使用，空白字段用同一岗位链接对应的可见字段补齐，无有效 JSON 时使用页面规则。自动同步在每页结束后解绑，原站窗口在导航时清空旧响应，关闭窗口时解绑。

遇到原站要求验证时，调度器保存当前状态，置顶并显示窗口，同时发出 `task-attention`。用户可在原站窗口菜单或任务面板点击继续。等待满五分钟后，当前页游标保留，窗口销毁，任务变为挂起。恢复时复用该来源的分区，并从尚未完成的页面继续。任务结束、主动取消和退出应用都会释放隐藏窗口。

## 多渠道与匹配

- 网页提取和直接授权接口都输出标准岗位行。
- 文章规则设为 `article: true` 后，用户提交文章原址、正文或截图。每次获得模型授权后才提取信息。核对页列出能确认的原站投递入口。
- 链接规则用 `parameters` 指定小程序分享链接里的参数名。保留分享原址，并保留规则能识别的岗位或投递地址。

本地按城市、薪资底线和排雷词等硬条件过滤。符合条件的岗位进入精排。模型请求共用最多三个并发名额，通过严格结构化输出校验 `score`、`highlights` 与 `risks`。每日额度保护会在发请求前预留预算。额度不足时使用本地匹配分，已获取的岗位仍可浏览和跟进。

## IPC 与看板

| IPC | 方向与用途 |
| --- | --- |
| `career:request` | 渲染进程调用主进程的画像、账户、规则、任务、列表、详情与跟进接口 |
| `accounts`、`clip/source`、`clip/link` | `career:request` 操作。返回来源状态和岗位计数，提取指定来源的页面或接收详情链接 |
| `career:capture`、`career:save-clip` | 请求提取当前页、提交核对过的岗位 |
| `account-updated`、`tasks-updated`、`task-attention` | 主进程推送登录状态、任务进度与人工验证提示 |
| `ai-score-updated` | 带顺序版本的单条评分推送。看板按岗位 ID 更新卡片 |
| `career:diagnostics` | 返回采集窗口、人工接管定时器与 Electron 进程内存快照 |

看板每次最多读取 24 条；滚动时复用列表窗口。职位详情可选择内置隔离会话或系统默认浏览器打开申请入口。打开入口只记录跳转，实际投递状态由用户在原站操作后确认。

