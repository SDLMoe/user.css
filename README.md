# user.css

为网页正文、代码和表情设置字体，按页面或段落的语言区分简体中文、繁体中文和日文字形。

**按站点（sans）**

- 普通网页默认使用无衬线字体，代码使用等宽字体。
- Claude、ChatGPT 和 Gemini 的回答使用衬线字体，提问、输入框和界面使用无衬线字体。
- 维基百科、维基词典、维基文库的所有语言版本和[萌娘百科](https://zh.moegirl.org.cn/)使用衬线字体。

**全局衬线（serif）**

正文、标题、按钮、输入框和 AI 提问都使用衬线字体。代码中的中日文也改用衬线字体，保留 110% 缩放，可能影响列对齐。西文代码仍使用所选等宽字体。

## 预览

安装本机字体后，在项目根目录运行以下命令。

```bash
python3 preview.py
```

用浏览器打开生成的 `preview.html`，在顶部切换中文衬线字体、日文衬线字体、代码字体和全局字体。预览页可离线使用，无需安装 Stylus。

## 安装

1. 安装浏览器扩展 [Stylus](https://add0n.com/stylus.html)，按需安装下方的本机字体。
2. 按下方步骤自行生成。
3. 将本地 `.generated.user.css` 文件拖到浏览器的**标签栏**。如果 Firefox 只显示源码，请查看文末的权限提示。
4. 在弹出的 Stylus 安装页点击「安装样式」。

### 自行生成

```bash
python3 generate.py
```

更新样式后，在菜单输入 `r` 或运行 `python3 generate.py --refresh`，即可重新生成项目根目录中已有的样式。

## 字体清单

| 用途 | 字体 |
| --- | --- |
| 简体中文 | Hiragino Sans GB Std（W0–W6）、文鼎书苑宋 |
| 繁体中文 | Hiragino Sans TC（W3、W6）、文鼎書苑宋 |
| 方正筑紫明朝版 | 方正 FW 筑紫明朝 简（L、R、M、D、B、E、H） |
| 方正筑紫 A 老明朝版 | 方正 FW 筑紫 A 老明朝 简（L、R、M、D、B、E） |
| 简繁中文斜体 | 方正教材规范楷体 GBK（`FZJCGFKTK.ttf`），粗斜体由浏览器合成 |
| 日文斜体 | A-OTF 教科書ICA Pro（Light、Regular、Medium） |
| 日文无衬线 | Hiragino Kaku Gothic StdN（W0–W9）、Hiragino Sans Pr6N（W3、W6） |
| 筑紫明朝版 | FOT-TsukuMin Pr6N（L、R、M、D） |
| 本明朝版 | RoHMinchoPr5N Book、RoHMinchoPro（Lt、Md）、RoHMinchoStd（Bd、XB、UB） |
| 西文无衬线 | [SF Pro Text](https://developer.apple.com/fonts/) |
| 拉丁字母衬线 | RoGaramond（Book、Book Italic），粗体和粗斜体由浏览器合成，缺少字体时使用 Times New Roman |
| 西里尔字母衬线 | Times New Roman → Georgia（U+0400–04FF） |
| 代码（三选一） | [Source Code Pro](https://github.com/adobe-fonts/source-code-pro)、[JetBrains Mono](https://github.com/JetBrains/JetBrainsMono)、Berkeley Mono VF |
| 表情 | [Twemoji Mozilla](https://github.com/mozilla/twemoji-colr)、Apple Color Emoji 或 Segoe UI Emoji |

<details>
<summary>文鼎书苑宋安装清单（全宽标点版）</summary>

每款安装 MD、DB、BD、EB、HV 五个字重。

| 用途 | 简体中文 | 繁体中文 |
| --- | --- | --- |
| 正文 | AR SYSongG30 Text H32 | AR SYSongU30 Text H32 |
| 大标题 | AR SYSongGB Display H16 | AR SYSongB5HK Display H16 |
| 小标题 | AR SYSongGB Display H32 | AR SYSongB5HK Display H32 |

</details>

> [!NOTE]
> **Firefox 用户注意**
>
> **拖入本地文件后只显示源码？** [Firefox 153 起](https://blog.mozilla.org/addons/2026/07/23/firefox-153-webextensions-api-updates/)，扩展默认无法访问本地文件。打开 `about:addons`，选择 **Stylus → 权限和数据**，开启「访问计算机上的本地文件」，再将 `.user.css` 文件拖到浏览器标签栏。
>
> **安装后字体未生效？** 隐私窗口或严格跟踪保护可能会[限制网站访问本机字体](https://support.mozilla.org/zh-CN/kb/firefox-protection-against-fingerprinting)。可先在普通窗口中对比。
