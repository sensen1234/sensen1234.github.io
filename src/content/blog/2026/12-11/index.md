---
title: 适用于Redmi Watch5(esim o65m)的快应用安装限制解除
slug: "2026-12-11"
date: 2026-12-11
authors: [sensen1234]
tags: [技术]
description: 适用于Redmi Watch5(esim o65m)的快应用安装限制解除
---

# 前言
> 适用于Redmi Watch5(esim o65m)的快应用安装限制解除  

在大概一年前，我购买了Redmi Watch5(esim o65m)  
当初买的时候，以为能像我的band10pro一样，可以安装很多快应用  
买的时候也是听说了使用了Xring芯片，想买来试试

但到手之后，**天塌了**  
安装小程序有限制，并且内存明明有很多

经过长时间的研究，在2025年5月17日找到了解决办法，大概是刷老版本固件，然后再换到新版本![alt text](image.png)

但这种解决办法不能去根植，只能去缓解  
然后就到了2026年12月11日，今天想着看看能不能破解下这个限制，就去试着搞了下  
然后就是下文内容的破解开了(x)
# 将O65m（RedmiWatch5 esim）应用安装显示从20个修改为256个
:::danger[警告]
本方法仅适用于**Redmi Watch5(esim o65m)**，其他设备未经过验证  
**刷机有风险**，任何造成设备损坏或数据丢失的后果，**本人概不负责**  
:::
本人测试设备以及系统版本：
```text
3.110.078 RedmiWatch5 Esim(o65m)
```
如果你只是想解除安装限制，请寻找一个固件，然后使用脚本（见https://github.com/sensen1234/RedmiWatch5-ReserchNote 里面的path_rmw5.py），或直接用十六进制编辑器把 `vela_ap.bin` 偏移`0x4882D4` 的 `0x13` 改成 `0xFF`，重新打包回 OTA zip。
  
### 先看一下系统固件里面的内容

```text
vela_ap.bin          21,979,136   ← 主 AP 固件（Vela/NuttX，含 UI、快应用框架）
vela_ap_f.bin        14,540,800   ← 另一套 AP 镜像（不含 proxyquickapp 代码）
vela_app.bin         97,461,248   ← 应用资源（romfs）
vela_system.bin      72,324,096   ← 系统资源（romfs）
vela_quickapp.bin     9,304,064   ← 预装快应用（romfs：RPK + framework-patches + rpk_info.json）
vela_font.bin        32,867,328   ← 字体（romfs）
vela_watchface.bin   81,273,856   ← 表盘（romfs）

and more...
```

`ota.sh` 只是对每个分区 `dd`：

```sh
echo "install vela_ap.bin"
dd if=/ota/vela_ap.bin of=/dev/ap bs=32768
```

所以改哪个分区的镜像，就改哪个 `.bin`。

先全分区扫字符串，找"快应用安装"相关的代码在哪个镜像：

```bash
for f in fw/*.bin; do
  if grep -aq "miwear_pb_msg_prepare_install" "$f"; then echo "$f"; fi
done
# fw/vela_ap.bin
```
只有 **`vela_ap.bin`** 命中。`vela_quickapp.bin` 只是只读资源，`rpk_info.json` 只是清单，
真正管安装的是 ``vela_ap.bin`` 固件里的 `proxyquickapp` 模块。
### 符号表是滚木，那我咋去定位

`vela_ap.bin` 没有 ELF 符号表，但保留了日志里的函数名和文件路径（`proxyquickapp/install.c`、
`quickapp_install_prepare` 这类字符串），这就够用了。


### 反汇编
用 capstone（Thumb-2）直接反汇编，顺便把 `ldr [pc, ...]` 的字面量还原成字符串，
不然一堆 `ldr r1, [pc, #0x38]` 没法读。
```python
import struct
import capstone

BASE = 0x605c0000
d = open("vela_ap.bin", "rb").read()
md = capstone.Cs(capstone.CS_ARCH_ARM,
                 capstone.CS_MODE_THUMB | capstone.CS_MODE_MCLASS)
md.detail = True
md.skipdata = True

def cstr(addr):
    off = addr - BASE
    end = d.find(b"\0", off)
    raw = d[off:off + min(end - off, 80)]
    return raw.decode() if len(raw) >= 3 and all(32 <= c < 127 for c in raw) else None

def dis(start, end):
    for ins in md.disasm(d[start:end], BASE + start):
        extra = ""
        if ins.mnemonic.startswith("ldr") and "[pc" in ins.op_str:
            for op in ins.operands:
                if op.type == capstone.arm.ARM_OP_MEM and op.mem.base == capstone.arm.ARM_REG_PC:
                    lit = ((ins.address + 4) & ~3) + op.mem.disp
                    val = struct.unpack("<I", d[lit - BASE:lit - BASE + 4])[0]
                    s = cstr(val)
                    extra = f"   ; ={val:#010x}" + (f'  "{s}"' if s else "")
        print(f"{ins.address:08x}: {ins.bytes.hex():12s} {ins.mnemonic:8s} {ins.op_str}{extra}")

dis(0x4882b0, 0x488340)
```
---

