# dsh-search-submit

向搜索引擎**提交已发布 URL**（请求抓取/更新），并在 DeepSeek Harness **设置**里提供可视化配置页。

> 提交成功 **≠** 一定收录或排名。站长平台的网站所有权验证仍须在 Google / 百度等后台完成。

## 功能

| 通道 | 说明 |
|------|------|
| IndexNow | 通知 Bing 等支持 IndexNow 的引擎 |
| 百度普通推送 | 搜索资源平台 site + token |
| Google Indexing API | 可选；服务账号；对普通网页帮助有限 |

## 安装

```bash
dsh plugin --profile web add ./dsh-search-submit
# 或
dsh plugin --profile web add github:babachen/dsh-search-submit
```

安装后**重启** DSH Web，设置页 client 才会加载。

## Web 配置

1. 打开 **设置（齿轮）**
2. 左侧 **「搜索提交」**（英文界面为 **Search Submit**）
3. 填写允许域名、IndexNow / 百度 / Google 后保存

配置写入 `$DSH_HOME/settings.yaml` 的 `search-submit` 命名空间；多数项**即时生效**（首次安装插件仍需重启一次）。

### 百度 site 填写注意

接口侧更稳妥的写法是主机名，例如：

```text
www.example.com
```

不要写成带协议的 `https://www.example.com`（容易 `site init fail`）。  
推送的 URL 正文仍应使用完整 `https://...` 链接。

### 环境变量（可选）

- `INDEXNOW_KEY`
- `BAIDU_PUSH_SITE` / `BAIDU_PUSH_TOKEN`
- `GOOGLE_INDEXING_CREDENTIALS`

## 工具

| 工具 | 作用 |
|------|------|
| `search_submit_setup` | 检查配置是否齐全 |
| `search_submit_inspect` | 检查页面 / robots / sitemap |
| `search_submit_urls` | 提交 URL（可 `dry_run`） |

## 安全

- 仅允许 `allowedHosts` 中的主机
- 设置页不回显完整密钥
- 请勿把真实 token、私钥、生产域名列表提交到公开仓库
- 百度有日配额，超额会失败

## License

MIT