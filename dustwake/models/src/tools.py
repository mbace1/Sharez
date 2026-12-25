# tools.py - what he holds, built to be held up to the eye: the rifle, the skyhook, a stick.
#   pip install bpy && python tools.py [rifle hook stick]     writes ../tools.glb
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from toolkit import *

COL = dict(toolbrass=((.62, .36, .10), 1, .34), toolblue=((.055, .058, .068), 1, .36), toolsteel=((.34, .34, .35), 1, .38), toolwood=((.20, .068, .024), 0, .42), toolleather=((.17, .075, .030), 0, .70), toolhide=((.40, .27, .15), 0, .85), toolink=((.030, .017, .010), .3, .8), toolcase=((.70, .42, .13), 1, .24), toollead=((.27, .23, .21), 1, .55),
  toolcopper=((.66, .25, .11), 1, .32), toolrubber=((.022, .020, .020), 0, .75), toolclay=((.62, .56, .47), 0, .35), tooltooth=((.72, .60, .42), 0, .38), toolred=((.42, .030, .018), .2, .42), coilglow=((.787, .147, .022), 0, .4, (1, .17, .013)), dialglow=((1, .787, .448), 0, .4, (1, .52, .10)), toolpaper=((.50, .055, .030), 0, .80), toolwax=((.52, .30, .13), 0, .5), toolfuse=((.50, .44, .33), 0, .9), toollabel=((.70, .58, .38), 0, .85))

