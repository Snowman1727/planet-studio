# Day 25: 背景设置

- 计划日期：2026-12-06；开发与上线日期：2026-12-23，Asia/Shanghai。
- 状态：已上线并完成线上验收。

## 交付内容

项目设置新增 `settings.background`，支持 `solid`、`stars` 和 `transparent`。旧作品
缺少该字段时默认使用 `solid`，显式非法值会被拒绝，不提升 schema 版本。

纯色背景使用当前时段的天空色；星空背景使用深色天空并显示星点；透明背景清除场景
背景，PNG 导出保留真实 alpha。PNG 跟随作品的背景设置，不再依赖单独的透明选项。
JSON、草稿恢复、本地作品库和离线 HTML 均保留背景选择。工具栏新增双语背景选择，
不增加后端、账号、API Key 或依赖。

## 测试证据

- Node 24：`npm test` 通过 **238/238**。
- `npm run build`、`git diff --check` 通过，仅有已知的 Vite 大包提示。
- 本地 Chromium：透明 PNG alpha 为 `0` 与 `1`；星空 PNG 显示星点与深色天空；
  纯色 PNG 显示当前时段天空。
- JSON 导出并重新导入后恢复 `background: "stars"`；独立 HTML 保留星空背景。
- 移动端 `390×844` 下三个背景选项无溢出、裁切或重叠，控制台无错误。

仅验收 Chromium，不声称 Safari、Firefox 或手机实机通过。

## 决策与代价

- 背景属于作品设置，不占用物件撤销历史；代价是切换背景不会撤销已完成的画笔。
- 星空背景固定显示星点，不随白天、黄昏或夜晚隐藏；代价是时段只影响纯色背景的
  天空颜色。
- 透明背景只影响显示与 PNG；JSON 和 HTML 仍保存明确的背景模式，便于重新打开。

## 部署

- 功能提交：`df6cfd6acaa2115c862f37e2d7525318080fac63`
- GitHub Actions：[run 51216166276](https://github.com/Snowman1727/planet-studio/actions/runs/51216166276)
- 构建、部署与线上验证全部成功。
- 线上页面：<https://snowman1727.github.io/planet-studio/>

QA 截图与导出文件保存在被忽略的 `output/playwright/`，不提交公开仓库。
