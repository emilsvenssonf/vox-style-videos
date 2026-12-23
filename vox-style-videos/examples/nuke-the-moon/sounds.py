"""The sounds of "The Plan to Nuke the Moon". Music: made with Everygen, not included."""
from sound import *
assert len(S) == 23, 'the shot list changed: check the shot numbers below'
for a, b in ((0, 2), (8, 9), (10, 11), (12, 15), (17, 18), (21, 22)): projector(S[a], S[b])                          # under old film
boom(S[1] - .02, 2.2, .75); marker(at(0, 'moon'), at(0, 'moon') + .42, .16)
whoosh(S[3] - .1, .45, .34); paper(S[3] + .28, .42); whoosh(S[4] - .05, .4, .26); paper(S[4] + .3, .36); paper(S[4] + .46, .46); marker(at(2, 'report'), at(2, 'report') + .4, .18); paper(S[5], .22)
marker(at(2, 'study') - .1, at(2, 'flights', 'b') - .1, .24); boom(at(3, 'so') - .04, .9, .3)
whoosh(S[7] - .25, .5, .22, 100, 900); boom(S[7], 2.4, .34)
for i in (9, 16): click(S[i] - .02, .34); static(S[i])                                                                # the TV
paper(at(4, '1957') - .06, .16); paper(at(8, '1958') - .06, .16)
beeps(S[12], S[13] - .05); rumble(S[14] + .3, S[15] - S[14] + 1.0); boom(at(7, 'ground') + .02, 2.0, .85); boom(at(7, 'ground') + .5, 1.6, .5)     # Sputnik, then the rocket
for i in (18, 19, 20): whoosh(S[i] - .06, .42, .3); paper(S[i] + .24, .26)
marker(at(8, 'air') + .1, at(8, 'quietly') + .1, .2); marker(S[19] + .3, S[19] + .95, .2); marker(S[20] + .34, S[20] + .78, .2)
name = at(9, 'a119')
for k in (0, .42, .7, .92): click(name + .02 + k, .4)
boom(name + .94, 2.2, .45)
flip, groove, hit = at(3, 'so') - .04, S[8], name + .94                                                               # the music stops for the question, starts again with 1957, ends on the name
tune(2.5, 0, flip, .05, 1.35); tune(17.5, flip, groove, 1.0, 1.35); tune(20, groove, hit, .12); tune(47.5, hit, END, .5, 1.5)
mix(under=11.5, duck=6.5, effects=.42)