def rifle():
    """a brass lever gun that has been somebody's for a long time. Muzzle at z .86, y .055; the hand at (0, -.075, -.045)"""
    B, S_, W = 'toolbrass', 'toolblue', 'toolwood'; body, bolt, lev, ham, charm, shells = [], [], [], [], [], []; hw = .0168
    # barrel: eight flats, a crown, a hole. the tube under it
    bar = lathe([(0, .842), (.0046, .842), (.0048, .8585), (.0070, .8605), (.0112, .8570), (.0112, .60), (.0118, .165)], S_, 8, (0, .055, 0), phase=.5); body.append(bevel(bar, .0011, 2, 24))
    body.append(bevel(lathe([(.0088, .160), (.0088, .792), (.0098, .794), (.0098, .806), (.0070, .812), (0, .813)], S_, 20, (0, .0325, 0)), .0007, 1)); body.append(lathe([(.0099, .797), (.0092, .7985), (.0099, .800)], S_, 20, (0, .0325, 0)))
    def band(z, d=.013, m=B):
        o = [(math.cos(a) * .0145, .055 + max(0, math.sin(a)) * .0140) for a in np.linspace(0, math.pi, 11)] + [(-.0125, .044), (-.0122, .0325)] + [(-math.cos(a) * .0120, .0325 - math.sin(a) * .0125) for a in np.linspace(0, math.pi, 9)][1:-1] + [(.0122, .0325), (.0125, .044)]
        body.append(bevel(slab(o, (z - d / 2, z + d / 2), m, 'z'), .0011, 2)); body.extend(screw((.0127, .0435, z), (1, 0, 0), .0031, 'toolsteel', z * 9))
    band(.475, .016); band(.742, .011, S_)
    # sights: a horned leaf at the back, a brass bead at the front
    body.append(bevel(slab([(.800, .064), (.846, .064), (.843, .0705), (.836, .0735), (.806, .0675)], .0036, S_), .0008, 2)); body.append(bevel(slab([(.8185, .068), (.838, .0715), (.837, .0800), (.8255, .0800)], .0011, S_), .0004, 1)); body.append(lathe([(0, .8230), (.0017, .8238), (.0021, .8255), (.0017, .8275), (0, .8280)], B, 12, (0, .0806, 0)))
    horn = [(-.0092, .066), (.0092, .066), (.0100, .0745), (.0086, .0830), (.0058, .0868), (.0068, .0815), (.0052, .0772), (.0016, .0752), (.0010, .0732), (-.0010, .0732), (-.0016, .0752), (-.0052, .0772), (-.0068, .0815), (-.0058, .0868), (-.0086, .0830), (-.0100, .0745)]
    body.append(bevel(slab(horn, (.232, .2362), S_, 'z'), .0006, 1)); body.append(bevel(slab([(.232, .0655), (.300, .0655), (.300, .0670), (.240, .0705), (.232, .0710)], .0052, S_), .0006, 1)); body += screw((0, .0672, .290), (0, 1, 0), .0026)
    # the brass
    out = [(.1680, .020), (.1680, .0660), (.1600, .0705), (.1480, .0725), (-.0180, .0725), (-.0440, .0610), (-.0640, .0480), (-.0900, .0400), (-.0900, .0120), (-.0620, .0020), (-.0480, -.0100), (.1060, -.0135), (.1300, -.0120), (.1500, .0020)]
    rec = slab(out, hw, B); rec = cut(rec, box((0, .078, .066), (.0195, .030, .092), B)); body.append(bevel(rec, .0021, 3))
    body.append(bevel(slab([(.0390, .0165), (.0850, .0165), (.0850, .0355), (.0390, .0355)], (-.0182, -.0160), B), .0007, 2)); body.append(bevel(slab([(.0420, .0190), (.0820, .0190), (.0820, .0330), (.0420, .0330)], (-.0190, -.0165), S_), .0006, 1)); body.append(bevel(slab([(.0450, .0215), (.0640, .0215), (.0600, .0305), (.0450, .0305)], (-.0196, -.0170), 'toolsteel'), .0005, 1)); body.append(bevel(slab([(.156, .022), (.1735, .022), (.1735, .068), (.156, .070)], .0186, B), .0016, 2))
    bolt.append(bevel(lathe([(.0072, .0205), (.0084, .0215), (.0084, .1100), (.0070, .1112)], 'toolsteel', 20, (0, .0655, 0)), .0005, 1)); bolt.append(bevel(box((.0060, .0715, .070), (.0040, .0036, .070), 'toolsteel'), .0005, 1))
    for z, y, r in ((.1500, .0360, .0044), (-.0300, .0420, .0040), (.0100, -.0040, .0036), (.1300, .0000, .0034)):
        body.extend(screw((hw - .0002, y, z), (1, 0, 0), r, 'toolsteel', z * 31)); body.extend(screw((-hw + .0002, y, z), (-1, 0, 0), r, 'toolsteel', z * 17))
    # cut into the side: her, coiled, with her mouth open; and what it says on the box it came in
    x = hw + .00012; a = np.linspace(0, 1, 70); sp = [(-.0080 + math.cos(6.4 + q * 13.5) * (.0045 + .0135 * q), .0230 + math.sin(6.4 + q * 13.5) * (.0040 + .0125 * q)) for q in a]; body.append(ribbon(sp, .00075, x))
    for q in range(6, 66, 3): s0 = np.array(sp[q]); c = np.array([-.0080, .0230]); d = (s0 - c) / np.linalg.norm(s0 - c); body.append(ribbon([s0 + d * .0009, s0 + d * .0024, s0 + d * .0034], .00032, x))
    for z0, z1, y in ((-.040, .148, -.0085), (-.012, .148, .0670)): body.append(ribbon([(z, y) for z in np.linspace(z0, z1, 24)], .00045, x)); body.append(ribbon([(z, y + (.0021 if y < 0 else -.0021)) for z in np.linspace(z0, z1, 24)], .00028, x))
    t = words('KELSO WELLS  No 7', .0085); t.turn('Y', 90).move(x, .0002, .086); body.append(t)
    # eight in the loops on the side: what is left is what you see
    lz = [.036 + .0136 * i for i in range(8)]; pts = [(z, .0) for z in lz]
    body.append(bevel(slab([(.0265, .0170), (.1415, .0170), (.1415, .0480), (.0265, .0480)], (hw - .0008, hw + .0020), 'toolleather'), .0008, 2))
    for yy in (.0250, .0405):
        c = []; [c.extend([(hw + .0030, yy, z - .0068), (hw + .0110, yy, z - .0040), (hw + .0134, yy, z), (hw + .0110, yy, z + .0040)]) for z in lz]; c.append((hw + .0030, yy, lz[-1] + .0068)); c = smooth(c, 3); body.append(bevel(sweep(c, 1, 'toolleather', shape=[(-.0008, -.0036), (.0008, -.0036), (.0008, .0036), (-.0008, .0036)], up=(0, 1, 0)), .0003, 1, rim=0))
    for i, z in enumerate(lz):
        q = lathe([(0, .0040), (.0030, .0041), (.0031, .0036), (.0052, .0036), (.0059, .0044), (.0059, .0056), (.0050, .0064), (.0054, .0074), (.0054, .0400), (.0050, .0412)], 'toolcase', 14, axis='y').move(hw + .0070, .0110, z); l = lathe([(.0047, .0405), (.0046, .0445), (.0036, .0490), (.0018, .0512), (0, .0515)], 'toollead', 12, axis='y').move(hw + .0070, .0110, z); shells.append((f'rifle_shell{i}', (hw + .0070, .0110, z), [q, l]))
    # hammer, lever, trigger
    H = [(-.0060, -.0060), (.0060, -.0060), (.0070, .0060), (.0110, .0165), (.0095, .0215), (.0010, .0200), (-.0060, .0240), (-.0150, .0285), (-.0205, .0275), (-.0190, .0240), (-.0110, .0195), (-.0070, .0110)]; ham.append(bevel(slab([(-.0440 + a, .0560 + b) for a, b in H], .0042, 'toolsteel'), .0010, 2))
    for i in range(5): ham.append(box((0, .0560 + .0262 + .0005 * i, -.0440 - .0110 - .0018 * i), (.0074, .0006, .0007), S_))
    bar_ = [(-.0044, -.0030), (.0044, -.0030), (.0044, .0030), (-.0044, .0030)]; P_ = [(0, -.004, .058), (0, -.0145, .030), (0, -.0160, -.012), (0, -.0190, -.030), (0, -.0330, -.036), (0, -.0420, -.050), (0, -.0420, -.066), (0, -.0330, -.078), (0, -.0230, -.083)]
    lev.append(bevel(sweep(smooth(P_, 5), 1, S_, shape=bar_, up=(1, 0, 0)).turn('Z', 0), .0010, 2, rim=0))
    loop = [(0, -.0215, -.082), (0, -.0390, -.081), (0, -.0600, -.088), (0, -.0760, -.106), (0, -.0800, -.130), (0, -.0700, -.153), (0, -.0520, -.163), (0, -.0350, -.156), (0, -.0230, -.136), (0, -.0180, -.108)]; lev.append(bevel(sweep(smooth(loop, 5, True), 1, S_, closed=True, shape=bar_, up=(1, 0, 0)), .0010, 2, rim=0))
    for i in range(9): q = smooth(loop, 5, True)[9 + i * 2]; lev.append(ring(.0052, .0013, 'toolhide', q, 'x' if False else 'z', 10, 5))   # rawhide round the loop, where the glove goes
    lev += screw((.0050, -.004, .058), (1, 0, 0), .0042, 'toolsteel'); body.append(sweep(smooth([(0, -.010, -.046), (0, -.022, -.049), (0, -.031, -.046), (0, -.036, -.041)], 4), [.0030, .0028, .0025, .0022, .0021, .002, .002, .0019, .0018, .0018, .0017, .0016, .0015], 'toolsteel', shape=[(-1, -.6), (1, -.6), (1, .6), (-1, .6)], up=(1, 0, 0)))
    # wood: the wrist, the butt, the fore-end
    st = smooth([(-.084, .0260, .0152, .0165, 2.6), (-.110, .0205, .0148, .0180, 2.3), (-.140, .0080, .0152, .0215, 2.2), (-.180, -.0100, .0170, .0300, 2.3), (-.250, -.0310, .0196, .0430, 2.5), (-.330, -.0500, .0216, .0560, 2.6), (-.368, -.0580, .0222, .0610, 2.6)], 5); body.append(loft(st[::-1], W, 28)); body.append(bevel(loft([(-.3745, -.0590, .0216, .0615, 2.8), (-.3665, -.0580, .0227, .0620, 2.6)], B, 28), .0010, 1, 60))
    fo = smooth([(.1720, .0345, .0176, .0185, 3.0), (.2000, .0340, .0186, .0200, 2.8), (.3000, .0335, .0196, .0212, 2.6), (.4000, .0345, .0184, .0196, 2.7), (.4660, .0360, .0168, .0176, 3.0)], 6); body.append(loft(fo, W, 28)); body.append(bevel(slab([(-.0690, .0465), (-.1080, .0405), (-.1310, .0305), (-.1320, .0285), (-.1080, .0370), (-.0690, .0420)], .0052, S_), .0009, 2)); body += screw((0, .0385, -.112), (.0, .93, -.36), .0034)
    for i in range(9): z = .345 + .0052 * i; k = (z - .30) / .1; body.append(sweep([(math.cos(a) * (.0204 - .0010 * k), .0338 + math.sin(a) * (.0220 - .0012 * k), z + .0026 * a / TAU) for a in np.linspace(0, TAU, 25)][:-1], .00235, 'toolhide', 6, True))
    body.append(sweep(smooth([(.0190, .040, .388), (.0225, .030, .392), (.0215, .012, .390), (.0180, -.002, .396), (.0165, -.012, .393)], 5), .0013, 'toolhide', 6)); body.append(sweep(smooth([(.0195, .040, .386), (.0215, .026, .383), (.0190, .010, .379), (.0195, -.004, .377)], 5), .0013, 'toolhide', 6))
    for i, (z, k) in enumerate(((.204, 1), (.2095, 1), (.215, 1), (.2205, 1), (.2125, 2), (.236, 1), (.2415, 1), (.247, 1))): o = [(z - .0016, .046), (z + .0010, .0225)] if k == 1 else [(z - .0135, .0270), (z + .0135, .0415)]; body.append(ribbon(smooth([o[0], tuple((np.array(o[0]) + o[1]) / 2 + .0004), o[1]], 4), .0008, .0188))     # one cut for each
    # a ring on the side, and a tooth on a thong
    body += rivet((hw, .0250, -.0420), (1, 0, 0), .0050, 'toolsteel'); body.append(ring(.0080, .0016, 'toolsteel', (hw + .0050, .0180, -.0420), 'x', 20, 7)); c0 = (hw + .0060, .0095, -.0420)
    charm.append(sweep(smooth([(c0[0], c0[1] + .003, c0[2]), (c0[0] + .001, c0[1] - .010, c0[2] + .001), (c0[0], c0[1] - .022, c0[2])], 5), .0012, 'toolhide', 6)); charm.append(ring(.0040, .0014, 'toolhide', (c0[0], c0[1] - .0225, c0[2]), 'y', 14, 6))
    tz = np.linspace(0, 1, 9); charm.append(sweep([(c0[0], c0[1] - .020 - .034 * q, c0[2] + .010 * q * q) for q in tz], [.0056 * (1 - q ** 1.7) + .0004 for q in tz], 'tooltooth', 12)); charm.append(ring(.0050, .0016, B, (c0[0], c0[1] - .0245, c0[2]), 'y', 16, 6))
    sky = tree(body + bolt + lev + ham + [q for s in shells for q in s[2]]); T = {}
    T['rifle_body'] = ((0, 0, 0), finish(body, sky)); T['rifle_bolt'] = ((0, .0655, .066), finish(bolt, sky)); T['rifle_lever'] = ((0, -.004, .058), finish(lev, sky)); T['rifle_hammer'] = ((0, .0560, -.0440), finish(ham, sky)); T['rifle_charm'] = (c0, finish(charm, sky))
    for n, p, q in shells: T[n] = (p, finish(q, sky, 20))
    return T

