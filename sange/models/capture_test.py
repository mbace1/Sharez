# capture_test.py - the ronin's body wearing captured motion, to look at. python capture_make.py cut (walk, rise, shamble) first
from ronin import *
class Npz:
    def __init__(s, f): s.npz = f
CLIPS = dict(McCut=Npz('try_cut.npz'), McWalk=Npz('try_walk.npz'), McRise=Npz('try_rise.npz'), McShamble=Npz('try_shamble.npz'))
