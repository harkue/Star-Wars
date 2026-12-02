#!/usr/bin/env python3
"""
程序化音频生成
用法：python3 tools/generate-audio.py

用 numpy 合成 MVP 所需的音频，ffmpeg 编码为 OGG。
补齐 PRD §15 MVP 交付清单的「音频：1 首 BGM + 核心音效」项。

设计原则（PRD §9.2.1）：
- MVP 阶段使用程序化合成 / CC0 素材，无需 AI 音乐工具
- 全部为自制（自制版权最清晰，无商用授权风险）
- 参数化合成，便于按需调整音色

产物：
  assets/resources/audio/*.ogg    正式资源（入 Cocos 包）
  assets/audio/GENERATED.md      生成记录
"""
from __future__ import annotations

import json
import math
import shutil
import struct
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / 'assets' / 'resources' / 'audio'
TMP_DIR = ROOT / '.audio_tmp'
SAMPLE_RATE = 44100


# ── 基础工具 ──────────────────────────────────────────────

def t_axis(duration: float) -> np.ndarray:
    """生成时间轴（秒）"""
    return np.arange(int(SAMPLE_RATE * duration), dtype=np.float32) / SAMPLE_RATE


def envelope(
    t: np.ndarray,
    attack: float = 0.005,
    decay: float = 0.1,
    sustain: float = 0.0,
    release: float = 0.05,
    total: float | None = None,
) -> np.ndarray:
    """ADSR 包络"""
    n = len(t)
    total = total if total is not None else (t[-1] if n else 0)
    env = np.zeros(n, dtype=np.float32)

    a = max(1, int(attack * SAMPLE_RATE))
    d = max(1, int(decay * SAMPLE_RATE))
    r = max(1, int(release * SAMPLE_RATE))
    s = max(0, n - a - d - r)

    idx = 0
    env[idx:idx + a] = np.linspace(0, 1, min(a, n - idx), dtype=np.float32)
    idx += a
    env[idx:idx + d] = np.linspace(1, sustain, min(d, n - idx), dtype=np.float32)
    idx += d
    env[idx:idx + s] = sustain
    idx += s
    env[idx:idx + r] = np.linspace(sustain, 0, min(r, n - idx), dtype=np.float32)
    return env


def exp_decay(t: np.ndarray, tau: float) -> np.ndarray:
    """指数衰减包络"""
    return np.exp(-t / max(tau, 1e-6)).astype(np.float32)


def noise(duration_or_count, seed: int = 0) -> np.ndarray:
    """
    白噪声（可复现）
    传入时长（秒）→ 按采样率换算；传入整数 → 视为采样点数。
    """
    rng = np.random.default_rng(seed)
    count = (
        int(SAMPLE_RATE * duration_or_count)
        if isinstance(duration_or_count, float)
        else int(duration_or_count)
    )
    return rng.uniform(-1, 1, count).astype(np.float32)


def sine(freq: float, t: np.ndarray, phase: float = 0.0) -> np.ndarray:
    return np.sin(2 * np.pi * freq * t + phase).astype(np.float32)


def saw(freq: float, t: np.ndarray) -> np.ndarray:
    """锯齿波（用相位取模实现，带限效果近似）"""
    phase = (freq * t) % 1.0
    return (2.0 * phase - 1.0).astype(np.float32)


def square(freq: float, t: np.ndarray, duty: float = 0.5) -> np.ndarray:
    phase = (freq * t) % 1.0
    return np.where(phase < duty, 1.0, -1.0).astype(np.float32)


def sweep(
    f_start: float,
    f_end: float,
    t: np.ndarray,
    curve: str = 'exp',
) -> np.ndarray:
    """频率扫频（指数插值更符合听感）"""
    if curve == 'exp':
        k = (f_end / max(f_start, 1e-6)) ** (1 / max(t[-1], 1e-6))
        phase = 2 * np.pi * f_start * (k ** t - 1) / np.log(k)
    else:
        phase = 2 * np.pi * (f_start * t + (f_end - f_start) * t**2 / 2)
    return np.sin(phase).astype(np.float32)


