"""prep.py scene.json -> public/<lang>/ : voice (TTS or recording), word timings, mouth envelope,
generated music + SFX, final mix at -14 LUFS, timeline data.json for Remotion. Length is driven by the script."""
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
    sh(["ffmpeg","-y","-i",raw,"-af","silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,highpass=f=70,afftdn=nf=-30","-ar",str(SR),"-ac","1",wav])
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
# ---- music: generated, warm plucked marimba-ish + pad, 92 BPM, D dorian ----
rng = np.random.default_rng(11); t = np.arange(N) / SR; mus = np.zeros(N, np.float32)
bpm = 92; beat = 60 / bpm; notes = [62, 65, 69, 67, 64, 62, 69, 72, 71, 67, 65, 64]
def hz(n): return 440 * 2 ** ((n - 69) / 12)
for b in range(int(total / beat * 2) + 2):
    st = b * beat / 2; k = int(st * SR)
    if k >= N: break
    n = notes[b % len(notes)] + (12 if b % 8 == 7 else 0); f = hz(n); L_ = min(int(1.2 * SR), N - k); tt = np.arange(L_) / SR
    tone = (np.sin(2*np.pi*f*tt) + 0.35*np.sin(2*np.pi*4*f*tt)*np.exp(-tt*18)) * np.exp(-tt * 5.5) * (0.16 if b % 2 == 0 else 0.10)
    mus[k:k+L_] += tone
chords = [[50, 57, 62, 65], [48, 55, 60, 64], [46, 53, 58, 62], [48, 55, 60, 67]]
bar = beat * 4
for c in range(int(total / bar) + 2):
    k = int(c * bar * SR); L_ = min(int(bar * SR * 1.1), N - k)
    if L_ <= 0: break
    tt = np.arange(L_) / SR; envp = np.minimum(1, tt / 0.6) * np.minimum(1, (bar * 1.1 - tt) / 0.5)
    for n in chords[c % 4]:
        f = hz(n); mus[k:k+L_] += 0.025 * envp * (np.sin(2*np.pi*f*tt) + 0.3*np.sin(2*np.pi*2.003*f*tt))
# soft shaker on off-beats
for b in range(int(total / beat) + 1):
    k = int((b + 0.5) * beat * SR); L_ = min(int(0.06 * SR), N - k)
    if L_ <= 0: break
    nz = rng.standard_normal(L_) * np.exp(-np.arange(L_) / SR * 70) * 0.03
    mus[k:k+L_] += np.diff(np.concatenate([[0], nz]))
ir = rng.standard_normal(int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 3.2) * 0.02
from numpy.fft import rfft, irfft
nn = 1 << int(np.ceil(np.log2(N + len(ir))))
wet = irfft(rfft(mus, nn) * rfft(ir, nn), nn)[:N]
mus = 0.8 * mus + 0.5 * wet
# ducking under voice, swell on end card
duck = np.repeat(np.clip(env, 0, 1), hop)[:N]; duck = np.pad(duck, (0, max(0, N - len(duck))))
duck = np.convolve(duck, np.ones(SR // 8) / (SR // 8), "same")
mus *= (1 - 0.55 * np.clip(duck * 1.5, 0, 1)) * np.clip((total - t) / 0.8, 0, 1) * np.clip(t / 0.4, 0, 1)
# ---- SFX: generated ----
sfx = np.zeros(N, np.float32); cues = []
def place(y, at):
    k = int(at * SR); y = y[:max(0, N - k)]; sfx[k:k + len(y)] += y
def whoosh(d=0.55):
    n = int(d * SR); x = rng.standard_normal(n); tt = np.arange(n) / n
    out = np.zeros(n); lp = 0.0; cut = 0.02 + 0.25 * np.sin(np.pi * tt) ** 2
    for j in range(n): lp += cut[j] * (x[j] - lp); out[j] = lp
    return (out * np.sin(np.pi * tt) ** 1.5 * 0.5).astype(np.float32)
def paper(d=0.35):
    n = int(d * SR); x = rng.standard_normal(n) * (rng.random(n) < 0.25); x = np.diff(np.concatenate([[0], x]))
    return (x * np.exp(-np.arange(n) / SR * 9) * 0.22).astype(np.float32)
def pop():
    n = int(0.18 * SR); tt = np.arange(n) / SR; f = 900 * np.exp(-tt * 18) + 300
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 22) * 0.35).astype(np.float32)
def sparkle():
    out = np.zeros(int(0.9 * SR))
    for j, n in enumerate([84, 88, 91, 96]):
        k = int(j * 0.07 * SR); tt = np.arange(len(out) - k) / SR
        out[k:] += np.sin(2 * np.pi * hz(n) * tt) * np.exp(-tt * 7) * 0.08
    return out.astype(np.float32)
FX = dict(whoosh=whoosh, paper=paper, pop=pop, sparkle=sparkle)
for s_ in shots:
    if s_.get("sfx_in"): place(FX[s_["sfx_in"]](), max(0, s_["start"] - 0.25)); cues.append([s_["sfx_in"], s_["start"]])
    if s_.get("host"): place(pop(), s_["start"] + s_["host"]["from"]); cues.append(["pop", s_["start"] + s_["host"]["from"]])
    if s_["type"] == "prop3d": place(sparkle(), s_["start"] + 0.9); cues.append(["sparkle", s_["start"] + 0.9])
    if s_["type"] == "video": place(whoosh(0.7), max(0, s_["start"]))
if S["end_card"].get("sfx_in"): place(FX[S["end_card"]["sfx_in"]](), end_start + 0.1)
place(paper(), 0.0)
mix = vo * 1.0 + mus * 0.55 + sfx
writewav(f"{W}/mix_raw.wav", mix[:int(total * SR)])
sh(["ffmpeg","-y","-i",f"{W}/mix_raw.wav","-af","loudnorm=I=-14:TP=-1.5:LRA=9","-ar","48000",f"{OUT}/mix.wav"])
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
