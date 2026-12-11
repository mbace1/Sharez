"""prep.py scene.json -> public/<lang>/ : voice (TTS or recording), word timings, mouth envelope,
real royalty-free music + recorded SFX (sidechain, EQ, reverb, loudnorm), final mix at -14 LUFS, timeline data.json for Remotion. Length is driven by the script."""
import json, sys, os, subprocess, math, time, shutil
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROOF = os.environ.get("ART_DIR", os.path.join(os.path.dirname(ROOT), "proof"))
SR = 48000; FPS = 60
T = {}
def tick(k, t0): T[k] = round(time.time() - t0, 2)
def sh(c): subprocess.run(c, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
def readwav(f, sr=SR):
    pcm = subprocess.check_output(["ffmpeg","-v","error","-i",f,"-f","f32le","-ac","1","-ar",str(sr),"-"])
    return np.frombuffer(pcm, np.float32).copy()
def writewav(f, y, sr=SR):
    y = np.clip(y, -1, 1); st = y if y.ndim == 2 else np.stack([y, y], 1)
    import wave
    with wave.open(f, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((st * 32767).astype("<i2").tobytes())

S = json.load(open(sys.argv[1])); L = S["lang"]
PUB = next(d for d in (os.path.join(ROOT, "studio", "public"), os.path.join(ROOT, "hh-video", "public")) if os.path.isdir(d))
OUT = os.path.join(PUB, L); os.makedirs(OUT, exist_ok=True); W = os.path.join(ROOT, "work", L); os.makedirs(W, exist_ok=True)
V = S["voice"]
# ---- voice: one clip per sentence (TTS or cut from a recording), then trimmed ----
t0 = time.time(); clips = []
if V["mode"] == "recording":
    # Narrator's own WAV (one file for the whole script): whisper finds the words, then we cut one clip per sentence.
    from faster_whisper import WhisperModel as _WM
    _m = _WM("small", device="cpu", compute_type="int8")
    _a = readwav(V["recording"], 16000)
    _segs, _ = _m.transcribe(_a, language=L, word_timestamps=True, initial_prompt=" ".join(V["sentences"]))
    _heard = [(w.start, w.end) for sg in _segs for w in sg.words]
    _n = [len(x.split()) for x in V["sentences"]]
    if len(_heard) != sum(_n):
        raise SystemExit(f"recording: heard {len(_heard)} words, script has {sum(_n)}; fix the script text or record per sentence (s<i>.wav)")
    _full = readwav(V["recording"]); _k = 0
    for i, n in enumerate(_n):
        a_, b_ = _heard[_k][0] - 0.05, _heard[_k + n - 1][1] + 0.15; _k += n
        writewav(f"{W}/s{i}.raw.wav", _full[int(max(0, a_) * SR):int(b_ * SR)])
        shutil.copy(f"{W}/s{i}.raw.wav", f"{W}/s{i}.mp3")
for i, s in enumerate(V["sentences"]):
    raw = f"{W}/s{i}.mp3"; wav = f"{W}/s{i}.wav"
    if V["mode"] == "tts":
        sh([os.environ.get("EDGE_TTS", "edge-tts"), "--voice", V["voice"], f"--rate={V['rate']}", f"--pitch={V['pitch']}", "--text", s, "--write-media", raw])
    # mode "recording": see above (single WAV, "recording": path) or drop per-sentence files at work/<lang>/s<i>.mp3
    sh(["ffmpeg","-y","-i",raw,"-af","silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,highpass=f=70,afftdn=nf=-30,acompressor=threshold=-21dB:ratio=2.5:attack=8:release=140:makeup=2,equalizer=f=220:t=q:w=1:g=-1.5,equalizer=f=3400:t=q:w=1:g=1.8","-ar",str(SR),"-ac","1",wav])
    clips.append(readwav(wav))
tick("voice_tts", t0)
# ---- word timings per sentence with faster-whisper; script text is what is shown ----
t0 = time.time()
from faster_whisper import WhisperModel
m = WhisperModel("small", device="cpu", compute_type="int8")
GAP = 0.38; LEAD = 0.25; words = []; sent = []; pos = LEAD
for i, (s, y) in enumerate(zip(V["sentences"], clips)):
    d = len(y) / SR
    a16 = readwav(f"{W}/s{i}.wav", 16000)
    segs, _ = m.transcribe(a16, language=L, word_timestamps=True, initial_prompt=s)
    heard = [(w.start, w.end) for sg in segs for w in sg.words]
    sw = s.split()
    if len(heard) != len(sw):
        Ls = [len(w) + 1 for w in sw]; tot = sum(Ls); acc = 0.05; heard = []
        for l in Ls: dd = (d - 0.1) * l / tot; heard.append((acc, acc + dd)); acc += dd
        print("[warn] proportional timing for sentence", i)
    sent.append(dict(i=i, s=round(pos, 3), e=round(pos + d, 3)))
    for w, (a, b) in zip(sw, heard):
        words.append(dict(w=w, s=round(pos + a, 3), e=round(pos + b, 3), sent=i, hl=w in S.get("highlight", [])))
    pos += d + GAP
voice_end = pos - GAP
total = voice_end + 0.6 + S["end_card"]["secs"]
tick("word_timing", t0)
# ---- voice track + mouth envelope ----
t0 = time.time()
N = int(total * SR) + SR; vo = np.zeros(N, np.float32)
for st, y in zip(sent, clips):
    k = int(st["s"] * SR); vo[k:k + len(y)] += y
hop = SR // FPS; nf = int(total * FPS) + 1
env = np.array([np.sqrt(np.mean(vo[j*hop:(j+1)*hop] ** 2) + 1e-12) for j in range(nf)])
env = np.convolve(env, np.ones(3) / 3, "same"); env = np.clip(env / (np.percentile(env[env > 1e-3], 90) + 1e-9), 0, 1.2)
# ---- shots and cuts ----
shots = []
for k, sh_ in enumerate(S["shots"]):
    a = 0.0 if k == 0 else sent[sh_["from_sentence"]]["s"] - 0.18
    shots.append(dict(sh_, start=round(a, 3)))
for k in range(len(shots)):
    shots[k]["end"] = shots[k + 1]["start"] if k + 1 < len(shots) else round(voice_end + 0.6, 3)
end_start = shots[-1]["end"]
# ---- audio: real royalty-free music + recorded SFX (see CREDITS), sidechain duck, EQ, scene reverb, -14 LUFS / TP <= -1 dBTP ----
t0 = time.time()
from numpy.fft import rfft, irfft
AUD = os.environ.get("AUDIO_DIR", os.path.join(ROOT, "audio_src"))
def rd2(name, ss=0.0, dur=None, af=None):
    """read a source file as stereo float32 48 k, optional ffmpeg filter chain"""
    cmd = ["ffmpeg", "-v", "error", "-ss", str(ss)] + (["-t", str(dur)] if dur else []) + ["-i", os.path.join(AUD, name)]
    if af: cmd += ["-af", af]
    pcm = subprocess.check_output(cmd + ["-f", "f32le", "-ac", "2", "-ar", str(SR), "-"])
    return np.frombuffer(pcm, np.float32).reshape(-1, 2).copy()
def db(x): return 10 ** (x / 20)
def fade(y, fi, fo):
    n = len(y); g = np.ones(n, np.float32)
    a_, b_ = int(fi * SR), int(fo * SR)
    if a_: g[:a_] = np.linspace(0, 1, a_) ** 1.5
    if b_: g[-b_:] *= np.linspace(1, 0, b_) ** 1.5
    return y * g[:, None]
def norm_peak(y, peak_db):  # set the sample peak of a one-shot
    return y * (db(peak_db) / (np.abs(y).max() + 1e-9))
def stereo_ir(rt, pre=0.012, seed=3, hf=0.55):
    r = np.random.default_rng(seed); n = int((rt * 1.1 + pre) * SR); tt = np.arange(n) / SR
    out = []
    for c in range(2):
        x = r.standard_normal(n); x = np.convolve(x, np.ones(3) / 3, "same") * hf + x * (1 - hf) * np.exp(-tt * 3)
        x *= np.exp(-tt * 6.9078 / rt) * (tt > pre + 0.003 * c)
        out.append(x * 0.03)
    return np.stack(out, 1).astype(np.float32)
def conv(y, ir):
    n = 1 << int(np.ceil(np.log2(len(y) + len(ir)))); o = np.zeros((len(y), 2), np.float32)
    for c in range(2): o[:, c] = irfft(rfft(y[:, c], n) * rfft(ir[:, c], n), n)[:len(y)]
    return o
# 1) voice bus: mono clips -> stereo, light compression/EQ already applied per clip below
vo2 = np.stack([vo, vo], 1)[:N]
# 2) music: Kevin MacLeod "Desert City" (CC BY 4.0), from the 4 s mark, EQ'd to leave room for the voice
mus = rd2("Desert_City.mp3", 4.0, total + 1.0, "highpass=f=90,equalizer=f=280:t=q:w=1:g=-2.5,equalizer=f=2400:t=q:w=0.9:g=-3.5,equalizer=f=5200:t=q:w=1:g=-1.5,lowpass=f=15000")
mus = np.pad(mus, ((0, max(0, N - len(mus))), (0, 0)))[:N]
mus = fade(mus, 0.8, 1.6)
# sidechain: voice envelope -> music gain (fast attack, slow release), plus a swell on the end card
cr = 200; blk = SR // cr; nb = N // blk
e_ = np.sqrt(np.convolve(vo[:nb * blk] ** 2, np.ones(blk) / blk, "same"))[::blk][:nb]
lev = np.clip((20 * np.log10(e_ + 1e-6) + 48) / 20, 0, 1)
g = np.zeros(nb); cur = 0.0
for j in range(nb):
    tgt = lev[j]; cur += (tgt - cur) * (1 - math.exp(-1 / (cr * (0.03 if tgt > cur else 0.45)))); g[j] = cur
gain_db = -9.0 * g
tb = np.arange(nb) / cr
gain_db += np.where(tb > end_start, 4.0, 0.0)   # music opens up on the end card
gain_db = np.convolve(gain_db, np.ones(cr // 10) / (cr // 10), "same")
mus_g = np.interp(np.arange(N) / SR, tb, gain_db)
mus = mus * db(-10.0 + mus_g)[:, None].astype(np.float32)
# 3) SFX: recorded one-shots placed by cue; each has trim, level, fades and a reverb send
sfx = np.zeros((N, 2), np.float32); send = np.zeros((N, 2), np.float32); cues = []
def put(y, at, lvl_db, send_db=-60.0, pan=0.0):
    k = int(max(0, at) * SR); y = y[:max(0, N - k)]
    if pan: y = y * np.array([1 - max(0, pan) * 0.6, 1 + min(0, pan) * 0.6], np.float32)
    sfx[k:k + len(y)] += y * db(lvl_db + 4.0); send[k:k + len(y)] += y * db(lvl_db + 4.0 + send_db)
SF = {
  "whoosh":  lambda: fade(norm_peak(rd2("whoosh1.mp3", 0.0, 1.0, "highpass=f=120"), -9), 0.01, 0.25),
  "whoosh2": lambda: fade(norm_peak(rd2("whoosh3.mp3", 0.0, 0.8, "highpass=f=150"), -9), 0.01, 0.2),
  "paper":   lambda: fade(norm_peak(rd2("paper_rip.mp3", 0.0, 1.4, "highpass=f=250,equalizer=f=4000:t=q:w=1:g=-2"), -12), 0.005, 0.3),
  "curtain": lambda: fade(norm_peak(rd2("curtain.mp3", 0.3, 2.6, "highpass=f=100"), -7), 0.1, 0.9),
  "pop":     lambda: fade(norm_peak(rd2("pop.mp3", 0.0, 0.25, "highpass=f=200"), -9), 0.002, 0.04),
  "pop2":    lambda: fade(norm_peak(rd2("pop2.mp3", 0.0, 0.3, "highpass=f=200"), -10), 0.002, 0.05),
  "stone":   lambda: fade(norm_peak(rd2("stone_sarc.mp3", 0.05, 2.2, "highpass=f=60,lowpass=f=7000"), -10), 0.02, 0.9),
  "thud":    lambda: fade(norm_peak(rd2("jar_set.mp3", 1.7, 1.5, "highpass=f=70"), -8), 0.002, 0.5),
  "portal":  lambda: fade(norm_peak(rd2("portal_open.mp3", 0.0, 3.0, "highpass=f=80"), -9), 0.02, 1.0),
  "sparkle": lambda: fade(norm_peak(rd2("magic_sparkle.mp3", 0.2, 2.6, "highpass=f=300"), -13), 0.01, 1.0),
  "sand":    lambda: fade(norm_peak(rd2("sand_pour.mp3", 3.0, min(total, 9.0), "highpass=f=150,lowpass=f=9000"), -16), 1.5, 2.0),
}
for s_ in shots:
    st = s_["start"]
    if s_["type"] == "video":
        put(SF["sand"](), 0.0, -12, -14)                      # desert air under the establishing shot
        put(SF["whoosh"](), 0.0, -17, -16)
    if s_.get("sfx_in") == "whoosh":                         # torn-paper wipe: paper rip + whoosh
        put(SF["paper"](), st - 0.30, -14, -14); put(SF["whoosh2"](), st - 0.20, -17, -12); cues.append(["paper_wipe", st])
    if s_.get("sfx_in") == "paper":                          # curtain
        put(SF["curtain"](), st - 0.45, -13, -10); cues.append(["curtain", st])
    if s_.get("host"):
        put(SF["pop"](), st + s_["host"]["from"], -12, -14); cues.append(["pop", st + s_["host"]["from"]])
    if s_["type"] == "prop3d":                               # temple reveal: time-machine portal swell, stone slab, jar set down, sparkle
        put(SF["portal"](), st - 0.10, -21, -6); put(SF["stone"](), st + 0.15, -20, -5)
        put(SF["thud"](), st + 0.95, -14, -6); put(SF["sparkle"](), st + 0.85, -20, -6); cues.append(["reveal", st])
    if s_["type"] == "parallax":
        put(SF["whoosh2"](), st - 0.1, -22, -14)
put(SF["pop2"](), end_start + 0.1, -11, -12); put(SF["sparkle"](), end_start + 0.15, -22, -10)
# 4) scene reverb: dry outdoors, small room for the painting stage, big stone chamber for the temple
rooms = [(stone_ir := stereo_ir(0.45, 0.008, 5), "stage"), (stereo_ir(1.9, 0.02, 9, 0.7), "temple")]
roomgain = np.zeros((N, 2), np.float32)
vsend = np.zeros((N, 2), np.float32)
tt_ = np.arange(N) / SR
def bump(a, b, v, x):  # smooth send level between times
    m = np.clip((tt_ - a) / 0.15, 0, 1) * np.clip((b - tt_) / 0.15, 0, 1); x += (m * v)[:, None]
vlev = np.zeros((N, 2), np.float32)
tlev = np.zeros((N, 2), np.float32)
for s_ in shots:
    if s_["type"] in ("stage", "parallax"): bump(s_["start"], s_["end"], 0.16, vlev)
    elif s_["type"] == "prop3d": bump(s_["start"], s_["end"] + 5, 0.30, tlev)
    else: bump(s_["start"], s_["end"], 0.03, vlev)
rev_small = conv(vo2 * vlev + send * 0.6, rooms[0][0]); rev_big = conv(vo2 * tlev + send, rooms[1][0])
def _rms(x, m=None):
    x = x if m is None else x[m]; return round(20 * math.log10(np.sqrt(np.mean(x ** 2)) + 1e-9), 1)
_sp = np.repeat(lev > 0.35, blk)[:N]; _sp = np.pad(_sp, (0, N - len(_sp)))
STEMS = dict(voice=_rms(vo2, _sp), music_in_speech=_rms(mus, _sp), music_in_gaps=_rms(mus, ~_sp), sfx_peak=round(20*math.log10(np.abs(sfx).max()+1e-9),1), sfx_rms_active=_rms(sfx, np.abs(sfx).max(1) > 1e-4))
print("STEMS dBFS", STEMS)
# 5) mix: voice leads; music is a bed; SFX sit in the gaps
mix = vo2 * 1.0 + mus + sfx + rev_small * 0.9 + rev_big * 0.9
mix = np.tanh(mix * 0.9) / 0.9 * 0.97 if np.abs(mix).max() > 1 else mix  # catch rogue peaks before the limiter
writewav(f"{W}/mix_raw.wav", mix[:int(total * SR)])
raw_ = f"{W}/mix_raw.wav"; lim = f"{W}/mix_lim.wav"
sh(["ffmpeg","-y","-i",raw_,"-af","acompressor=threshold=-18dB:ratio=2.2:attack=15:release=250:makeup=1,alimiter=limit=0.85:attack=3:release=60:level=false","-ar","48000",lim])
mj = subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",lim,"-af","loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json","-f","null","-"], capture_output=True, text=True).stderr
mj = json.loads(mj[mj.rindex("{"):mj.rindex("}") + 1])
sh(["ffmpeg","-y","-i",lim,"-af",f"loudnorm=I=-14:TP=-1.5:LRA=9:measured_I={mj['input_i']}:measured_TP={mj['input_tp']}:measured_LRA={mj['input_lra']}:measured_thresh={mj['input_thresh']}:offset={mj['target_offset']}:linear=true","-ar","48000",f"{OUT}/mix.wav"])
tick("music_sfx_mix", t0)
# ---- copy art into public (only files that live in the proof/ or studio/ source dirs; others are already in public/) ----
for s_ in S["shots"]:
    for key in ("bg", "mid"):
        src = os.path.join(PROOF, s_.get(key, "") or "")
        if s_.get(key) and os.path.isfile(src):
            os.makedirs(os.path.dirname(f"{OUT}/../{s_[key]}"), exist_ok=True); shutil.copy(src, f"{OUT}/../{s_[key]}")
data = dict(S, words=words, sentences=sent, shots=shots, end_start=end_start, total=round(total, 3),
            frames=int(math.ceil(total * FPS)), mouth=[round(float(x), 3) for x in env], cues=cues, timings=T)
json.dump(data, open(f"{OUT}/data.json", "w"), ensure_ascii=False)
print(json.dumps(dict(total=round(total, 2), shots=[(s["type"], s["start"], s["end"]) for s in shots], timings=T)))
