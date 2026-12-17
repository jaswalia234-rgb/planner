#!/bin/sh
# Run on the Mac from the repo root: fetches Google Punjabi TTS into audio2/
mkdir -p audio2
g(){ curl -s -A "Mozilla/5.0" -o "audio2/$1.mp3" -G "https://translate.google.com/translate_tts" --data-urlencode "q=$2" -d "ie=UTF-8&tl=pa&client=tw-ob"; }
g ka ਕ; g pa ਪ; g ta ਤ; g ra ਰ; g la ਲ
g pataa ਪਤਾ; g raat ਰਾਤ; g kaar ਕਾਰ; g laal ਲਾਲ
g sentence2 "ਹਾਂ, ਕਾਰ ਲਾਲ"
ls -la audio2
