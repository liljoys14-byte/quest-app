# usage : tri.sh sortie vue(json) rots "cfg1" "cfg2" "cfg3" ...
out=$1; V=$2; R=$3; shift 3; i=0; L=""
for c in "$@"; do T=${T:-480} node /home/user/quest-app/rig/banc_main/n55_travail/v.cjs /tmp/n55/_t$i.png ${MODE:-geometrie} "$c" 1 $R "$V" 2>&1 | grep -v "^$" | tail -2; L="$L /tmp/n55/_t$i.png"; i=$((i+1)); done
python3 - $out $L <<'P'
import sys
from PIL import Image
ims=[Image.open(f) for f in sys.argv[2:]];w=max(i.size[0] for i in ims);h=sum(i.size[1] for i in ims);S=Image.new('RGB',(w,h));y=0
for im in ims:S.paste(im,(0,y));y+=im.size[1]
S.save(sys.argv[1])
P
