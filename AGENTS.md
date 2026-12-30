# 仓库贡献指南

## 项目结构

- `app.py` 负责 Flask 路由、登录认证、SQLite 会话存储和服务端事件流（SSE）。
- `GraphRAG.py` 检索古籍段落和现代文献，分配引文编号，并通过 DeepSeek 流式生成回答。
- `templates/` 存放 Jinja 页面模板，`static/` 存放脚本、样式和图片。多语言用户指南位于 `ultilization_guide/`。
- `data/TCMKG.py` 用于抽取知识三元组，`scripts/` 下的脚本负责构建 SQLite FTS5 索引。输入格式见 [数据准备说明](docs/DATA_PREPARATION.md)。

## 本地开发

使用支持 SQLite FTS5 的 Python 3.10 或更高版本。持续集成（CI）使用 Python 3.12。首次配置时，在仓库根目录用 PowerShell 执行以下命令。

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

启动前在 `.env` 中设置 `FLASK_SECRET_KEY` 和 `OPENTCM_PASSWORD`。生成回答还需配置 `DEEPSEEK_API_KEY`。检索服务依赖古籍索引，现代文献索引可选。

**两个索引构建脚本都会重建数据表，运行前请备份已有索引。**

- `python scripts/build_paragraph_kg_index.py` 根据两份以 `paragraph_id` 关联的 JSONL 文件构建古籍索引。三元组抽取脚本输出的 CSV 无法直接用作输入。
- `python scripts/build_modern_literature_index.py` 为已获授权的 PDF 文献构建索引。
- `python app.py` 启动本地服务，默认访问地址为 `http://127.0.0.1:8000/`。

## 编码规范

使用四个空格缩进。Python 函数和变量使用 `snake_case`，类名使用 `PascalCase`，常量使用 `UPPER_CASE`，类型注解沿用现有写法。JavaScript 函数和变量使用 `camelCase`。仓库暂未配置统一的格式化或静态检查工具。

修改界面文案时，同步更新简体中文（`zh-Hans`）、繁体中文（`zh-Hant`）和英文（`en`）版本。

## 测试与隐私

提交前运行以下两项 CI 检查。

- `python -m unittest discover -s tests -v` 运行单元测试。测试文件按 `tests/test_*.py` 命名，测试方法以 `test_` 开头。使用临时数据库和合成测试数据。CI 暂未设置覆盖率门槛。
- `python scripts/check_public_files.py` 检查 Git 已跟踪文件中的敏感内容。禁止提交密钥、原始语料、生成的索引和会话记录。

## 提交与合并请求

提交标题简短说明改动，例如 `fix(ui): 修复多轮对话中的引文定位`。合并请求应说明行为变化、关联相关议题并列出测试结果。涉及界面调整时附上截图。

当前工作副本已配置双推。执行 `git push origin main` 会同时推送到 GitHub 和公司 GitLab。推送前用 `git remote get-url --push --all origin` 核对目标地址，推送后分别核对两个远程仓库的提交。