def hook():
    """the skyhook: a crane's worth of pull in something you can carry. Its nose at z .64, y .04; the hands at (0, -.08, -.055) and (0, -.036, .13)"""
    B, S_, W, C = 'toolbrass', 'toolblue', 'toolwood', 'toolcopper'; b, coil, dial = [], [], []; cy = .038; at = (0, cy, 0)
    b.append(bevel(lathe([(.0200, -.030), (.0300, -.022), (.0300, .052), (.0330, .054), (.0330, .064), (.0290, .066), (.0290, .180), (.0345, .182), (.0345, .196), (.0400, .198), (.0400, .208), (.0300, .210)], S_, 32, at), .0011, 2))
    for i in range(5): b.append(bevel(lathe([(.0300, .002 + i * .0095), (.0352, .0026 + i * .0095), (.0352, .0058 + i * .0095), (.0300, .0064 + i * .0095)], S_, 32, at), .0006, 1))    # fins
    for i in range(8): a = (i + .5) / 8 * TAU; b += hexbolt((math.cos(a) * .0365, cy + math.sin(a) * .0365, .1975), (0, 0, -1), .0030, 'toolsteel', i * .3)
    # wood along the belly, held by two straps
    b.append(loft([(z, y - .004, w, h, q) for z, y, w, h, q in smooth([(.068, .026, .0325, .0330, 2.6), (.090, .022, .0345, .0370, 2.5), (.130, .020, .0350, .0390, 2.4), (.165, .022, .0340, .0360, 2.5), (.179, .025, .0325, .0330, 2.6)], 4)], W, 30))
    for z in (.082, .162): b.append(bevel(lathe([(.0372, z), (.0392, z + .001), (.0392, z + .009), (.0372, z + .010)], B, 36, (0, .0255, 0)).size(.985, 1.04, 1).move(0, -.0012, 0), .0006, 1)); b += screw((.0384, .030, z + .005), (1, 0, 0), .0030, 'toolsteel', z * 40)
    # the grip
    g = [(0, .010, -.050, .0165, .0215), (0, -.020, -.056, .0170, .0225), (0, -.055, -.064, .0165, .0215), (0, -.090, -.074, .0175, .0235), (0, -.112, -.080, .0170, .0225)]; g = smooth(g, 5); P, F = [], []; n = 22
    for x, y, z, w, d in g: P += [(math.copysign(abs(math.cos(i / n * TAU)) ** .8, math.cos(i / n * TAU)) * w, y, z + math.copysign(abs(math.sin(i / n * TAU)) ** .8, math.sin(i / n * TAU)) * d) for i in range(n)]
    for i in range(len(g) - 1): F += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    b.append(Part(P, F + [tuple(range(n)), tuple(range((len(g) - 1) * n, len(g) * n))], W)); b.append(bevel(slab([(-.062, .020), (-.004, .020), (.010, .004), (.004, -.008), (-.030, -.006), (-.076, .000)], .0190, B), .0016, 2)); b += screw((.0188, .008, -.030), (1, 0, 0), .0036)
    b.append(sweep(smooth([(0, -.006, .004), (0, -.030, .003), (0, -.046, -.010), (0, -.048, -.034)], 6), 1, B, shape=[(-.0055, -.0014), (.0055, -.0014), (.0055, .0014), (-.0055, .0014)], up=(1, 0, 0))); b.append(sweep(smooth([(0, -.006, -.020), (0, -.018, -.018), (0, -.030, -.013)], 4), [.0036, .0035, .0034, .0033, .0032, .003, .0028, .0025, .0022], 'toolred', 8))
    # the bottle on his left, its valve and its pipe
    bx, by = .047, .026; b.append(bevel(lathe([(0, -.124), (.010, -.1235), (.0185, -.119), (.0225, -.110), (.0225, .040), (.0185, .049), (.0100, .0535), (.0070, .054), (.0070, .062), (.0095, .062), (.0095, .070), (0, .070)], 'toolred', 26, (bx, by, 0)), .0008, 2, 40))
    for z in (-.084, .018): b.append(bevel(lathe([(.0224, z), (.0240, z + .0006), (.0240, z + .0074), (.0224, z + .008)], S_, 28, (bx, by, 0)), .0005, 1)); b.append(bevel(box((bx - .018, by + .006, z + .004), (.022, .010, .008), S_), .0010, 1))
    b.append(sweep(smooth([(bx, by, .068), (bx, by + .001, .084), (bx - .001, by + .010, .098), (bx - .006, by + .020, .112), (.0310, cy + .012, .126)], 7), .0036, C, 9)); b.append(bevel(lathe([(.0062, .068), (.0062, .077)], B, 6, (bx, by, 0)), .0008, 1)); b.append(face(bevel(lathe([(.0066, 0), (.0066, .008)], B, 6), .0008, 1), (.0335, cy + .014, .129), (-.75, -.15, .55)))
    b.append(ring(.0135, .0022, 'toolred', (bx + .0165, by + .004, .062), 'x', 26, 8)); b += [sweep([(bx + .0165, by + .004, .062), (bx + .0165, by + .004 + math.cos(a) * .0135, .062 + math.sin(a) * .0135)], .0015, 'toolred', 6) for a in np.arange(5) / 5 * TAU]; b.append(lathe([(.0030, bx + .004), (.0030, bx + .0185), (.0044, bx + .0190), (.0040, bx + .0215), (0, bx + .0222)], B, 12, (0, by + .004, .062), 'x'))
    lb = words('MESA OIL', .0150, 'toolclay', .0016).turn('Y', 90); r = .0231; ang = (lb.P[:, 1]) / r + .42; lb.P = np.stack([bx + np.cos(ang) * r, by + np.sin(ang) * r, lb.P[:, 2] - .030], 1); b.append(lb)
    # the coil: clay rings, copper, and a cage of rods
    b.append(lathe([(.0230, .206), (.0230, .378)], 'toolclay', 24, at)); [b.append(bevel(lathe([(.0230, z), (.0345, z + .001), (.0345, z + .006), (.0230, z + .007)], 'toolclay', 28, at), .0012, 2)) for z in (.210, .2905, .371)]
    for z0, z1 in ((.2190, .2885), (.2995, .3690)): t = np.linspace(0, 1, 9 * 20 + 1); coil.append(sweep([(math.cos(q * 9 * TAU) * .0292, cy + math.sin(q * 9 * TAU) * .0292, z0 + .0010 + (z1 - z0 - .002) * q) for q in t], .0036, 'coilglow', 7))
    b.append(bevel(lathe([(.0250, .377), (.0420, .378), (.0420, .390), (.0360, .394), (.0360, .402), (.0220, .404)], B, 36, at), .0012, 2))
    for i in range(6): a = (i + .5) / 6 * TAU; q = (math.cos(a) * .0385, cy + math.sin(a) * .0385); b.append(lathe([(.0026, .205), (.0026, .380)], 'toolsteel', 8, (q[0], q[1], 0))); b += hexbolt((q[0], q[1], .390), (0, 0, 1), .0036, 'toolsteel', i * .5)
    # three claws, and what they hold: nothing at all, very hard
    for i in range(3):
        a = i / 3 * TAU + math.pi / 2; c, s = math.cos(a), math.sin(a); pr = smooth([(.028, .392, .0085), (.040, .430, .0092), (.052, .485, .0084), (.052, .545, .0072), (.040, .600, .0056), (.020, .640, .0030)], 5); pa = np.array([(c * r_, cy + s * r_, z) for r_, z, _ in pr])
        b.append(bevel(sweep(pa, pr[:, 2], B if i == 9 else S_, shape=[(-.55, -.75), (.55, -.75), (.55, .75), (-.55, .75)], up=(c, s, 0)), .0014, 2, 40)); b.append(sweep([(p_[0] + c * .0068, p_[1] + s * .0068, p_[2]) for p_ in pa[3:19]], .0022, C, 7)); b += rivet((c * .0575, cy + s * .0575, .485), (c, s, 0), .0032, B); b += rivet((c * .0570, cy + s * .0570, .545), (c, s, 0), .0028, B)
    b.append(bevel(lathe([(.0490, .508), (.0555, .508), (.0555, .518), (.0490, .518)], B, 40, at, loop=True), .0010, 1)); b.append(lathe([(.0110, .402), (.0100, .430), (.0060, .444), (.0060, .470), (.0090, .476), (.0110, .486), (.0090, .496), (0, .500)], C, 18, at)); [b.append(lathe([(.0060, z), (.0150, z + .0015), (.0150, z + .0030), (.0060, z + .0045)], 'toolclay', 20, at)) for z in (.446, .456)]
    # leads from the box to the coil
    for k, (x0, col) in enumerate(((.018, 'toolrubber'), (.006, 'toolred'), (-.012, 'toolrubber'))): b.append(sweep(smooth([(x0, .098, -.004), (x0 * 1.1, .100 + .004 * k, .030), (x0 * 1.3, .088 + .005 * k, .090), (x0 * 1.5, .080 + .003 * k, .150), (x0 * 1.6, .070, .202)], 8), .0031, col, 8))
    # the box and its face
    b.append(bevel(slab([(-.036, .062), (.010, .062), (.020, .076), (.008, .118), (-.036, .124)], .0265, S_), .0022, 3)); dy = .092; b.append(bevel(lathe([(.0280, -.036), (.0325, -.0375), (.0335, -.0440), (.0325, -.0500), (.0300, -.0512), (.0278, -.0490), (.0274, -.0432), (0, -.0430)], B, 40, (0, dy, 0)), .0006, 1, 35))
    dial.append(lathe([(.0272, -.0434), (0, -.0434)], 'dialglow', 36, (0, dy, 0))); [b.extend(screw((math.cos(a) * .0300, dy + math.sin(a) * .0300, -.0508), (0, 0, -1), .0021, 'toolsteel', a * 2)) for a in np.arange(6) / 6 * TAU + .3]
    b.append(ring(.0125, .0020, 'toolsteel', (-.0300, .108, -.010), 'x', 18, 7)); b.append(bevel(box((.0275, .098, -.012), (.0040, .014, .020), B), .0008, 1)); b += rivet((.0296, .098, -.018), (1, 0, 0), .0016, 'toolsteel') + rivet((.0296, .098, -.006), (1, 0, 0), .0016, 'toolsteel')
    sky = tree(b + coil); return {'hook_body': ((0, 0, 0), finish(b, sky)), 'hook_coil': ((0, 0, 0), finish(coil, sky, 16)), 'hook_dial': ((0, 0, 0), finish(dial, sky, 8))}

