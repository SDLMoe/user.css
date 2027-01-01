# user.css

为网页正文、代码和表情设置字体，按页面或段落的语言区分简体中文、繁体中文和日文字形。

**按站点无衬线和衬线**

- 普通网页默认使用无衬线字体。
- Claude、ChatGPT 和 Gemini 的回答使用衬线字体，提问、输入框和界面使用无衬线字体。
- 维基百科、维基词典、维基文库的所有语言版本和萌娘百科使用衬线字体。
- 中日文代码用无衬线体。

**全局衬线**

- 全部使用衬线字体，西文代码用代码字体，中日文代码用衬线体。


## 预览

```bash
python3 preview.py
```

用浏览器打开生成的预览页。预览页可离线使用，无需安装 Stylus。

## 安装

1. 安装浏览器扩展 [Stylus](https://add0n.com/stylus.html)。
2. 按下方步骤生成样式。
3. 将生成的样式文件拖到浏览器的**标签栏**。如果 Firefox 只显示源码，请查看文末的权限提示。
4. 在弹出的 Stylus 安装页点击「安装样式」。只启用一份组合。

### 自行生成

```bash
python3 generate.py
```

在菜单输入 `r` 或运行 `python3 generate.py --refresh` 可重新生成已有样式。旧版四项组合需重新选择。

## 字体清单

**只需安装所选组合和常用语言对应的字体。** 例如，选择「原字体斜体」可以跳过楷体和教科書ICA。

### 按组合选择

| 类别 | 菜单选项 | 对应字体 |
| --- | --- | --- |
| 中文衬线 | 文鼎书苑宋 | 按常用的简体或繁体安装，详见下表 |
| | 方正筑紫明朝 | 方正 FW 筑紫明朝 简（L、R、M、D、B、E、H） |
| | 方正筑紫 A 老明朝 | 方正 FW 筑紫 A 老明朝 简（L、R、M、D、B、E） |
| 日文衬线 | 筑紫明朝 | FOT-TsukuMin Pr6N 九字面合并版（含自制 B、E、H） |
| | 本明朝 | RoHMinchoPr5N Book、RoHMinchoPro（Lt、Md）、RoHMinchoStd（Bd、XB、UB） |
| 代码 | 三选一 | [Source Code Pro](https://github.com/adobe-fonts/source-code-pro)、[JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) 或 Berkeley Mono VF |
| 全局字体 | 按站点 | 普通网页使用下方的无衬线字体 |
| | 全局衬线 | 可跳过无衬线字体 |
| 中日文斜体 | 楷体替代 | 简繁中文用方正教材规范楷体 GBK，日文用 A-OTF 教科書ICA Pro（Light、Regular、Medium） |
| | 原字体斜体 | 浏览器可合成斜体，无需额外安装字体 |

<details>
<summary>文鼎书苑宋安装清单（全宽标点版）</summary>

每款安装 MD、DB、BD、EB、HV 五个字重。

| 用途 | 简体中文 | 繁体中文 |
| --- | --- | --- |
| 正文 | AR SYSongG30 Text H32 | AR SYSongU30 Text H32 |
| 大标题 | AR SYSongGB Display H16 | AR SYSongB5HK Display H16 |
| 小标题 | AR SYSongGB Display H32 | AR SYSongB5HK Display H32 |

</details>

### 按站点模式的无衬线字体

| 常用语言 | 字体 |
| --- | --- |
| 简体中文 | Hiragino Sans GB Std（W0–W6） |
| 繁体中文 | Hiragino Sans TC（W3、W6） |
| 日文 | Hiragino Kaku Gothic StdN（W0–W9）、Hiragino Sans Pr6N（W3、W6） |
| 西文 | [SF Pro Text](https://developer.apple.com/fonts/) |

### 各组合共用，按需安装

- **拉丁字母**使用 RoGaramond 四字面合并版（Book、Book Italic、Medium、Medium Italic）。默认正文用 Medium，粗体由浏览器从 Book 合成。缺少 RoGaramond 时回退到 Times New Roman。
- **国际音标和西里尔字母**优先使用 Times New Roman。西里尔字母还可回退到 Georgia。
- **表情**优先使用 [Twemoji Mozilla](https://github.com/mozilla/twemoji-colr)，也可直接使用系统的 Apple Color Emoji 或 Segoe UI Emoji。

> [!NOTE]
> **Firefox 用户注意**
>
> **拖入本地文件后只显示源码？** [Firefox 153 起](https://blog.mozilla.org/addons/2026/07/23/firefox-153-webextensions-api-updates/)，扩展默认无法访问本地文件。打开 `about:addons`，选择 **Stylus → 权限和数据**，开启「访问计算机上的本地文件」，再将样式文件拖到浏览器标签栏。
>
> **安装后字体未生效？** 隐私窗口或严格跟踪保护可能会[限制网站访问本机字体](https://support.mozilla.org/zh-CN/kb/firefox-protection-against-fingerprinting)。可先在普通窗口中对比。
