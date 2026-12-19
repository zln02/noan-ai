"""Prepare the optional local election music pack from the operator's 58:30 WAV.
python3 tools/prepare-vote-music.py <source.wav> <output.mp3>  (FFmpeg required)
Keep the source private. Only use an approved mix for the public broadcast.
"""
import re
import subprocess
import sys
import tempfile
from pathlib import Path

# Source time, seconds used, loop start, title. Each bed ends on a blend back
# to its loop start. The news sting is heard once, not on every repeat.
TRACKS = [
    (0, 49, 4, "News Time"),
    (439.0, 78, 4.72, "All Systems Go"),
    (1511.6, 62, 6, "Growing Power"),
    (1188.55, 26, 4.35, "Between The Eyes"),
    (2326.35, 24, 0, "Vote Me In"),
    (3341.65, 35, 0, "National Triumph"),
]


def ff(*args):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-nostats", *args],
                          check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True).stderr


def build(source, target, folder):
    tracks = []
    for i, (start, duration, loop, title) in enumerate(TRACKS):
        clip = folder / f"{i}.wav"
        src = ["-ss", str(start), "-t", str(duration), "-i", source]
        report = ff(*src, "-af", "ebur128=peak=true", "-f", "null", "-")
        lufs = float(re.findall(r"I:\s+(-?[.\d]+) LUFS", report)[-1])
        gain = -16.5 - lufs
        print(title, round(lufs, 1), "LUFS / gain", round(gain, 1), "dB", flush=True)
        fx = f"volume={gain}dB,afade=t=in:d=0.04"
        if loop:
            fx += (f",asplit=2[main][tail];[tail]atrim=start={loop-1.6}:end={loop},"
                   "asetpts=PTS-STARTPTS[back];[main][back]acrossfade=d=1.6:c1=qsin:c2=qsin,"
                   f"apad,atrim=duration={duration+1}")
        ff(*src, "-filter_complex", fx, "-ar", "44100", "-ac", "2", clip)
        tracks += ["-i", clip]
    # Offsets in seconds: 0, 50, 129, 192, 219. Victory and closing play once.
    chain = ("[4:a][5:a]acrossfade=d=2.5:c1=qsin:c2=qsin,afade=t=out:st=53:d=3.5[end];"
             "[0:a][1:a][2:a][3:a][end]concat=n=5:v=0:a=1,alimiter=limit=0.78:level=false:latency=1")
    ff(*tracks, "-filter_complex", chain, "-map_metadata", "-1", "-metadata", "title=개표방송 음악 01",
       "-codec:a", "libmp3lame", "-b:a", "160k", "-n", target)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    with tempfile.TemporaryDirectory() as tmp:
        try:
            build(Path(sys.argv[1]), Path(sys.argv[2]), Path(tmp))
        except subprocess.CalledProcessError as error:
            sys.exit(error.stderr[-600:])
