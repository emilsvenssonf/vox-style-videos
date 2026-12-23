"""The sounds of "This Land Has No Country". Music: "Investigations" by Kevin MacLeod, not included."""
from sound import *
ARRIVE, LEAVE = at(0, '800') - .1, at(11, 'away') + .25
whoosh(0, ARRIVE + .15, .5, 180, 1400); slap(ARRIVE - .1, .5, 1.3); shimmer(ARRIVE - .45, 1.3); whoosh(LEAVE - .1, END - LEAVE + .1, .4, 180, 1400)      # zoom in, glow, zoom out
slap(at(0, '800')); slide(at(0, 'no'), .45, .3)
whoosh(at(1, 'It'), .9, .16); slap(at(1, 'Egypt'), .55, 1.3); slap(at(1, 'Sudan'), .55, 1.4); pencil(at(1, 'between') + .1, at(1, 'between') + .6, .16, 2)
slide(at(1, 'each') + .05, .4, .34); slide(at(1, 'belongs'), .45, .36); slide(at(1, 'other') + .05, .4, .3)                                              # the hands push the piece
slap(at(2, '1899'), .55); slap(at(2, 'British'), .6, 1.6); pencil(at(2, 'drew'), at(2, 'line', 'b') - .15, .26, 1.2)
slap(at(3, 'Three'), .55); slide(at(3, 'Three'), .4, .2); pencil(at(3, 'drew'), at(3, 'tribes'), .24, 5)
for i in range(7): slap(at(3, 'crooked') + i * .13, .16, .6)                                                                                               # tents
slide(at(4, 'two'), .5, .32); slap(at(5, 'This') - .1, .5, 1.3); slap(at(5, 'Bir')); whoosh(at(6, 'And'), .6, .16)
slap(at(6, 'Hala')); [slap(at(6, 'ten') - .1 + i * .085, .3, .7) for i in range(10)]; slap(at(6, 'bigger')); slap(at(6, 'Red'), .45)
for line, how in ((7, 'straight'), (8, 'crooked')): slide(at(line, how), .25, .22); slap(at(line, 'gives'), .55, 1.2); slap(at(line, 'Hala'), .5, 1.5)
slap(at(9, 'hands')); slap(at(9, 'other')); slide(at(10, 'small'), .5, .34); slide(at(10, 'up'), .7, .38)
whoosh(at(11, 'And'), .6, .16); [slide(t, .35, .34) for t in (at(11, 'both'), at(11, 'countries') + .1, at(11, 'keep') + .1)]
room(); tune(.14, 0, END, .02); mix(under=13, duck=4, effects=.3)
