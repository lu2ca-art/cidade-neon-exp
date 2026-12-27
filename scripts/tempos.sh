#!/bin/zsh
# alterna antes (3110) e depois (3111): 7+7 desktop, 3+3 celular medio, 3+3 celular baixo
cd ~/vigia-work/retrato-2712
S=.prova/saida
run() { # nome lado W H Q
  local d=$S/$1-$2; mkdir -p $d
  local porta=3110; [ $2 = depois ] && porta=3111
  BASE=http://localhost:$porta NOPROF=1 DPR=2 DUR=30000 W=$3 H=$4 Q="$5" node .prova/desempenho/medir.mjs disco $d > $d/log.txt 2>&1
  echo "$1 $2 feito"
}
for i in 1 2 3 4 5 6 7; do
  if (( i % 2 )); then run pc$i antes 1280 800 ""; run pc$i depois 1280 800 ""; else run pc$i depois 1280 800 ""; run pc$i antes 1280 800 ""; fi
done
for q in medio baixo; do for i in 1 2 3; do
  if (( i % 2 )); then run cel-$q$i antes 390 844 "&qualidade=$q"; run cel-$q$i depois 390 844 "&qualidade=$q"; else run cel-$q$i depois 390 844 "&qualidade=$q"; run cel-$q$i antes 390 844 "&qualidade=$q"; fi
done; done
echo TUDO
