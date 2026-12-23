"""python sounds.py -> sound.wav. One sound for every move you can see, on the same word as in scene.js. This is the starter's list: replace it with yours."""
from sound import *
whoosh(0, 1.2, .4); shimmer(.6, 1.2, .2)                     # the opening zoom and the glow
slap(at(0, C['words'][2]['w']), .5)                          # a card lands
slide(at(1, next(c['w'] for c in C['words'] if c['s'] == 1)), .45, .32)   # a piece of paper moves
room()
mix()