def stick():
    """one stick: waxed paper, folded shut at the ends, a turn of twine, a label, a braided fuse out of the top"""
    b, f = [], []; rr = .0205; n = 40; prof = smooth([(-.0990, .0060), (-.0985, .0150), (-.0950, .0196), (-.0900, .0205), (-.030, .0203), (.030, .0205), (.0900, .0205), (.0950, .0196), (.0985, .0150), (.0990, .0060)], 5); P, F = [], []
    for z, r in prof:
        e = max(0, (abs(z) - .088) / .011)
        for i in range(n): a = i / n * TAU; k = 1 + .10 * e * math.sin(a * 8) - .010 * math.exp(-((a - 1.2) / .05) ** 2); P.append((math.cos(a) * r * k, math.sin(a) * r * k, z + .0012 * e * math.sin(a * 8 + 1)))
    for i in range(len(prof) - 1): F += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    b.append(Part(P, F + [tuple(range(n))[::-1], tuple(range((len(prof) - 1) * n, len(prof) * n))], 'toolpaper'))
    for z0 in (-.062, .058): t = np.linspace(0, 1, 3 * 24 + 1); b.append(sweep([(math.cos(q * 3 * TAU) * (rr + .0009), math.sin(q * 3 * TAU) * (rr + .0009), z0 + q * .0066) for q in t], .0012, 'toolhide', 6))
    P, F = [], []; m = 22
    for j, z in enumerate(np.linspace(-.040, .040, 9)): P += [(math.cos(a) * (rr + .00055 + .0004 * abs(math.sin(z * 90 + a * 3))), math.sin(a) * (rr + .00055 + .0004 * abs(math.sin(z * 90 + a * 3))), z + .0008 * math.sin(a * 7)) for a in np.linspace(-1.25, 1.65, m)]
    F = [(j * m + i, j * m + i + 1, (j + 1) * m + i + 1, (j + 1) * m + i) for j in range(8) for i in range(m - 1)]; b.append(Part(P, F, 'toollabel'))
    for s, h, a0 in (('KELSO', .0135, .62), ('BLASTING Co', .0070, .12), ('DO NOT', .0070, -.42)): w = words(s, h, fine=.0014).turn('Y', 90); g = w.P[:, 1] / rr + a0; w.P = np.stack([np.cos(g) * (rr + .0015), np.sin(g) * (rr + .0015), w.P[:, 2]], 1); b.append(w)
    c = smooth([(0, 0, .094), (.001, .002, .118), (.006, .010, .142), (.004, .022, .162), (-.004, .030, .180)], 12); f.append(sweep(c, [.0030 + .00022 * (i % 2) for i in range(len(c))], 'toolfuse', 9)); f[-1].smooth = True
    b.append(lathe([(.0060, .0975), (.0052, .1010), (.0030, .1025), (.0020, .1030)], 'toolwax', 14)); sky = tree(b + f); return {'tnt_stick': ((0, 0, 0), finish(b, sky, 24)), 'tnt_fuse': ((0, 0, 0), finish(f, sky, 16))}

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); want = sys.argv[1:] or ['rifle', 'hook', 'stick']; N = {}
    for w in want: N.update(globals()[w]())
    write(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools.glb'), N, COL)