反汇编结果（已加注释）：  

```asm
60a482b0  push  {r4, r5, r6, r7, lr}
60a482b2  sub   sp, #0x54
60a482b4  ldr   r6, [pc, #0x90]        ; =0x61b8cbc0  安装状态全局
60a482b8  ldrb.w r4, [r6, #0x40]       ; state
60a482bc  cmp   r4, #1
60a482be  bhi   0x60a48330            ; state > 1 -> 忙/错误
60a482c0  mov   r5, r0
60a482c2  movs  r1, #0xd
60a482c4  mov   r0, r7
60a482c6  bl    0x60b52d4c            ; 取系统属性/状态
60a482ca  ldrb  r4, [r7]
60a482cc  cmp   r4, #1
60a482ce  beq   0x60a4831e
60a482d0  bl    0x60a487d4            ; r0 = 已安装快应用数量
60a482d4  cmp   r0, #0x13             ; AAAA安装数量批发：数量 > 19 即拒绝
60a482d6  bgt   0x60a48326            ; -> movs r4,#3; 返回 3
60a482d8  ldr   r0, [pc, #0x70]        ; ="/data"
60a482da  add.w r1, r7, #8
60a482de  bl    0x60b77708            ; statfs("/data", buf)
60a482e2  mov   r4, r0
60a482e4  cbnz  r0, 0x60a48326
60a482e6  ldrd  r3, r1, [r7, #0x20]    ; buf+0x18 = f_bfree (64bit)
60a482ea  ldr   r0, [r7, #0x10]        ; buf+0x08 = f_bsize
60a482ec  umull r2, r3, r3, r0
60a482f0  mla   r3, r0, r1, r3
60a482f4  cmp.w r2, #0x15e00000        ; 空闲 < 约 350MB 也拒绝
60a482f8  sbcs  r3, r3, #0
60a482fc  blo   0x60a48326
60a482fe  movs  r3, #1
60a48300  strd  r4, r4, [r6, #0x44]
60a48304  strb.w r3, [r6, #0x40]       ; state = 1 (prepared)
60a48308  movs  r2, #0x40
60a4830a  ldr   r1, [r5]
60a4830c  mov   r0, r6
60a4830e  bl    0x606062f8            ; 保存文件名
60a48312  movs  r0, #6
60a48314  ldr   r3, [pc]               ; "quickapp_install_prepare"
60a48316  ldr   r2, [pc]               ; "qapp"
60a48318  ldr   r1, [pc]               ; "[%s] %s: prepared to receive rpk file."
60a4831a  bl    0x60606568            ; log
60a4831e  mov   r0, r4                ; 返回
...
60a48326  movs  r4, #3                 ; 失败码 3
60a48328  mov   r0, r4
60a4832a  add   sp, #0x4c
60a4832c  pop   {r4, r5, r6, r7, pc}
```
这里可以看见：
1. **`cmp r0, #0x13` 就是 20 个上限**：19 通过，20 拒绝，所以第 21 个开始失败（`>19`）。
2. **计数超限和磁盘空间不足跳到同一个失败标签** `0x60a48326`，都返回 3。
   这解释了为什么数量限制会提示"存储空间不足"——它复用了存储错误的返回码。
3. 空间检查的阈值是 `0x15e00000`（约 350MB 空闲），正常机器不会触发（难道有人在手表里装原神？！）。

原指令：

```text
60a482d4  1328  cmp r0, #0x13
```

Thumb 的 `cmp r0, #imm8` 编码是 `0x2800 | imm8`，换成立即数 `0xFF`：

```text
60a482d4  ff28  cmp r0, #0xff
```

- 上限从 20 变成 256；
- 后面的 statfs 空间检查保持原样。

对应文件偏移：

```text
文件偏移 = 0x60a482d4 - 0x605c0000 = 0x4882d4
```

用十六进制编辑器打开 `vela_ap.bin`，跳到 `0x4882D4`：

```text
改前: 13 28 26 DC
改后: FF 28 26 DC
```

**只改 1 个字节 就可以解决这个问题**

小米你坏事做尽啊.png

# 特别鸣谢
- [RiseForever](https://github.com/virelyx258)  
非常感谢大佬之前的去除默认安装快应用的脚本，让我知道了修改这个分区不会导致设备成砖
- [凌尘_P](https://space.bilibili.com/1223239470?)  
非常好听的音乐，听的时候给我了很大的动力，给我动力去完成这个项目  
大家都去灌注0c！都去听 [【洛天依原创】被忘却的你和我](https://www.bilibili.com/video/BV18nC3z6EPk/)


星野米诺Mino/sensen1234  
2026年12月12日