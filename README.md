# user.css

为网页正文、代码和表情符号设置字体。样式会根据页面或段落的语言标记，为简体中文、繁体中文和日文选择对应的字形。

## 安装

先安装浏览器扩展 [Stylus](https://add0n.com/stylus.html)，再根据喜欢的代码字体选择一个版本，点击链接安装。两个版本只有代码首选字体不同。

- [安装 Source Code Pro 版](https://github.com/SDLMoe/user.css/raw/master/hiragino-sourcecodepro.user.css)
- [安装 JetBrains Mono 版](https://github.com/SDLMoe/user.css/raw/master/hiragino-jbmono.user.css)

> [!NOTE]
> **Firefox 用户注意**
>
> 在隐私窗口中，或将「增强型跟踪保护」设为「严格」时，Firefox 的[指纹保护](https://support.mozilla.org/zh-CN/kb/firefox-protection-against-fingerprinting)可能会拦截已安装的 SF Pro Text、JetBrains Mono 等字体，导致英文正文或代码回退到冬青黑体。
>
> Firefox 无法单独给一条 Stylus 样式授权。在 `about:config` 的 `privacy.fingerprintingProtection.overrides` 中添加 `-FontVisibilityBaseSystem,-FontVisibilityLangPack` 会对**所有网站**放宽字体限制，降低防指纹保护。

## 所需字体

样式只使用本机字体，不会自动下载字体。按常用语言和所选版本安装即可。遇到字体未安装或缺字时，浏览器会依次尝试备用字体。

- **西文正文**使用 [SF Pro Text](https://developer.apple.com/fonts/)。
- **代码**使用与所选版本对应的 [Source Code Pro](https://github.com/adobe-fonts/source-code-pro) 或 [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono)。
- **表情符号**优先使用 [Twemoji Mozilla](https://github.com/mozilla/twemoji-colr)，再依次尝试 Apple Color Emoji 和 Segoe UI Emoji。

### 对话和百科站点

Claude、ChatGPT 和 Gemini 的回答正文使用衬线字体。提问、消息输入框和界面使用无衬线字体。

维基百科、维基词典和维基文库的所有语言版本（含移动版）以及[萌娘百科](https://zh.moegirl.org.cn/)整站使用衬线字体。页面或段落的语言标记决定字体选择。

- 简体中文、繁体中文和日文使用下表中的衬线字体。
- 其他语言的半角和全角英文字母与数字在正体下优先使用筑紫明朝（FOT-TsukuMin Pr6N）。标点、其他字符及缺字依次回退到 Georgia、Times New Roman 和浏览器默认衬线字体。

代码使用所选版本的等宽字体。样式将代码中的西文缩放至 91.667%，将简繁中文和日文的冬青黑缩放至 110%，让一个全角字符约占两个半角字符的位置。请安装所选代码字体的常规、粗体、斜体和粗斜体。缺字或浏览器限制本机字体访问时，备用字体的字宽可能不同。

### 中文和日文字体

一般网页使用无衬线字体。括号内列出样式使用的字重。

| 语言 | 无衬线字体 | 衬线字体 |
| --- | --- | --- |
| 简体中文 | Hiragino Sans GB Std（W0–W6） | 文鼎书苑宋（见下表） |
| 繁体中文 | Hiragino Sans TC（W3、W6） | 文鼎書苑宋（见下表） |
| 日文 | Hiragino Kaku Gothic StdN（W0–W9）和 Hiragino Sans Pr6N（W3、W6） | FOT-TsukuMin Pr6N（L、R、M、D） |

简繁中文各使用三套书苑宋，中文标点采用全宽字形。每套安装 MD、DB、BD、EB、HV 五个字重，每种语言 15 个文件。正文选择 G30 或 U30，避开比例标点版 PG30 和 PU30。

| 用途 | 简体中文 | 繁体中文 |
| --- | --- | --- |
| 正文 | AR SYSongG30 Text H32 | AR SYSongU30 Text H32 |
| 一级、二级标题 | AR SYSongGB Display H16 | AR SYSongB5HK Display H16 |
| 三级至六级标题 | AR SYSongGB Display H32 | AR SYSongB5HK Display H32 |

常用 CSS 字重 100–400 对应 MD，500–600 对应 DB，700、800、900 分别对应 BD、EB、HV。缺字时简体优先使用思源宋体 SC VF，繁体优先使用思源宋体 TC VF。

简繁中文和西文的衬线正文中，半角英文字母和数字的正体使用筑紫明朝（FOT-TsukuMin Pr6N），斜体使用 New York 可变斜体（`NewYorkItalic.ttf`），光学尺寸固定为 `opsz 72`。该字体不可用时，常规斜体和粗斜体分别回退到 Georgia Italic 和 Georgia Bold Italic。全角英数字保留筑紫明朝，中文汉字和标点沿用中文字体。

日文无衬线字体在正文（W3）和粗体（W6）下优先使用 Pr6N，其余字重优先使用 StdN。只安装 StdN 也能覆盖全部十档字重。

### 备用字体（可选）

- **中文和日文正文**可使用[思源黑体](https://github.com/adobe-fonts/source-han-sans)和[思源宋体](https://github.com/adobe-fonts/source-han-serif)的可变字体版本。
- **日文衬线字体**缺字时，依次尝试 FOT-UDMincho Pr6N、A-OTF UD Reimin Pr6N，再使用思源宋体。
- **代码中的中日文字符**可分别使用 [Source Han Mono](https://github.com/adobe-fonts/source-han-mono) 和 [Source Han Code JP](https://github.com/adobe-fonts/source-han-code-jp)。

样式也会尝试本机可用的系统字体，包括 macOS 上的 Hiragino Sans GB 和 Songti，以及 Windows 上的 Segoe UI、Consolas、微软雅黑、微软正黑体和 Yu Gothic。
