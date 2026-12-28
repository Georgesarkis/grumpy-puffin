# The puffin's voice. Reads {"clips":[{"file":"x.wav","text":"..."}]} from stdin and writes the sound files.
# Free and local: Kokoro (Apache 2.0). Played a bit faster and higher, so it sounds like a cross little bird.
import json, os, re, sys, wave
import numpy as np
from kokoro_onnx import Kokoro

MODELS, OUT, PITCH, RATE = os.environ["VOICE_DIR"], sys.argv[1], 1.42, 24000
voice = Kokoro(f"{MODELS}/kokoro-v1.0.int8.onnx", f"{MODELS}/voices-v1.0.bin")
# File names: "backends.py" is read as "backends dot pie", not as the end of a sentence.
spoken = lambda t: re.sub(r"(\w)\.(\w{1,4})\b", r"\1 dot \2", t).replace(" dot py", " dot pie")
for clip in json.load(sys.stdin)["clips"]:
    sound, _ = voice.create(spoken(clip["text"]), voice="am_puck", speed=1.08 / PITCH, lang="en-us")
    sound = np.interp(np.arange(0, len(sound), PITCH), np.arange(len(sound)), sound)
    loud = np.where(abs(sound) > .012)[0]
    if not len(loud):
        continue
    sound = sound[loud[0]:loud[-1] + 900]
    path = f"{OUT}/{os.path.basename(clip['file'])}"
    with wave.open(path + ".part", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes((sound / abs(sound).max() * .85 * 32767).astype("<i2").tobytes())
    os.replace(path + ".part", path)