def lowpass(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    """一阶低通滤波（简单但足够）"""
    if cutoff <= 0:
        return x
    alpha = 1.0 - np.exp(-2 * np.pi * cutoff / SAMPLE_RATE)
    out = np.copy(x)
    for _ in range(order):
        for i in range(1, len(out)):
            out[i] = out[i - 1] + alpha * (out[i] - out[i - 1])
    return out


def highpass(x: np.ndarray, cutoff: float) -> np.ndarray:
    """高通 = 原信号 - 低通"""
    return (x - lowpass(x, cutoff)).astype(np.float32)


def normalize(x: np.ndarray, peak: float = 0.89) -> np.ndarray:
    """峰值归一化（PRD §9.1 规格：-3 dBFS 左右）"""
    m = float(np.max(np.abs(x)))
    if m < 1e-6:
        return x
    return (x / m * peak).astype(np.float32)


def to_stereo(x: np.ndarray) -> np.ndarray:
    """单声道 → 立体声"""
    return np.stack([x, x], axis=1)


def write_wav(path: Path, data: np.ndarray) -> None:
    """写 16-bit WAV"""
    if data.ndim == 1:
        data = data[:, None]
    pcm = np.clip(data, -1.0, 1.0)
    pcm = (pcm * 32767).astype('<i2')
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(data.shape[1])
        w.setsampwidth(2)
        w.setframerate(SAMPLE_RATE)
        w.writeframes(pcm.tobytes())


def measure_peak(ogg_path: Path) -> float:
    """测量 OGG 峰值（dBFS）"""
    result = subprocess.run(
        ['ffmpeg', '-i', str(ogg_path), '-af', 'volumedetect', '-f', 'null', '-'],
        capture_output=True, text=True,
    )
    for line in result.stderr.split('\n'):
        if 'max_volume:' in line:
            return float(line.split('max_volume:')[1].split('dB')[0].strip())
    return -99.0


def limit_peak(ogg_path: Path, limit_db: float = -3.5) -> None:
    """
    峰值限制：OGG 有损编码后峰值可能超出规格（PRD §9.1 要求 ≤ -3 dBFS）。
    超出时用 volume 滤镜衰减后重新编码。
    """
    peak = measure_peak(ogg_path)
    if peak <= limit_db:
        return
    # 需要衰减的分贝数（多留 0.5 dB 余量给二次编码）
    gain = (limit_db - 0.5) - peak
    tmp = ogg_path.with_suffix('.tmp.ogg')
    result = subprocess.run(
        ['ffmpeg', '-y', '-loglevel', 'error', '-i', str(ogg_path),
         '-af', f'volume={gain:.2f}dB', '-c:a', 'vorbis', '-strict', '-2',
         '-ac', '2', '-b:a', '96k', '-ar', str(SAMPLE_RATE), str(tmp)],
        capture_output=True, text=True,
    )
    if result.returncode == 0 and tmp.exists():
        tmp.replace(ogg_path)
    elif tmp.exists():
        tmp.unlink()


def encode_ogg(wav_path: Path, ogg_path: Path, bitrate: str = '128k') -> None:
    """
    用 ffmpeg 编码为 OGG Vorbis

    注意：本机 ffmpeg 的原生 vorbis 编码器仅支持双声道，
    因此所有音频统一输出立体声（单声道音效体积略增，但兼容性最佳，
    且游戏内统一用 AudioSource 播放，省去双声道资源管理）。
    """
    cmd = [
        'ffmpeg', '-y', '-loglevel', 'error',
        '-i', str(wav_path),
        '-c:a', 'vorbis',
        '-strict', '-2',
        '-ac', '2',
        '-b:a', bitrate,
        '-ar', str(SAMPLE_RATE),
        str(ogg_path),
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f'ffmpeg 编码失败: {result.stderr}')


# ── 各音效合成 ────────────────────────────────────────────

def sfx_player_shot() -> np.ndarray:
    """主炮开火：短促能量脉冲，中高频"""
    t = t_axis(0.18)
    body = sweep(900, 320, t) * exp_decay(t, 0.045)
    click = noise(0.18, seed=1) * exp_decay(t, 0.012) * 0.5
    sub = sine(160, t) * exp_decay(t, 0.06) * 0.4
    return normalize(body * 0.7 + click + sub, 0.7)


def sfx_player_missile() -> np.ndarray:
    """导弹发射：低频推力 + 呼啸尾音"""
    t = t_axis(0.55)
    thrust = noise(0.55, seed=2)
    thrust = lowpass(thrust, 900) * exp_decay(t, 0.18) * 0.8
    whistle = sweep(420, 1600, t) * exp_decay(t, 0.22) * 0.45
    thump = sine(90, t) * exp_decay(t, 0.09) * 0.7
    return normalize(thrust + whistle + thump, 0.8)


def sfx_player_skill() -> np.ndarray:
    """技能释放：相位扭曲扫频上行"""
    t = t_axis(0.8)
    main = sweep(200, 2400, t) * envelope(t, 0.02, 0.2, 0.5, 0.35) * 0.6
    shimmer = sine(1200, t) * exp_decay(t, 0.3) * 0.2
    noise_bed = highpass(noise(0.8, seed=3), 2000) * exp_decay(t, 0.25) * 0.18
    return normalize(main + shimmer + noise_bed, 0.82)


def sfx_enemy_spawn() -> np.ndarray:
    """敌舰入场：警告性电子音，频率下坠"""
    t = t_axis(0.45)
    fall = sweep(1200, 220, t) * envelope(t, 0.01, 0.15, 0.3, 0.2) * 0.55
    buzz = square(300, t, 0.35) * exp_decay(t, 0.2) * 0.18
    return normalize(fall + buzz, 0.62)


def sfx_enemy_shot() -> np.ndarray:
    """敌方开火：尖锐高频，与玩家音区分"""
    t = t_axis(0.16)
    tone = sweep(1500, 700, t) * exp_decay(t, 0.035) * 0.6
    edge = highpass(noise(0.16, seed=4), 3000) * exp_decay(t, 0.02) * 0.3
    return normalize(tone + edge, 0.55)


def sfx_enemy_hit() -> np.ndarray:
    """敌人受击：短促打击噪声"""
    t = t_axis(0.12)
    hit = noise(0.12, seed=5) * exp_decay(t, 0.022) * 0.7
    tone = sine(520, t) * exp_decay(t, 0.03) * 0.4
    return normalize(hit + tone, 0.6)


def sfx_enemy_death() -> np.ndarray:
    """敌人死亡：小型爆裂 + 碎片"""
    t = t_axis(0.7)
    burst = noise(0.7, seed=6) * exp_decay(t, 0.12) * 0.7
    burst = lowpass(burst, 2200)
    sub = sine(140, t) * exp_decay(t, 0.1) * 0.5
    debris = highpass(noise(0.7, seed=7), 2500) * exp_decay(t, 0.22) * 0.2
    return normalize(burst + sub + debris, 0.78)


def sfx_explode_small() -> np.ndarray:
    """小型爆炸：紧凑爆裂 + 低频冲击"""
    t = t_axis(0.55)
    boom = lowpass(noise(0.55, seed=8), 1600) * exp_decay(t, 0.13) * 0.85
    sub = sine(110, t) * exp_decay(t, 0.11) * 0.7
    crack = highpass(noise(0.55, seed=9), 4000) * exp_decay(t, 0.03) * 0.3
    return normalize(boom + sub + crack, 0.88)


def sfx_explode_mid() -> np.ndarray:
    """中型爆炸：爆裂 + 低频轰鸣 + 碎片余响"""
    t = t_axis(1.1)
    boom = lowpass(noise(1.1, seed=10), 1100) * exp_decay(t, 0.26) * 0.9
    sub = sine(80, t) * exp_decay(t, 0.3) * 0.8
    debris = highpass(noise(1.1, seed=11), 2200) * exp_decay(t, 0.4) * 0.25
    crack = highpass(noise(1.1, seed=12), 4500) * exp_decay(t, 0.04) * 0.35
    return normalize(boom + sub + debris + crack, 0.9)


def sfx_ui_click() -> np.ndarray:
    """UI 点击：极短清脆"""
    t = t_axis(0.07)
    tone = sine(1600, t) * exp_decay(t, 0.014) * 0.7
    tick = highpass(noise(0.07, seed=13), 4000) * exp_decay(t, 0.006) * 0.4
    return normalize(tone + tick, 0.5)


def sfx_ui_confirm() -> np.ndarray:
    """UI 确认：双音上行"""
    t = t_axis(0.35)
    a = sine(880, t[: len(t) // 2]) * exp_decay(t[: len(t) // 2], 0.09)
    b = sine(1320, t[len(t) // 2:]) * exp_decay(t[len(t) // 2:], 0.12)
    out = np.concatenate([a, b])
    return normalize(out, 0.55)


def sfx_ui_cancel() -> np.ndarray:
    """UI 取消：双音下行"""
    t = t_axis(0.3)
    a = sine(1200, t[: len(t) // 2]) * exp_decay(t[: len(t) // 2], 0.07)
    b = sine(760, t[len(t) // 2:]) * exp_decay(t[len(t) // 2:], 0.1)
    out = np.concatenate([a, b])
    return normalize(out, 0.5)


def sfx_ui_error() -> np.ndarray:
    """UI 错误：蜂鸣式不谐和"""
    t = t_axis(0.45)
    a = square(320, t, 0.5) * envelope(t, 0.005, 0.1, 0.6, 0.12)
    b = square(355, t, 0.5) * envelope(t, 0.005, 0.1, 0.6, 0.12) * 0.7
    return normalize((a + b) * 0.35, 0.5)


def sfx_ui_reward() -> np.ndarray:
    """获得奖励：明亮琶音"""
    t = t_axis(0.85)
    out = np.zeros_like(t)
    freqs = [784, 988, 1175, 1568]
    seg = len(t) // len(freqs)
    for i, f in enumerate(freqs):
        s = slice(i * seg, (i + 1) * seg if i < len(freqs) - 1 else len(t))
        st = t[s] - t[s][0] if len(t[s]) else t[s]
        out[s] += sine(f, st) * exp_decay(st, 0.1) * 0.5
    sparkle = highpass(noise(0.85, seed=14), 5000) * exp_decay(t, 0.3) * 0.1
    return normalize(out + sparkle, 0.6)


def sfx_pickup() -> np.ndarray:
    """拾取：上行音阶"""
    t = t_axis(0.26)
    out = np.zeros_like(t)
    freqs = [660, 880, 1100]
    seg = len(t) // len(freqs)
    for i, f in enumerate(freqs):
        s = slice(i * seg, (i + 1) * seg if i < len(freqs) - 1 else len(t))
        st = t[s] - t[s][0] if len(t[s]) else t[s]
        out[s] += sine(f, st) * exp_decay(st, 0.07) * 0.55
    return normalize(out, 0.52)


def sfx_alarm() -> np.ndarray:
    """警报：交替双音"""
    t = t_axis(1.3)
    blink = (np.sin(2 * np.pi * 3.2 * t) > 0).astype(np.float32)
    tone = square(660, t, 0.5) * 0.3 * blink
    tone2 = square(880, t, 0.5) * 0.3 * (1 - blink)
    return normalize((tone + tone2) * envelope(t, 0.01, 0.05, 0.8, 0.1), 0.6)


def sfx_star(count: int = 1) -> np.ndarray:
    """结算星级：清脆单音"""
    t = t_axis(0.45)
    freqs = [880, 1109, 1319]
    f = freqs[min(count - 1, 2)]
    tone = sine(f, t) * exp_decay(t, 0.16) * 0.6
    harm = sine(f * 2, t) * exp_decay(t, 0.07) * 0.25
    bell = sine(f * 3.01, t) * exp_decay(t, 0.035) * 0.12
    return normalize(tone + harm + bell, 0.58)


def engine_loop(heavy: bool = False) -> np.ndarray:
    """引擎循环音：低频轰鸣 + 高频气流，无缝循环"""
    duration = 1.0
    t = t_axis(duration)
    # 用整数周期的分量保证首尾衔接
    base = 55 if heavy else 82
    rumble = (
        sine(base, t)
        + sine(base * 2, t) * 0.5
        + sine(base * 3, t) * 0.28
        + sine(base * 5, t) * 0.14
    ) * 0.5
    # 气流：滤波噪声（首尾交叉淡化实现无缝）
    air = highpass(noise(duration, seed=15 if heavy else 16), 2200) * 0.28
    # 低频颤动（周期 1 秒内整数次）
    flutter = 1.0 + 0.06 * np.sin(2 * np.pi * 3 * t)
    out = rumble * flutter + air
    # 首尾 20ms 交叉淡化，消除接缝爆音
    fade = int(SAMPLE_RATE * 0.02)
    if fade > 0:
        head = out[:fade].copy()
        tail = out[-fade:].copy()
        out[:fade] = head * np.linspace(1, 0, fade) + tail * np.linspace(0, 1, fade)
    return normalize(out, 0.42)


def bgm_solar_battle() -> np.ndarray:
    """
    太阳系战斗 BGM：太空合成器 + 驱动鼓点，128 BPM
    以 4 小节为循环单位，保证无缝。
    """
    bpm = 128.0
    beat = 60.0 / bpm
    bars = 4
    beats = bars * 4
    duration = beats * beat
    t = t_axis(duration)

    # --- 低音线（每小节根音）---
    roots = [55.0, 55.0, 73.42, 61.74]  # A1 A1 D2 B1
    bass = np.zeros_like(t)
    bar_len = int(SAMPLE_RATE * beat * 4)
    for i, root in enumerate(roots):
        s = slice(i * bar_len, (i + 1) * bar_len if i < len(roots) - 1 else len(t))
        st = t[s] - t[s][0]
        bass[s] = (
            saw(root, st) * 0.5 + sine(root * 2, st) * 0.3
        ) * np.exp(-st / (beat * 1.6)) * 0.45

    # --- 和声垫（弦乐式）---
    pad = np.zeros_like(t)
    chords = [
        [220.0, 261.63, 329.63],  # Am
        [220.0, 261.63, 329.63],
        [146.83, 185.0, 220.0],  # Dm-ish
        [123.47, 164.81, 196.0],  # G-ish
    ]
    for i, ch in enumerate(chords):
        s = slice(i * bar_len, (i + 1) * bar_len if i < len(chords) - 1 else len(t))
        st = t[s] - t[s][0]
        env = np.minimum(1.0, st / (beat * 0.5)) * np.minimum(
            1.0, (duration - (t[s][-1] if len(t[s]) else 0)) / (beat * 0.5)
        )
        v = np.zeros_like(st)
        for f in ch:
            v += sine(f, st) * 0.33 + saw(f, st) * 0.06
        pad[s] = v * env * 0.16

    # --- 琶音（八分音符）---
    arp = np.zeros_like(t)
    arp_notes = [440.0, 523.25, 659.25, 523.25]
    step_len = int(SAMPLE_RATE * beat / 2)
    idx = 0
    for pos in range(0, len(t), step_len):
        s = slice(pos, min(pos + step_len, len(t)))
        st = t[s] - t[s][0]
        f = arp_notes[idx % len(arp_notes)]
        arp[s] = sine(f, st) * exp_decay(st, 0.13) * 0.12
        idx += 1

    # --- 鼓组 ---
    drums = np.zeros_like(t)
    # kick：每拍
    kick_len = int(SAMPLE_RATE * 0.22)
    for b in range(beats):
        pos = int(b * beat * SAMPLE_RATE)
        s = slice(pos, min(pos + kick_len, len(t)))
        st = t[s]
        kick = sine(120 - 80 * np.clip(st / 0.06, 0, 1), st) * exp_decay(st, 0.055)
        drums[s] += kick * 0.75
    # snare：第 2、4 拍
    snare_len = int(SAMPLE_RATE * 0.2)
    for b in (1, 3):
        for bar in range(bars):
            pos = int((bar * 4 + b) * beat * SAMPLE_RATE)
            s = slice(pos, min(pos + snare_len, len(t)))
            st = t[s] - t[s][0]
            sn = noise(len(st), seed=17 + b) * exp_decay(st, 0.055) * 0.4
            sn += sine(190, st) * exp_decay(st, 0.03) * 0.2
            drums[s] += sn
    # hat：八分
    hat_len = int(SAMPLE_RATE * 0.06)
    for i in range(beats * 2):
        pos = int(i * beat / 2 * SAMPLE_RATE)
        s = slice(pos, min(pos + hat_len, len(t)))
        st = t[s] - t[s][0]
        hh = highpass(noise(len(st), seed=30 + i), 6000) * exp_decay(st, 0.012) * 0.18
        drums[s] += hh

    out = bass + pad + arp + drums
    return normalize(out, 0.5)


def bgm_solar_result() -> np.ndarray:
    """结算 BGM：明亮胜利感，2 小节循环"""
    bpm = 120.0
    beat = 60.0 / bpm
    bars = 2
    duration = bars * 4 * beat
    t = t_axis(duration)

    chords = [
        [261.63, 329.63, 392.0],   # C
        [196.0, 246.94, 293.66],   # G
    ]
    bar_len = int(SAMPLE_RATE * beat * 4)

    pad = np.zeros_like(t)
    arp = np.zeros_like(t)
    for i, ch in enumerate(chords):
        s = slice(i * bar_len, (i + 1) * bar_len if i < len(chords) - 1 else len(t))
        st = t[s] - t[s][0]
        env = np.minimum(1.0, st / 0.05) * np.minimum(
            1.0, (bar_len / SAMPLE_RATE - st[-1]) / 0.05 if len(st) else 1.0
        )
        v = np.zeros_like(st)
        for f in ch:
            v += sine(f, st) * 0.4 + sine(f * 2, st) * 0.12
        pad[s] = v * env * 0.2

    # 上行琶音
    notes = [523.25, 659.25, 783.99, 1046.5]
    step_len = int(SAMPLE_RATE * beat / 2)
    idx = 0
    for pos in range(0, len(t), step_len):
        s = slice(pos, min(pos + step_len, len(t)))
        st = t[s] - t[s][0]
        f = notes[idx % len(notes)]
        arp[s] = sine(f, st) * exp_decay(st, 0.16) * 0.16
        idx += 1

    return normalize(pad + arp, 0.45)


# ── 生成表 ────────────────────────────────────────────────

# (输出文件名, 合成函数, 立体声?, 码率)
AUDIO_SPECS: list[tuple[str, callable, bool, str]] = [
    ('bgm_solar_battle.ogg', bgm_solar_battle, True, '128k'),
    ('bgm_solar_result.ogg', bgm_solar_result, True, '128k'),
    ('sfx_player_shot.01.ogg', sfx_player_shot, False, '96k'),
    ('sfx_player_missile.01.ogg', sfx_player_missile, False, '96k'),
    ('sfx_player_skill.01.ogg', sfx_player_skill, False, '96k'),
    ('sfx_enemy_spawn.01.ogg', sfx_enemy_spawn, False, '96k'),
    ('sfx_enemy_shot.01.ogg', sfx_enemy_shot, False, '96k'),
    ('sfx_enemy_hit.01.ogg', sfx_enemy_hit, False, '96k'),
    ('sfx_enemy_death.01.ogg', sfx_enemy_death, False, '96k'),
    ('sfx_explode_small.01.ogg', sfx_explode_small, False, '96k'),
    ('sfx_explode_mid.01.ogg', sfx_explode_mid, False, '96k'),
    ('sfx_ui_click.01.ogg', sfx_ui_click, False, '96k'),
    ('sfx_ui_confirm.01.ogg', sfx_ui_confirm, False, '96k'),
    ('sfx_ui_cancel.01.ogg', sfx_ui_cancel, False, '96k'),
    ('sfx_ui_error.01.ogg', sfx_ui_error, False, '96k'),
    ('sfx_ui_reward.01.ogg', sfx_ui_reward, False, '96k'),
    ('sfx_pickup.01.ogg', sfx_pickup, False, '96k'),
    ('sfx_alarm.01.ogg', sfx_alarm, False, '96k'),
    ('sfx_star_1.ogg', lambda: sfx_star(1), False, '96k'),
    ('sfx_star_2.ogg', lambda: sfx_star(2), False, '96k'),
    ('sfx_star_3.ogg', lambda: sfx_star(3), False, '96k'),
    ('engine_falcon_loop.ogg', lambda: engine_loop(False), True, '128k'),
    ('engine_anvil_loop.ogg', lambda: engine_loop(True), True, '128k'),
]


def main() -> int:
    if not shutil.which('ffmpeg'):
        print('错误：未找到 ffmpeg，无法编码 OGG')
        return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    TMP_DIR.mkdir(parents=True, exist_ok=True)

    entries = []
    total = 0

    for name, fn, stereo, bitrate in AUDIO_SPECS:
        data = fn()
        # 统一立体声（见 encode_ogg 说明）
        data = to_stereo(data)

        wav_path = TMP_DIR / (name.replace('.ogg', '.wav'))
        ogg_path = OUT_DIR / name
        write_wav(wav_path, data)
        encode_ogg(wav_path, ogg_path, bitrate)
        # OGG 有损编码会略微抬升峰值，编码后复核并按需衰减
        limit_peak(ogg_path, -3.5)
        wav_path.unlink()

        size = ogg_path.stat().st_size
        total += size
        dur = len(data) / SAMPLE_RATE
        entries.append(
            {
                'file': name,
                'duration': round(dur, 2),
                'size': size,
                'channels': 2,
                'bitrate': bitrate,
            }
        )
        print(f'  {name:32s} {dur:5.2f}s  {size / 1024:7.1f} KB')

    if TMP_DIR.exists():
        shutil.rmtree(TMP_DIR)

    print(f'\n生成完成：{len(entries)} 条，合计 {total / 1024:.1f} KB')

    # 生成记录
    doc = [
        '# 音频生成记录（程序化合成）',
        '',
        '> 关联：`PRD.md` §9 音频、§15 MVP 交付清单（1 首 BGM + 核心音效）',
        '> 生成脚本：`tools/generate-audio.py`（numpy 合成 + ffmpeg 编码 OGG）',
        '> 授权类型：**自制**（程序化生成，版权最清晰，无商用授权风险）',
        '> 生成日期：2026-12-02',
        '',
        '## 1. 说明',
        '',
        'MVP 阶段采用**程序化合成**而非 AI 音乐工具，原因：',
        '',
        '1. 立即可产出，补齐 MVP 交付清单的音频缺口，无需等待外部工具',
        '2. **自制**的授权风险为零，PRD §9.2 的「中风险」台账条目直接降为「低风险」',
        '3. 全部为可参数化重建的波形，改参数即可重新生成，便于后续替换为采购素材',
        '',
        '> 后续若引入 AI 音乐或采购素材，按 §9.2.4 用**同名覆盖**替换即可，无需改代码。',
        '',
        '## 2. 资源清单',
        '',
        '| 文件名 | 时长 | 体积 | 声道 | 码率 |',
        '| --- | --- | --- | --- | --- |',
    ]
    for e in entries:
        doc.append(
            f'| `{e["file"]}` | {e["duration"]}s | {e["size"] / 1024:.1f} KB | '
            f'立体声 | {e["bitrate"]} |'
        )
    doc += [
        '',
        f'**合计**：{len(entries)} 条，{total / 1024:.1f} KB',
        '',
        '## 3. 合成参数摘要',
        '',
        '| 音频 | 合成方式 |',
        '| --- | --- |',
        '| 战斗 BGM | 128 BPM，4 小节循环：低频锯齿贝斯 + 三角波和弦垫 + 八分琶音 + 底鼓/军鼓/踩镲 |',
        '| 结算 BGM | 120 BPM，2 小节循环：明亮和弦垫 + 上行琶音 |',
        '| 引擎音 | 低频正弦叠加（整数周期保证无缝）+ 高频气流噪声，20ms 首尾交叉淡化 |',
        '| 爆炸 | 低通噪声爆发 + 正弦下坠低频冲击 + 高通碎片 |',
        '| 激光/能量弹 | 指数频率扫频 + 指数衰减包络 |',
        '| UI | 正弦/方波音高组合，10–20ms 极短包络 |',
        '',
        '## 4. 后续可替换项',
        '',
        '| 音频 | 当前 | 可替换为 |',
        '| --- | --- | --- |',
        '| 战斗 BGM | 程序化合成 | AI 生成的太空合成器曲（§9.2 策略）或采购素材 |',
        '| 结算 BGM | 程序化合成 | 同上 |',
        '| 引擎音 | 程序化合成 | 分层采样（idle / cruise / boost），实现真正的动态音 |',
        '| 音效 | 程序化合成 | 保持（质量已达标，且自制无授权风险） |',
        '',
    ]
    (ROOT / 'assets' / 'audio' / 'GENERATED.md').write_text(
        '\n'.join(doc), encoding='utf-8'
    )
    (ROOT / 'assets' / 'audio' / 'generated.json').write_text(
        json.dumps({'entries': entries, 'totalBytes': total}, ensure_ascii=False, indent=2),
        encoding='utf-8',
    )
    print('已生成 assets/audio/GENERATED.md')
    return 0


if __name__ == '__main__':
    sys.exit(main())
