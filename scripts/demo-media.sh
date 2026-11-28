#!/usr/bin/env bash
# Generates the demo's sample media into demo/public/media (committed; run again only to change them). Everything is
# synthetic (ffmpeg's own test sources), so there is nothing to license: 5 vertical clips 480x854 (H.264 + AAC, faststart,
# each well under 400 KB) with a JPG poster, 6 JPG photos (720px wide) and 2 short voice notes (m4a).
#   bash scripts/demo-media.sh
set -euo pipefail
cd "$(dirname "$0")/.."
FF="${FFMPEG:-$(command -v ffmpeg || echo /opt/homebrew/bin/ffmpeg)}"
OUT=demo/public/media
mkdir -p "$OUT"
ff() { "$FF" -hide_banner -loglevel error -y "$@"; }

# clip <name> <video filter graph> <tone Hz>: 5 s, 24 fps, a quiet sine tone as the sound.
clip() {
  ff -f lavfi -i "$2" -f lavfi -i "sine=frequency=$3:duration=5:sample_rate=32000" -t 5 \
    -vf "format=yuv420p" -c:v libx264 -preset slow -crf 31 -maxrate 450k -bufsize 900k -pix_fmt yuv420p -r 24 \
    -c:a aac -b:a 48k -ac 1 -af "volume=0.25" -movflags +faststart -shortest "$OUT/$1.mp4"
  ff -ss 1.5 -i "$OUT/$1.mp4" -frames:v 1 -q:v 5 "$OUT/$1.jpg"
}
clip clip1 "gradients=s=480x854:r=24:d=5:speed=0.04:n=4:seed=7" 330
clip clip2 "mandelbrot=s=480x854:r=24:end_scale=0.02,hue=h=t*55:s=1.4" 440
clip clip3 "life=s=240x427:r=24:mold=12:ratio=0.08:seed=3:life_color=#ffd166:death_color=#6a1b9a:mold_color=#ef476f,scale=480:854:flags=neighbor,hue=h=t*35" 262
clip clip4 "testsrc2=s=480x854:r=24,hue=h=t*50:s=1.3" 523
clip clip5 "gradients=s=480x854:r=24:d=5:speed=0.07:n=5:type=radial:seed=21,hue=h=t*25" 392

# photo <name> <source graph> <seek seconds>: one frame as a 720 px wide JPG.
photo() { ff -f lavfi -i "$2" -ss "$3" -frames:v 1 -vf "scale=720:-2,format=yuvj420p" -q:v 5 "$OUT/$1.jpg"; }
photo photo1 "gradients=s=720x900:r=1:n=4:seed=11:type=linear" 0
photo photo2 "gradients=s=720x900:r=1:n=6:seed=5:type=radial" 0
photo photo3 "mandelbrot=s=720x900:r=1:end_scale=0.3,hue=h=140" 6
photo photo4 "life=s=360x450:r=1:mold=8:ratio=0.1:seed=9:life_color=#06d6a0:death_color=#118ab2:mold_color=#ffd166,scale=720:900:flags=neighbor" 12
photo photo5 "testsrc2=s=720x900:r=1,hue=h=210:s=0.8" 0
photo photo6 "gradients=s=720x900:r=1:n=3:seed=33:type=circular,hue=h=60" 0

# voice <name> <audio source graph>: ~4 s of mono AAC.
voice() { ff -f lavfi -i "$2" -t 4 -af "volume=0.9,afade=t=in:d=0.2,afade=t=out:st=3.6:d=0.4" -c:a aac -b:a 40k -ar 24000 -ac 1 -movflags +faststart "$OUT/$1.m4a"; }
voice voice1 "aevalsrc='0.45*sin(2*PI*(190+70*sin(2*PI*3*t))*t)*(0.6+0.4*sin(2*PI*4.5*t))':s=24000:d=4"
voice voice2 "anoisesrc=d=4:c=pink:a=0.5:r=24000,tremolo=f=5:d=0.8,lowpass=f=1800"

ls -l "$OUT" | awk 'NR>1{printf "%7d  %s\n", $5, $9}'
