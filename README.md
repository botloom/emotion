# 抖音表情包收集器

在抖音网页端收集表情包，点击即可复制到剪贴板，方便在微信等聊天软件中使用。

![demo](demo.gif)

## 功能特点

- 🔍 **自动收集**：在抖音搜索表情包时自动收集并展示
- �️ **一键复制**：点击表情包即可复制到剪贴板
- � **支持动图**：动态表情包保持动画效果
- 🎨 **精美界面**：Apple 风格的悬浮面板设计
- ⚡ **快速响应**：点击即用，无需等待

## 技术栈

- **前端**：JavaScript + Tampermonkey（浏览器脚本）
- **后端**：Python + Flask + Pillow（图片处理）

## 安装说明

### 1. 克隆项目

```bash
git clone https://github.com/yourusername/emotion.git
cd emotion
```

### 2. 安装依赖

**使用 uv（推荐）：**
```bash
uv sync
```

**或使用 pip：**
```bash
pip install flask pillow pywin32
```

### 3. 启动后端服务

```bash
python emotion.py
```

服务将在 `http://localhost:5000` 启动。

### 4. 安装浏览器脚本

1. 安装 [Tampermonkey](https://www.tampermonkey.net/) 浏览器扩展
2. 打开 [emotion.js](emotion.js) 文件
3. 复制全部内容
4. 在 Tampermonkey 中创建新脚本并粘贴
5. 保存脚本

## 使用方法

1. 打开抖音网页版聊天页面
2. 在搜索框中输入表情包关键词（如"哈哈"、"漂亮"等）
3. 右下角会自动显示表情包收集面板
4. 点击任意表情包即可复制到剪贴板
5. 在微信或其他聊天软件中按 `Ctrl+V` 粘贴即可发送

## 项目结构

```
emotion/
├── emotion.py          # 后端服务（处理图片转换和复制）
├── emotion.js          # 浏览器脚本（收集和展示表情包）
├── pyproject.toml      # 项目配置文件
├── uploads/            # 临时文件目录
└── outputs/            # 转换后的表情包目录
```

## 工作原理

1. 在抖音搜索表情包时，脚本自动拦截并收集表情包数据
2. 右下角面板实时展示收集到的表情包
3. 点击表情包时，自动下载并转换为可用格式
4. 将文件路径复制到剪贴板
5. 在聊天软件中粘贴即可直接发送

## 注意事项

- 仅支持 Windows 系统
- 需要同时运行后端服务和浏览器脚本
- 动态表情包会转换为 GIF 格式，静态表情包转换为 PNG 格式

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！

## 联系方式

如有问题或建议，请通过 GitHub Issues 联系。
