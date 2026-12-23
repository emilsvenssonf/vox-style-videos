"""python sounds.py -> sound.wav. S[n] = the second shot number n starts (written by render.mjs). This is the starter's list: replace it with yours."""
from sound import *
for t in S[1:-1]: whoosh(t - .06, .4, .26); paper(t + .24, .3)   # every cut in the starter lands on paper. In your film: projector() under old film, click() + static() for the TV, boom() for a big title
mix(under=11.5, duck=6.5, effects=.42)
