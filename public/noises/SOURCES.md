# 噪声素材来源与许可

`public/noises/` 下的四个循环音频来自 Wikimedia Commons 的真实录音素材，替换了旧版 WebAudio 合成噪声。
所有文件均做了裁剪、首尾交叉淡化（无缝循环）、响度归一化，并转码为单声道 44.1 kHz / 96 kbps MP3。

| 文件 | 对应界面 | 原始素材 | 作者 | 许可 |
| --- | --- | --- | --- | --- |
| `white.mp3` | 白噪声 | [Resident air-conditioned out door unit.ogg](https://commons.wikimedia.org/wiki/File:Resident_air-conditioned_out_door_unit.ogg)（空调外机风声） | Ranch9613 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `pink.mp3` | 粉噪声 | [Brook sound.ogg](https://commons.wikimedia.org/wiki/File:Brook_sound.ogg)（山谷溪流） | TwoWings | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `brown.mp3` | 棕噪声 | [Oceanwavescrushing.ogg](https://commons.wikimedia.org/wiki/File:Oceanwavescrushing.ogg)（海浪潮汐） | Luftrum | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `rain.mp3` | 雨声 | [Rain against the window.ogg](https://commons.wikimedia.org/wiki/File:Rain_against_the_window.ogg)（窗边雨声） | cori | Public Domain |

获取日期：2026-12-22。CC BY 3.0 素材已署名并注明改动，许可文本见链接。

重新生成这些循环文件的脚本思路：ffmpeg 两输入 `acrossfade`（取 `A[xf:L]` 与 `A[0:xf]` 交叉淡化，循环头尾都在 `A[xf]` 处），再用 `loudnorm` 测量响度并静态增益到 -22 LUFS，最后 libmp3lame 编码。
