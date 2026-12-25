# Folio Brief

把项目笔记变成一份能继续修改的 PowerPoint。为需要临时做方案、周会和教学分享的人设计。运行在 Anna 的应用窗口内。

![Folio Brief 编辑器](assets/studio.png)

## 体验路径

1. 先点「体验示例」，无需模型即可试用。选第二页，将并列卡片切换为重点清单，换色后放映。左右键翻页，Esc 返回。
2. 回到首页输入主题、粘贴材料或导入 UTF-8 的 TXT / Markdown 文件。选择听众、3–8 页、中文或英文，然后生成。
3. 点缩略图逐页修改。要点支持「短标题｜说明」。拖动缩略图或用上下箭头排序，可增删、复制、撤销和重做。最多编辑 12 页。
4. 需要压缩篇幅时，点「AI 精简」仅提交当前页。核实模型输出后导出 .pptx。PowerPoint 中的文字、形状和演讲备注均可编辑，文字按预排版行拆成文本框。

![创建演示稿](assets/start.png)

## 工程选择

- **模型只负责内容**。AnnaAppRuntime 的 llm.complete 一次生成整个 JSON 数组，关闭额外推理，输出预算按页数设定，优先考虑成本。单页改写有独立上限。请求期间阻止重复点击，格式检查失败保留原稿，不自动重试。平台返回时显示本次消耗或 token 数。
- **两端共享布局**。src/render.js 在 960 × 540 坐标下计算文字宽度、行数、字号与图形位置。同一组元素由 HTML 与 PptxGenJS 分别渲染。五种结构配四组主题，换色及导出均无需调用模型。使用微软雅黑，目标电脑字体替换可能导致差异。长段落会缩小字号，建议拆页。
- **最小权限**。无自建服务、API 密钥、外部 CDN 或额外 Executa。仅主动生成时发送用户材料，模型返回值按文本处理。草稿通过 Anna 应用存储保存最近五份。本地独立预览只使用 localStorage。生成前的输入不会跨会话保存。浏览器下载受限时，用户可主动上传生成的文件到 Anna 获取临时链接。

## 开发与验证

Node.js 22+，npm。开发模拟器另需 uvx。使用项目锁定的 Anna CLI。

```sh
npm ci
npx playwright install chromium
npm test
npm run dev
```

安装了 Chrome 时可在 PowerShell 设置 `$env:CHROME="1"` 跳过 Chromium 下载。测试覆盖 Anna 严格校验、离线浏览器交互、移动端宽度、存取、PPTX 内部文本和备注、模拟 SDK 请求次数及异常响应。测试不调用真实模型。只查看本地 UI 时，运行 `npm run build` 后打开 bundle/index.html。

## Anna staging

```sh
npx anna-app login --host https://staging.anna.partners
npm run validate
npx anna-app apps push --account https://staging.anna.partners
npx anna-app apps sync-meta --account https://staging.anna.partners
npx anna-app dev --llm-account https://staging.anna.partners --llm-app-slug folio-brief
```

真实模式下生成会消耗账号额度。先用三页短提案检查生成、保存、导出，再按版本流程 cut、submit-review。通过审核后 release。使用自己的账号派生项目时，请修改 app.json 中的 slug、项目地址及应用名称。

参考 [Anna Developer Hub](https://staging.anna.partners/developers) · [LLM 与 Agent](https://staging.anna.partners/developers/apps/llm-and-agent) · [UI Bundle](https://staging.anna.partners/developers/apps/app-ui-bundle)。

