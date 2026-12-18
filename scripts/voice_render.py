"""voice_render.py: render narration clips with Kokoro (called by voice.mjs; not meant to be run by hand).
stdin: {"voice": "am_michael", "speed": 1.0, "cache": "<dir>", "clips": [{"i": 3, "text": "..."}]}
stdout: {"clips": [{"i": 3, "file": "<cache>/<hash>.mp3", "dur": 12.4}]}
Clips are cached by (voice, speed, text), so re-running after editing one caption only renders that one."""
import hashlib, json, os, sys, warnings
warnings.filterwarnings('ignore')
job = json.load(sys.stdin)
voice, speed, cache = job['voice'], float(job.get('speed', 1.0)), job['cache']
os.makedirs(cache, exist_ok=True)
out, pipe = [], None
for c in job['clips']:
    h = hashlib.sha1(f"{voice}|{speed}|{c['text']}".encode()).hexdigest()[:16]
    mp3, meta = os.path.join(cache, h + '.mp3'), os.path.join(cache, h + '.json')
    if not os.path.exists(meta):
        if pipe is None:
            from kokoro import KPipeline
            import numpy as np, soundfile as sf
            pipe = KPipeline(lang_code='b' if voice[0] == 'b' else 'a', repo_id='hexgrad/Kokoro-82M')
        audio = np.concatenate([a.numpy() for _, _, a in pipe(c['text'], voice=voice, speed=speed)])
        audio = np.concatenate([np.zeros(int(24000 * 0.12), dtype=audio.dtype), audio])   # a breath before the sentence
        sf.write(mp3, audio, 24000, format='MP3')
        json.dump({'dur': round(len(audio) / 24000, 3), 'text': c['text']}, open(meta, 'w'))
        print(f"  rendered beat {c['i']}: {len(audio) / 24000:.1f}s", file=sys.stderr, flush=True)
    out.append({'i': c['i'], 'file': mp3, 'dur': json.load(open(meta))['dur']})
print(json.dumps({'clips': out}))
