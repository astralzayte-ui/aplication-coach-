# Injecte les temps des mots, les kicks et la durée dans le gabarit.
# Usage : python3 -I build.py template/clip.html final_words.json kicks.json DUREE sortie.html
import sys
h=open(sys.argv[1]).read()
h=h.replace('/*WORDS*/[]',open(sys.argv[2]).read()).replace('/*KICKS*/[]',open(sys.argv[3]).read()).replace('/*DUR*/75',sys.argv[4])
open(sys.argv[5],'w').write(h)
