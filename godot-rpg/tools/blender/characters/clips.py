"""Animation clips. Each entry: name -> (length seconds, pose function, loop).
Coordinates are character space: -Y forward, +X the character's left, +Z up; hand/hammer values are relative to the upper chest."""
import math
import numpy as np
from lib.rig import keyed, add_pose, DEFAULT

TAU = 2 * math.pi


def sm(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def foot_cycle(ph, st, front, back, lift, toe_off=48, heel=-16):
    """Planted-then-swung foot. Returns (y, z, pitch)."""
    ph %= 1.0
    if ph < st:
        s = ph / st
        y = -front + (front + back) * s
        pitch = heel * (1 - sm(s / .16)) + toe_off * sm((s - .55) / .45)
        return y, 0.0, pitch
    u = (ph - st) / (1 - st)
    y = back - (front + back) * (u * u * (3 - 2 * u) * .75 + .25 * u)
    return y, lift * math.sin(math.pi * u ** .8), toe_off * (1 - sm(u / .55)) * 1.15 + heel * sm((u - .6) / .4)


def gait(base, T, st, front, back, lift, bob, sway, twist, lean, arm, armz, width=0.0, right_arm=False, head=0.6, toe=48, crouch=0.0):
    def fn(t):
        ph = (t / T) % 1.0
        l, r = foot_cycle(ph, st, front, back, lift, toe), foot_cycle(ph + .5, st, front, back, lift, toe)
        s = math.sin(TAU * (ph + .02))
        c = math.cos(TAU * ph)
        dbl = math.cos(2 * TAU * (ph - .5 * st))
        p = add_pose(base,
                     hips=(sway * -s * -1, 0, -crouch - bob * dbl), hips_r=(lean * .35, -twist * .6 * c, 2.0 * s),
                     spine_r=(lean * .35, twist * .5 * c, -1.5 * s), chest_r=(lean * .3, twist * 1.1 * c, -1 * s), head_r=(-lean * head, -twist * .9 * c, 0),
                     lh=(0, arm * c, armz * abs(c)))
        if right_arm:
            p = add_pose(p, rh=(0, -arm * c, armz * abs(c)))
        p["lf"], p["rf"] = (width, l[0], l[1]), (-width, r[0], r[1])
        p["lf_r"], p["rf_r"] = (l[2], 0), (r[2], 0)
        return p
    return fn


# ---------------------------------------------------------------- Maren
CARRY = dict(grip=(-.175, -.215, -.050), haft=(.03, .74, .67), spin=180, lh=(.235, -.02, -.300), re=(-.7, .25, -.7), le=(.3, .9, -.2), sh_r=3, armed=1.0)
GUARD = dict(grip=(-.13, -.30, -.12), haft=(-.35, .10, .93), lh_on=1.0, lh_off=-.30, re=(-.8, .3, -.5), le=(.8, .4, -.5), spin=0,
             hips=(0, .01, -.055), hips_r=(6, -14, 0), chest_r=(4, -10, 0), head_r=(-6, 22, 0),
             lf=(.03, -.16, 0), rf=(-.05, .16, 0), lf_r=(0, 5), rf_r=(0, -32))


def maren():
    C = {}

    def idle(t):
        b = math.sin(TAU * t / 3.2)
        return add_pose(CARRY, hips=(.016, .0, -.012 - .004 * b), hips_r=(0, 4, -2.2), spine_r=(0, -2, 1.5), chest_r=(-1.2 * b, -3, 1.6), head_r=(1.0 * b, 2, -1.2),
                        lf=(.012, -.02, 0), rf=(-.028, .035, 0), lf_r=(0, 8), rf_r=(0, -20), lh=(.0, -.01, .006 * b), grip=(0, 0, .004 * b), sh_l=1.2 * b)
    C["idle"] = (3.2, idle, True)
    C["walk"] = (1.0, gait(CARRY, 1.0, .60, .30, .34, .075, .016, .016, 9, 4, .155, .035), True)
    RUN = add_pose(CARRY, lh=(-.02, -.10, .115), grip=(.01, -.01, .01))
    RUN["le"] = (.35, 1.0, -.1)
    C["run"] = (.60, gait(RUN, .60, .32, .36, .50, .23, .034, .010, 15, 15, .235, -.02, crouch=.045, toe=62), True)

    air = dict(CARRY, hips_r=(4, 0, 0), chest_r=(4, 0, 0), lh=(.40, -.04, -.06), le=(.4, .9, -.3))
    C["jump"] = (.34, keyed([(0, dict(CARRY, hips=(0, .02, -.17), hips_r=(16, 0, 0), chest_r=(10, 0, 0), head_r=(-16, 0, 0), lh=(.27, .16, -.24))),
                             (.10, dict(hips=(0, 0, .02), hips_r=(-2, 0, 0), chest_r=(-4, 0, 0), head_r=(-4, 0, 0), lf_r=(45, 0), rf_r=(40, 0), lh=(.27, -.14, -.10)), "out"),
                             (.34, dict(air, hips=(0, 0, .04), lf=(.0, -.16, .24), rf=(0, .16, .10), lf_r=(20, 0), rf_r=(48, 0)))]), False)

    def fall(t):
        b = math.sin(TAU * t / .8)
        return add_pose(air, hips=(0, 0, .02), lf=(.02, -.10, .15 + .02 * b), rf=(-.02, .15, .10 - .02 * b), lf_r=(28, 0), rf_r=(42, 0), lh=(.03, .02, .06 + .02 * b), head_r=(8, 0, 0), extra=0)
    C["fall"] = (.8, fall, True)
    C["land"] = (.30, keyed([(0, dict(CARRY, hips=(0, 0, -.05), lh=(.36, -.02, -.12))), (.08, dict(hips=(0, .02, -.21), hips_r=(20, 0, 0), chest_r=(12, 0, 0), head_r=(-18, 0, 0), lh=(.30, -.05, -.26), lf=(.03, -.05, 0), rf=(-.03, .06, 0)), "out"),
                             (.30, dict(CARRY, hips=(.012, 0, -.012), hips_r=(0, 0, 0), chest_r=(0, 0, 0), head_r=(0, 0, 0), lf=(.012, -.02, 0), rf=(-.028, .035, 0)))]), False)
    # low skating dash, hammer trailing
    dash = dict(CARRY, hips=(0, -.03, -.27), hips_r=(30, 10, 0), spine_r=(8, 0, 0), chest_r=(12, -14, 0), head_r=(-42, 4, 0), lf=(.05, -.38, 0), rf=(-.05, .50, .0), lf_r=(0, 0), rf_r=(66, -10),
                lh=(.30, -.20, -.14), le=(.7, .5, -.3), grip=(-.29, -.02, -.26), haft=(-.30, .82, -.48))
    C["dodge"] = (.50, keyed([(0, dict(CARRY, hips=(0, 0, -.06))), (.07, dash, "out"), (.27, dict(hips=(0, -.03, -.25), lf=(.05, -.34, 0))), (.38, dict(hips=(0, 0, -.13), hips_r=(12, 4, 0), chest_r=(6, -4, 0), head_r=(-14, 0, 0), rf=(-.04, .18, .07), rf_r=(30, 0), lf=(.03, -.10, 0))),
                              (.50, dict(CARRY, hips=(0, 0, -.03), hips_r=(3, 0, 0), spine_r=(0, 0, 0), chest_r=(2, 0, 0), head_r=(-3, 0, 0), lf=(.01, -.04, 0), rf=(-.02, .04, 0), rf_r=(0, 0)))]), False)
    # 1: flat sweep, her right to her left
    C["attack1"] = (.62, keyed([
        (0, dict(GUARD)),
        (.15, dict(hips=(-.03, .05, -.09), hips_r=(4, -34, 0), spine_r=(0, -10, 0), chest_r=(2, -38, 0), head_r=(-2, 62, 0), grip=(-.235, -.20, .02), haft=(-.42, .88, .25), spin=88, lf=(.03, -.10, .05), rf=(-.06, .20, 0)), "out"),
        (.20, dict(hips_r=(6, -26, 0))),
        (.265, dict(hips=(.01, -.07, -.10), hips_r=(8, 8, 0), spine_r=(2, 6, 0), chest_r=(6, 4, 0), head_r=(-8, 4, 0), grip=(-.07, -.42, -.13), haft=(-.10, -.98, .14), lf=(.04, -.30, 0), rf_r=(16, -30)), "in"),
        (.33, dict(hips=(.03, -.08, -.10), hips_r=(8, 30, 0), spine_r=(2, 14, 0), chest_r=(4, 34, 0), head_r=(-6, -40, 0), grip=(.05, -.40, -.12), haft=(.80, -.56, .12), rf_r=(26, -30)), "lin"),
        (.42, dict(chest_r=(2, 40, 0), haft=(.95, -.20, .02), grip=(.09, -.36, -.10)), "out"),
        (.62, dict(GUARD, spine_r=(0, 0, 0)))]), False)
    # 2: rising backhand, left to right
    C["attack2"] = (.60, keyed([
        (0, dict(GUARD, hips_r=(6, 14, 0), chest_r=(4, 20, 0), head_r=(-6, -24, 0), haft=(.75, -.30, .10), grip=(.06, -.36, -.12), spin=-90)),
        (.13, dict(hips=(.03, .02, -.14), hips_r=(12, 34, 0), spine_r=(6, 12, 0), chest_r=(10, 34, 0), head_r=(-14, -62, 0), grip=(.08, -.33, -.23), haft=(.86, .10, -.40), lf=(.05, -.24, 0), rf=(-.05, .16, 0)), "out"),
        (.18, dict(hips_r=(12, 28, 0))),
        (.245, dict(hips=(.0, -.05, -.06), hips_r=(4, -2, 0), spine_r=(0, 0, 0), chest_r=(0, -4, 0), head_r=(-2, 4, 0), grip=(-.04, -.43, -.04), haft=(.16, -.98, .12), rf=(-.05, .04, .04)), "in"),
        (.31, dict(hips=(-.02, -.07, -.04), hips_r=(-2, -30, 0), spine_r=(-4, -10, 0), chest_r=(-6, -32, 0), head_r=(4, 58, 0), grip=(-.19, -.34, .10), haft=(-.72, -.46, .50), rf=(-.07, -.10, 0), rf_r=(0, -34)), "lin"),
        (.40, dict(haft=(-.82, -.02, .56), chest_r=(-6, -38, 0)), "out"),
        (.60, dict(GUARD, spine_r=(0, 0, 0), lf=(.03, -.02, 0), rf=(-.05, .20, 0)))]), False)
    # 3: overhead hop and slam
    C["attack3"] = (.98, keyed([
        (0, dict(GUARD)),
        (.18, dict(hips=(0, .05, -.17), hips_r=(8, -10, 0), spine_r=(-2, 0, 0), chest_r=(-4, -14, 0), head_r=(-4, 20, 0), grip=(-.15, -.20, .20), haft=(-.10, .55, .83), spin=0), "out"),
        (.36, dict(hips=(0, -.02, .22), hips_r=(-14, 0, 0), spine_r=(-10, 0, 0), chest_r=(-16, 0, 0), head_r=(16, 0, 0), grip=(-.05, -.14, .42), haft=(0, .80, .55), lh_off=-.24, lf=(.02, -.10, .34), rf=(-.02, .24, .26), lf_r=(30, 0), rf_r=(58, 0)), "out"),
        (.41, dict(hips=(0, -.05, .20))),
        (.50, dict(hips=(0, -.12, -.24), hips_r=(34, 0, 0), spine_r=(16, 0, 0), chest_r=(20, 0, 0), head_r=(-46, 0, 0), grip=(-.04, -.46, -.04), haft=(0, -.66, .75), lh_off=-.30, lf=(.05, -.34, 0), rf=(-.05, .26, 0), lf_r=(0, 0), rf_r=(48, -8)), "in"),
        (.56, dict(hips=(0, -.12, -.27), haft=(0, -.70, .71)), "out"),
        (.70, dict(hips=(0, -.11, -.25))),
        (.98, dict(GUARD, spine_r=(0, 0, 0)))]), False)
    # Toll: raise the hammer upright, knock the bell with the founder's gauntlet
    up = dict(grip=(-.12, -.36, .02), haft=(.05, -.04, 1.0), spin=-90, lh_on=0.0, re=(-.7, .2, -.7), le=(.9, .5, -.1), l_open=0.0)
    C["skill"] = (1.10, keyed([
        (0, dict(GUARD)),
        (.24, dict(up, hips=(0, .02, -.04), hips_r=(-2, 12, 0), chest_r=(-4, 26, 0), head_r=(-8, -34, 0), grip=(-.10, -.34, .06), lh=(.42, .10, .28), lf=(.05, -.14, 0), rf=(-.06, .16, 0)), "out"),
        (.36, dict(lh=(.44, .14, .34), chest_r=(-6, 32, 0))),
        (.44, dict(hips=(-.01, -.04, -.10), hips_r=(6, -8, 0), chest_r=(4, -16, 0), head_r=(-10, 18, 0), lh=(.10, -.34, .40), grip=(-.13, -.38, -.04)), "in"),
        (.52, dict(lh=(.26, -.26, .40), haft=(-.10, -.03, 1.0)), "out"),
        (.80, dict(hips=(0, -.02, -.08), lh=(.34, -.10, .10), haft=(.02, -.04, 1.0))),
        (1.10, dict(GUARD))]), False)
    C["hit"] = (.42, keyed([(0, dict(CARRY)), (.07, dict(hips=(.0, .09, -.08), hips_r=(-12, -14, 0), spine_r=(-8, 0, 0), chest_r=(-14, -18, 0), head_r=(-18, 14, 0), lh=(.42, -.18, -.04), rf=(-.05, .18, 0), lf=(.03, -.02, 0), lf_r=(-14, 0)), "snap"),
                            (.18, dict(hips=(0, .10, -.10), hips_r=(2, -10, 0), chest_r=(6, -8, 0), head_r=(10, 6, 0)), "out"), (.42, dict(CARRY, hips=(0, 0, -.02), hips_r=(0, 0, 0), spine_r=(0, 0, 0), chest_r=(0, 0, 0), head_r=(0, 0, 0), lf=(.012, -.02, 0), rf=(-.028, .035, 0), lf_r=(0, 0)))]), False)
    # sinks to her knees over the planted hammer
    C["death"] = (1.7, keyed([(0, dict(CARRY)), (.16, dict(hips=(0, .10, -.10), hips_r=(-12, -8, 0), chest_r=(-14, 0, 0), head_r=(-20, 0, 0), lh=(.40, -.10, -.04), rf=(-.04, .16, 0)), "snap"),
                              (.60, dict(hips=(0, .06, -.36), hips_r=(16, 0, 0), spine_r=(10, 0, 0), chest_r=(12, 0, 0), head_r=(16, 0, 0), lh=(.26, -.30, -.30), grip=(-.13, -.36, .02), haft=(.05, .06, -1.0), spin=0, lf=(.02, .02, 0), rf=(-.05, .20, 0), rf_r=(40, 0)), "in"),
                              (.95, dict(hips=(0, .02, -.46), hips_r=(10, 0, 0), lf=(.03, .28, .06), rf=(-.03, .30, .06), lf_r=(74, 0), rf_r=(74, 0), knee_l=16, knee_r=16, grip=(-.10, -.36, .10), lh_on=1.0, lh_off=-.12), "in"),
                              (1.45, dict(hips=(0, .05, -.50), hips_r=(24, 0, 0), spine_r=(16, 0, 0), chest_r=(18, 0, 0), neck_r=(12, 0, 0), head_r=(22, 0, 6), grip=(-.08, -.34, .16), haft=(.03, .40, -.92))), (1.7, dict(head_r=(25, 0, 6)))]), False)
    C["pickup"] = (.80, keyed([(0, dict(CARRY)), (.30, dict(hips=(0, .02, -.30), hips_r=(24, 0, 0), spine_r=(12, 0, 0), chest_r=(10, -18, 0), head_r=(-4, 0, 0), lh=(.10, -.42, -.22), le=(.8, .4, -.2), lf=(.03, -.20, 0), rf=(-.04, .22, 0), rf_r=(44, 0), l_open=.8)),
                               (.42, dict(l_open=0.0, lh=(.10, -.40, -.18))), (.80, dict(CARRY, hips=(0, 0, -.012), hips_r=(0, 0, 0), spine_r=(0, 0, 0), chest_r=(0, 0, 0), head_r=(0, 0, 0), lf=(.012, -.02, 0), rf=(-.028, .035, 0), rf_r=(0, 0), l_open=.35))]), False)
    return C


# ---------------------------------------------------------------- Bram
B0 = dict(armed=0.0, lh=(.235, -.165, -.300), rh=(-.235, -.165, -.300), le=(1, .35, 0), re=(-1, .35, 0), l_open=.1, r_open=.1, l_twist=-70, r_twist=70,
          lf=(.03, -.02, 0), rf=(-.03, .02, 0), lf_r=(0, 12), rf_r=(0, -14), hips=(0, 0, -.012))


def bram():
    C = {}

    def idle(t):
        b = math.sin(TAU * t / 4.0)
        s = math.sin(TAU * t / 4.0 + 1.1)
        return add_pose(B0, hips=(.008 * s, 0, -.003 * b), chest_r=(-1.4 * b - 2, 0, 0), head_r=(2 + 1.0 * b, 3 * s, 0), sh_l=1.5 * b, sh_r=1.5 * b, extra=1.2 * b)
    C["idle"] = (4.0, idle, True)
    talk = [(0, dict(B0, chest_r=(-2, 0, 0))), (.5, dict(rh=(-.30, -.36, -.04), re=(-.9, .3, -.5), r_twist=-30, r_open=.9, chest_r=(1, 6, 0), head_r=(-3, -4, 3), extra=-2)),
            (.9, dict(rh=(-.27, -.40, -.10), head_r=(5, -2, 0), extra=3)), (1.4, dict(rh=(-.34, -.36, .0), chest_r=(-1, 2, 0), head_r=(-2, 5, -3), extra=-2)), (1.9, dict(rh=(-.28, -.39, -.10), head_r=(6, 2, 0), extra=3)),
            (2.6, dict(B0, chest_r=(-2, 0, 0), head_r=(0, 0, 0), extra=0)), (3.0, dict(head_r=(3, 0, 0)))]
    C["talk"] = (3.2, keyed(talk + [(3.2, dict(head_r=(0, 0, 0)))]), True)
    W = dict(B0, lh=(.29, -.02, -.38), rh=(-.29, -.02, -.38), le=(.3, .9, -.2), re=(-.3, .9, -.2), l_twist=0, r_twist=0)
    C["walk"] = (1.15, gait(W, 1.15, .62, .28, .32, .07, .018, .03, 7, 3, .15, .03, right_arm=True, width=.02), True)
    return C


# ---------------------------------------------------------------- Hushling
H0 = dict(armed=0.0, lh=(.27, -.10, -.56), rh=(-.27, -.10, -.56), le=(.5, .8, -.1), re=(-.5, .8, -.1), l_open=.15, r_open=.15, hips=(0, .03, -.07), hips_r=(10, 0, 0), spine_r=(10, 0, 0), chest_r=(12, 0, 0),
          neck_r=(4, 0, 0), head_r=(-24, 0, 0), lf=(.03, -.05, 0), rf=(-.03, .09, 0), lf_r=(0, 10), rf_r=(0, -14))


def hushling():
    C = {}

    def idle(t):
        a, b = math.sin(TAU * t / 3.6), math.sin(TAU * t / 3.6 + 1.3)
        return add_pose(H0, hips=(.022 * a, 0, -.012 * b), spine_r=(0, 2 * a, 2.5 * a), chest_r=(1.5 * b, 2 * b, 0), head_r=(0, -4 * a, 9 * a), lh=(.0, .02 * b, .01 * a), rh=(0, -.02 * b, -.01 * a), extra=3 * b)
    C["idle"] = (3.6, idle, True)
    C["walk"] = (1.3, gait(H0, 1.3, .62, .24, .28, .06, .022, .03, 8, 3, .10, .02, right_arm=True, width=.02, crouch=.02), True)
    R = dict(H0, lh=(.34, .22, -.42), rh=(-.34, .22, -.42), le=(.6, .3, .6), re=(-.6, .3, .6))
    C["run"] = (.66, gait(R, .66, .36, .36, .46, .18, .03, .012, 8, 22, .05, .01, right_arm=True, crouch=.07, head=.9, toe=58), True)
    # tell 1: coils far to its right with one arm drawn right back, holds, then rakes across
    C["attack_rake"] = (1.55, keyed([(0, dict(H0)),
        (.42, dict(hips=(-.03, .08, -.13), hips_r=(6, -30, 0), spine_r=(4, -16, 0), chest_r=(2, -40, 0), head_r=(-14, 78, 0), rh=(-.52, .30, .22), re=(-.4, .8, .4), r_open=.8, lh=(.22, -.44, -.16), rf=(-.05, .20, 0), extra=-10), "out"),
        (.70, dict(chest_r=(0, -46, 0), rh=(-.52, .34, .30), hips=(-.04, .10, -.15))),
        (.82, dict(hips=(.03, -.12, -.17), hips_r=(18, 24, 0), spine_r=(10, 14, 0), chest_r=(12, 34, 0), head_r=(-30, -56, 0), rh=(.02, -.60, -.26), re=(-1, .2, -.1), lh=(.40, .10, -.42), lf=(.05, -.36, 0), rf_r=(34, -14), extra=14), "in"),
        (.94, dict(chest_r=(12, 48, 0), rh=(.16, -.50, -.34)), "out"), (1.15, dict(hips=(.02, -.09, -.17))), (1.55, dict(H0, extra=0))]), False)
    # tell 2: rears to full height, both arms overhead, then drives them down
    C["attack_slam"] = (2.0, keyed([(0, dict(H0)),
        (.55, dict(hips=(0, .06, .02), hips_r=(-8, 0, 0), spine_r=(-8, 0, 0), chest_r=(-14, 0, 0), head_r=(6, 0, 0), lh=(.22, -.06, .73), rh=(-.22, -.06, .73), le=(1, .2, .2), re=(-1, .2, .2), l_open=.9, r_open=.9, extra=-14), "out"),
        (.95, dict(hips=(0, .08, .03), chest_r=(-18, 0, 0), lh=(.18, .02, .74), rh=(-.18, .02, .74))),
        (1.08, dict(hips=(0, -.12, -.36), hips_r=(40, 0, 0), spine_r=(18, 0, 0), chest_r=(20, 0, 0), head_r=(-52, 0, 0), lh=(.15, -.56, -.28), rh=(-.15, -.56, -.28), lf=(.06, -.34, 0), rf=(-.05, .22, 0), rf_r=(44, 0), extra=22), "in"),
        (1.45, dict(hips=(0, -.12, -.34), extra=4)), (2.0, dict(H0, extra=0))]), False)
    C["hit"] = (.45, keyed([(0, dict(H0)), (.07, dict(hips=(0, .12, -.10), hips_r=(-14, 14, 0), spine_r=(-10, 0, 0), chest_r=(-16, 20, 0), head_r=(-20, -10, 12), lh=(.46, -.20, -.10), rh=(-.42, -.30, -.12), rf=(-.04, .20, 0), extra=20), "snap"), (.22, dict(hips_r=(2, 8, 0), chest_r=(4, 8, 0), extra=-6)), (.45, dict(H0, extra=0))]), False)
    # folds in on itself: a sheaf with nothing inside
    C["death"] = (1.5, keyed([(0, dict(H0)), (.12, dict(hips=(0, .12, -.05), hips_r=(-18, 0, 0), chest_r=(-24, 0, 0), head_r=(-24, 0, 0), lh=(.50, -.10, .10), rh=(-.50, -.10, .10), extra=18), "snap"),
        (.65, dict(hips=(0, .06, -.46), hips_r=(20, 10, 0), spine_r=(20, 0, 0), chest_r=(26, 0, 0), head_r=(20, 0, 10), lh=(.24, -.24, -.52), rh=(-.24, -.24, -.52), lf=(.05, .10, 0), rf=(-.05, .24, 0), lf_r=(50, 0), rf_r=(60, 0)), "in"),
        (1.05, dict(hips=(.0, .04, -.76), hips_r=(30, 14, 0), spine_r=(20, 0, 0), chest_r=(18, 0, 0), neck_r=(4, 0, 0), head_r=(-6, 0, 16), lf=(.16, -.20, .02), rf=(-.16, -.10, .02), lf_r=(0, 30), rf_r=(0, -40), knee_l=60, knee_r=60, extra=30), "in"), (1.5, dict(hips=(0, .04, -.80), extra=36))]), False)
    return C


CLIPS = dict(maren=maren, bram=bram, hushling=hushling)
