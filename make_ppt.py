# -*- coding: utf-8 -*-
"""
Builds CresIgnite-DOS-Animated.pptx — an animated deck following the
CresIgnite CSE Project Expo template flow (Title / Abstract / Tech /
Expected Outcome / Methodology / Status / Roadmap / Thank-you), with
real PowerPoint motion: auto-playing entrance choreography, emphasis
pulses and slide transitions — written as canonical DrawingML timing
XML that PowerPoint accepts without repairs.
"""
from lxml import etree

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn

# ---------------------------------------------------------------- theme
BG      = "0B1220"
PANEL   = "111C2E"
ACCENT  = "22D3EE"
ACCENT2 = "A78BFA"
ACCENT3 = "34D399"
WARM    = "F59E0B"
TXT     = "E8EEF9"
MUT     = "8CA3C7"
GOOD    = "34D399"

FONT = "Segoe UI"

P_NS = "http://schemas.openxmlformats.org/presentationml/2006/main"

prs = Presentation()
prs.slide_width  = Inches(13.333)
prs.slide_height = Inches(7.5)
SW, SH = prs.slide_width, prs.slide_height
blank = prs.slide_layouts[6]

# ------------------------------------------------- low-level XML helpers
def _mk(tag):
    return etree.Element(qn(tag), nsmap={"p": P_NS})

def _sub(parent, tag, **attrs):
    e = _mk(tag)
    for k, v in attrs.items():
        e.set(k, str(v))
    parent.append(e)
    return e

def set_solid(shape, hex6):
    shape.fill.solid()
    shape.fill.fore_color.rgb = RGBColor.from_string(hex6)

def no_line(shape):
    shape.line.fill.background()

def no_shadow(shape):
    el = shape._element.spPr
    el.append(el.makeelement(qn("a:effectLst"), {}))

def bg_fill(slide, hex6):
    slide.background.fill.solid()
    slide.background.fill.fore_color.rgb = RGBColor.from_string(hex6)

def box(slide, x, y, w, h, fill=None, line=None, line_w=None, radius=None):
    if radius is not None:
        shp = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, w, h)
        try:
            shp.adjustments[0] = radius
        except Exception:
            pass
    else:
        shp = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, x, y, w, h)
    if fill:
        set_solid(shp, fill)
    else:
        shp.fill.background()
    if line:
        shp.line.color.rgb = RGBColor.from_string(line)
        shp.line.width = line_w or Pt(1.25)
    else:
        no_line(shp)
    no_shadow(shp)
    return shp

def text(slide, x, y, w, h, runs, size=16, color=TXT, bold=False,
         align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, font=FONT,
         line_spacing=1.0, space_after=4, wrap=True):
    tb = slide.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = wrap
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    if isinstance(runs, str):
        runs = [[(runs, {})]]
    elif runs and isinstance(runs[0], tuple):
        runs = [runs]
    first = True
    for para in runs:
        p = tf.paragraphs[0] if first else tf.add_paragraph()
        first = False
        p.alignment = align
        if line_spacing:
            p.line_spacing = line_spacing
        p.space_after = Pt(space_after)
        for t, ov in para:
            r = p.add_run()
            r.text = t
            f = r.font
            f.size = Pt(ov.get("size", size))
            f.bold = ov.get("bold", bold)
            f.name = ov.get("font", font)
            f.color.rgb = RGBColor.from_string(ov.get("color", color))
            if ov.get("italic"):
                f.italic = True
    return tb

def slide_num_tag(slide, n, total, label):
    text(slide, SW - Inches(2.6), SH - Inches(0.52), Inches(2.3), Inches(0.35),
         f"{label}   ·   {n:02d} / {total:02d}", size=10, color=MUT,
         align=PP_ALIGN.RIGHT)

def dots(slide, n_active, total, x, y):
    r = Inches(0.09)
    gap = Inches(0.22)
    for i in range(total):
        d = slide.shapes.add_shape(MSO_SHAPE.OVAL, x + i * gap, y, r, r)
        set_solid(d, ACCENT if i < n_active else "24344F")
        no_line(d)
        no_shadow(d)

# ------------------------------------------- canonical animation engine
# Effect presets -> (presetID, presetClass)
PRESETS = {
    "fade":  (10, "entr"),
    "fly":   (2,  "entr"),
    "wipe":  (22, "entr"),
    "zoom":  (23, "entr"),
    "grow":  (23, "entr"),
    "pulse": (6,  "emph"),
}
# direction subtype map (PowerPoint convention)
SUBTYPE = {"l": 8, "r": 2, "t": 1, "b": 4, "": 0}

_id = [1]
def next_id():
    _id[0] += 1
    return _id[0]

def _ctn(parent, dur=None, fill="hold", **attrs):
    e = _sub(parent, "p:cTn", id=next_id())
    if dur is not None:
        e.set("dur", str(dur))
    if fill:
        e.set("fill", fill)
    for k, v in attrs.items():
        e.set(k, str(v))
    return e

def _cond(parent, delay, evt=None, tn_val=None):
    st = _sub(parent, "p:stCondLst")
    c = _sub(st, "p:cond", delay=str(delay))
    if evt:
        c.set("evt", evt)
        if tn_val is not None:
            _sub(c, "p:tn", val=str(tn_val))
    return st

def _tgt(parent, spid):
    t = _sub(parent, "p:tgtEl")
    _sub(t, "p:spTgt", spid=str(spid))
    return t

def _set_visible(parent, spid):
    """style.visibility -> visible set-behavior (required by entrances)."""
    s = _sub(parent, "p:set")
    c = _ctn(s, dur=1)
    _cond(c, 0)
    _tgt(s, spid)
    al = _sub(s, "p:attrNameLst")
    an = _mk("p:attrName"); an.text = "style.visibility"; al.append(an)
    to = _sub(s, "p:to")
    _sub(to, "p:strVal", val="visible")

def _anim_effect(parent, spid, dur, filt):
    ae = _sub(parent, "p:animEffect", transition="in", filter=filt)
    c = _ctn(ae, dur=dur)
    _cond(c, 0)
    _tgt(ae, spid)

def _anim_pos(parent, spid, dur, attr, frm, to):
    a = _sub(parent, "p:anim", calcmode="lin", valueType="num")
    c = _ctn(a, dur=dur)
    _cond(c, 0)
    _tgt(a, spid)
    al = _sub(a, "p:attrNameLst")
    an = _mk("p:attrName"); an.text = attr; al.append(an)
    tav = _sub(a, "p:tavLst")
    t0 = _sub(tav, "p:tav", tm="0")
    v0 = _sub(t0, "p:val"); _sub(v0, "p:strVal", val=frm)
    t1 = _sub(tav, "p:tav", tm="100000")
    v1 = _sub(t1, "p:val"); _sub(v1, "p:strVal", val=to)

def _anim_scale(parent, spid, dur, frm_pct, to_pct=None, autorev=False):
    a = _sub(parent, "p:animScale")
    kw = {}
    if autorev:
        kw["autoRev"] = "1"
    c = _ctn(a, dur=dur, **kw)
    _cond(c, 0)
    _tgt(a, spid)
    if to_pct is None:
        by = _sub(a, "p:by", x=int(frm_pct * 1000), y=int(frm_pct * 1000))
    else:
        _sub(a, "p:from", x=int(frm_pct * 1000), y=int(frm_pct * 1000))
        _sub(a, "p:to", x=int(to_pct * 1000), y=int(to_pct * 1000))

def build_effect_par(parent, spid, fx, node_type, root_id):
    """Builds one <p:par> (group) + inner effect par for one effect."""
    typ = fx.get("type", "in")
    preset = fx.get("preset", "fade")
    dur = int(fx.get("dur", 500))
    delay = int(fx.get("delay", 0))
    d = fx.get("from_dir", "l")

    group_par = _sub(parent, "p:par")
    g = _ctn(group_par)
    _cond(g, delay)
    g_lst = _sub(g, "p:childTnLst")

    eff_par = _sub(g_lst, "p:par")
    pid, pclass = PRESETS.get(preset, (10, "entr"))
    sub = SUBTYPE.get(d, 0) if typ == "in" and preset in ("fly", "wipe") else 0
    e = _ctn(eff_par, presetID=pid, presetClass=pclass, presetSubtype=sub,
             grpId="0", nodeType=node_type)
    _cond(e, 0)
    e_lst = _sub(e, "p:childTnLst")

    spid = str(spid)
    if typ == "in":
        _set_visible(e_lst, spid)
        if preset == "fade":
            _anim_effect(e_lst, spid, dur, "fade")
        elif preset == "wipe":
            filt = {"l": "wipe(right)", "r": "wipe(left)",
                    "t": "wipe(down)", "b": "wipe(up)"}[d]
            _anim_effect(e_lst, spid, dur, filt)
        elif preset == "fly":
            _anim_effect(e_lst, spid, dur, "fade")
            if d == "l":
                _anim_pos(e_lst, spid, dur, "ppt_x", "0-#ppt_w/2", "#ppt_x")
            elif d == "r":
                _anim_pos(e_lst, spid, dur, "ppt_x", "1+#ppt_w/2", "#ppt_x")
            elif d == "t":
                _anim_pos(e_lst, spid, dur, "ppt_y", "0-#ppt_h/2", "#ppt_y")
            else:
                _anim_pos(e_lst, spid, dur, "ppt_y", "1+#ppt_h/2", "#ppt_y")
        elif preset in ("zoom", "grow"):
            _anim_effect(e_lst, spid, dur, "fade")
            _anim_scale(e_lst, spid, dur, 40, 100)
    elif typ == "emphasis":
        scale = fx.get("scale", 1.06)
        _anim_scale(e_lst, spid, dur, int(round(scale * 100)), autorev=True)

def add_timing(slide, effects):
    """
    Auto-playing choreography: one click-group that starts when the slide
    begins (onBegin -> root cTn), effects at their absolute delays.
    """
    if not effects:
        return
    slide_el = slide._element
    for t in slide_el.findall(qn("p:timing")):
        slide_el.remove(t)

    _id[0] = 1

    timing = _mk("p:timing")
    tnLst = _sub(timing, "p:tnLst")
    root_par = _sub(tnLst, "p:par")
    root = _ctn(root_par, dur="indefinite")
    root_id = root.get("id")
    root_lst = _sub(root, "p:childTnLst")

    seq = _sub(root_lst, "p:seq", concurrent="1", nextAc="seek")
    main = _ctn(seq, dur="indefinite", nodeType="mainSeq")
    main_lst = _sub(main, "p:childTnLst")

    prev = _sub(seq, "p:prevCondLst")
    c = _sub(prev, "p:cond", evt="onPrev", delay="0")
    _sub(_sub(c, "p:tgtEl"), "p:sldTgt")
    nxt = _sub(seq, "p:nextCondLst")
    c2 = _sub(nxt, "p:cond", evt="onNext", delay="0")
    _sub(_sub(c2, "p:tgtEl"), "p:sldTgt")

    # ONE click group that auto-starts on slide entry
    click_par = _sub(main_lst, "p:par")
    cg = _ctn(click_par)
    st = _sub(cg, "p:stCondLst")
    _sub(st, "p:cond", delay="indefinite")
    cb = _sub(st, "p:cond", evt="onBegin", delay="0")
    _sub(cb, "p:tn", val=str(root_id))
    cg_lst = _sub(cg, "p:childTnLst")

    for i, fx in enumerate(effects):
        if not fx.get("shape"):
            continue
        node_type = "afterEffect" if i == 0 else "withEffect"
        build_effect_par(cg_lst, fx["shape"].shape_id, fx, node_type, root_id)

    slide_el.append(timing)

def transition(slide, kind="fade", speed=None):
    """Slide transition; inserted before p:timing to keep schema order."""
    slide_el = slide._element
    for t in slide_el.findall(qn("p:transition")):
        slide_el.remove(t)
    tr = _mk("p:transition")
    if speed:
        tr.set("spd", speed)
    _sub(tr, f"p:{kind}")
    timing = slide_el.find(qn("p:timing"))
    if timing is not None:
        timing.addprevious(tr)
    else:
        slide_el.append(tr)

# ------------------------------------------------------------ deck pieces
TOTAL = 10
DECK_LABEL = "CRESIGNITE 2K26"

def new_slide(bg_hex=BG):
    s = prs.slides.add_slide(blank)
    bg_fill(s, bg_hex)
    return s

def orbit_ring(slide, cx, cy, r, color=ACCENT, width=1.0, dash=False):
    ring = slide.shapes.add_shape(MSO_SHAPE.OVAL,
                                  int(cx - r / 2), int(cy - r / 2), int(r), int(r))
    ring.fill.background()
    ring.line.color.rgb = RGBColor.from_string(color)
    ring.line.width = Pt(width)
    if dash:
        ln = ring.line._get_or_add_ln()
        ln.append(ln.makeelement(qn("a:prstDash"), {"val": "dash"}))
    no_shadow(ring)
    return ring

def deco(slide, variant=0):
    if variant == 0:
        orbit_ring(slide, SW - Inches(1.2), Inches(0.9), Inches(2.6), ACCENT, 1.0, dash=True)
        orbit_ring(slide, Inches(0.6), SH - Inches(0.8), Inches(3.2), ACCENT2, 0.75, dash=True)
    elif variant == 1:
        orbit_ring(slide, SW - Inches(2.0), SH - Inches(1.0), Inches(3.4), ACCENT2, 0.75, dash=True)
    elif variant == 2:
        orbit_ring(slide, Inches(1.0), Inches(1.0), Inches(2.8), ACCENT3, 0.75, dash=True)

def kicker(slide, label, icon="◆"):
    return text(slide, Inches(0.55), Inches(0.42), Inches(8), Inches(0.4),
                [(f"{icon}  ", {"color": ACCENT, "bold": True, "size": 15}),
                 (label, {"color": MUT, "size": 13, "bold": True})])

def head(slide, title, sub=None):
    t = text(slide, Inches(0.53), Inches(0.82), Inches(11.5), Inches(0.9),
             title, size=33, bold=True, color=TXT)
    if sub:
        text(slide, Inches(0.55), Inches(1.62), Inches(11.5), Inches(0.45),
             sub, size=14, color=MUT)
    return t

def card(slide, x, y, w, h, accent=ACCENT):
    c = box(slide, x, y, w, h, fill=PANEL, radius=0.055)
    box(slide, x, y, Inches(0.065), h, fill=accent)
    return c

# ======================================================================
# SLIDE 1 — TITLE
# ======================================================================
s = new_slide()
deco(s, 0)
for x, y, col in [(1.2, 1.3, ACCENT), (12.0, 2.2, ACCENT2),
                  (2.2, 6.2, ACCENT3), (11.2, 6.4, WARM)]:
    d = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(0.1), Inches(0.1))
    set_solid(d, col); no_line(d); no_shadow(d)

k = kicker(s, "CRESIGNITE — CSE PROJECT EXPO 2K26", "◈")
t = text(s, Inches(0.85), Inches(2.05), Inches(11.6), Inches(2.2),
         [[("DIGITAL", {"color": TXT}), (" OPERATION", {"color": ACCENT})],
          [("SYSTEM", {"color": ACCENT}), (" FOR SMALL BUSINESSES", {"color": TXT})]],
         size=49, bold=True, line_spacing=1.02)
ln = box(s, Inches(0.88), Inches(3.95), Inches(2.6), Inches(0.045), fill=ACCENT)
st = text(s, Inches(0.88), Inches(4.35), Inches(10.5), Inches(0.5),
          "A proof-of-concept web platform for inventory, billing, customers & business insight",
          size=17, color=MUT)

chips = ["Next.js + TypeScript", "Supabase", "Tailwind", "Recharts"]
cx = Inches(0.88)
chip_shapes = []
for c in chips:
    wch = Inches(0.18 + 0.115 * len(c))
    chip = box(s, cx, Inches(5.05), wch, Inches(0.42), fill="14233B",
               line=ACCENT2, line_w=Pt(1))
    text(s, cx, Inches(5.13), wch, Inches(0.3), c, size=11.5, color=TXT,
         align=PP_ALIGN.CENTER)
    chip_shapes.append(chip)
    cx = cx + wch + Inches(0.14)

tc = card(s, Inches(0.88), Inches(5.95), Inches(7.2), Inches(1.05), ACCENT2)
text(s, Inches(1.08), Inches(6.12), Inches(6.8), Inches(0.35),
     [[("TEAM  ", {"bold": True, "color": ACCENT2, "size": 12}),
       ("«Your Team Name»", {"color": TXT, "size": 13, "bold": True})]])
text(s, Inches(1.08), Inches(6.47), Inches(6.8), Inches(0.4),
     "Member 1  ·  Member 2  ·  Member 3  ·  Member 4", size=12, color=MUT)

transition(s, "fade", "slow")
add_timing(s, [
    {"shape": k,   "type": "in", "preset": "wipe", "from_dir": "l", "dur": 500, "delay": 0},
    {"shape": t,   "type": "in", "preset": "fly",  "from_dir": "l", "dur": 800, "delay": 300},
    {"shape": ln,  "type": "in", "preset": "wipe", "from_dir": "l", "dur": 600, "delay": 900},
    {"shape": st,  "type": "in", "preset": "fade", "dur": 600, "delay": 1200},
    {"shape": chip_shapes[0], "type": "in", "preset": "grow", "dur": 400, "delay": 1600},
    {"shape": chip_shapes[1], "type": "in", "preset": "grow", "dur": 400, "delay": 1800},
    {"shape": chip_shapes[2], "type": "in", "preset": "grow", "dur": 400, "delay": 2000},
    {"shape": chip_shapes[3], "type": "in", "preset": "grow", "dur": 400, "delay": 2200},
    {"shape": tc,  "type": "in", "preset": "fade", "dur": 600, "delay": 2500},
    {"shape": t,   "type": "emphasis", "preset": "pulse", "scale": 1.04, "dur": 900, "delay": 3300},
])

# ======================================================================
# SLIDE 2 — IDEA ABSTRACT
# ======================================================================
s = new_slide()
deco(s, 1)
k = kicker(s, "IDEA ABSTRACT", "◆")
h = head(s, "The Problem → Our Solution")

pc = card(s, Inches(0.55), Inches(2.05), Inches(5.9), Inches(4.35), WARM)
text(s, Inches(0.85), Inches(2.3), Inches(5.3), Inches(0.4),
     "TODAY'S REALITY", size=13, bold=True, color=WARM)
probs = [
    "Stock tracked on paper or from memory → stock-outs & over-ordering",
    "Handwritten bills → totals, discounts and tax errors",
    "Customer credit (udhaar) remembered informally → money forgotten",
    "No quick answer to: how did today go? what sells? who owes me?",
]
py = 2.85
for pr in probs:
    text(s, Inches(0.85), Inches(py), Inches(5.4), Inches(0.8),
         [[("▸  ", {"color": WARM, "bold": True}), (pr, {})]],
         size=13.5, line_spacing=1.05)
    py += 0.82

ac = card(s, Inches(6.85), Inches(2.05), Inches(5.95), Inches(4.35), ACCENT)
text(s, Inches(7.15), Inches(2.3), Inches(5.4), Inches(0.4),
     "DOS — DIGITAL OPERATION SYSTEM", size=13, bold=True, color=ACCENT)
sols = [
    ("Live inventory", "stock levels, low-stock alerts, adjustment audit trail"),
    ("30-second billing", "POS-style cart; invoice saved, stock auto-deducted"),
    ("Customer ledger", "spend, dues and full purchase history per customer"),
    ("Business insight", "sales charts, top products, month-over-month, dues"),
]
py = 2.85
for title_, desc in sols:
    text(s, Inches(7.15), Inches(py), Inches(5.5), Inches(0.8),
         [[("● ", {"color": ACCENT, "bold": True, "size": 12}),
           (title_ + "  —  ", {"bold": True}),
           (desc, {"color": MUT})]],
         size=13.5, line_spacing=1.05)
    py += 0.82

arrow = s.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(6.15), Inches(4.0),
                           Inches(0.6), Inches(0.5))
set_solid(arrow, ACCENT3); no_line(arrow); no_shadow(arrow)

sn = text(s, Inches(0.55), Inches(6.75), Inches(12), Inches(0.4),
          "One system replaces the notebook, the calculator and the memory — on any phone or laptop.",
          size=13, color=MUT, align=PP_ALIGN.CENTER)

transition(s, "push")
add_timing(s, [
    {"shape": k, "type": "in", "preset": "wipe", "from_dir": "l", "dur": 450, "delay": 0},
    {"shape": h, "type": "in", "preset": "fly", "from_dir": "l", "dur": 600, "delay": 200},
    {"shape": pc, "type": "in", "preset": "fly", "from_dir": "l", "dur": 650, "delay": 500},
    {"shape": arrow, "type": "in", "preset": "zoom", "dur": 500, "delay": 1000},
    {"shape": ac, "type": "in", "preset": "fly", "from_dir": "r", "dur": 650, "delay": 1250},
    {"shape": sn, "type": "in", "preset": "fade", "dur": 600, "delay": 2000},
    {"shape": ac, "type": "emphasis", "preset": "pulse", "scale": 1.015, "dur": 1200, "delay": 2700},
])

# ======================================================================
# SLIDE 3 — TECHNOLOGY / TOOLS
# ======================================================================
s = new_slide()
deco(s, 2)
k = kicker(s, "TECHNOLOGY & TOOLS", "◆")
h = head(s, "Free-tier stack, production-grade patterns")

cards = [
    ("FRONTEND", "Next.js 15 · React 19 · TypeScript", "Server-first pages, end-to-end type safety", ACCENT),
    ("BACKEND", "Next.js Server Actions", "Typed mutations — no separate API to build or secure", ACCENT2),
    ("DATABASE & AUTH", "Supabase (PostgreSQL)", "Managed Postgres, login, row-level security", ACCENT3),
    ("UI & CHARTS", "Tailwind CSS · Recharts", "Responsive UI; sales & trend visualisation", WARM),
]
positions = [(0.55, 2.1), (6.85, 2.1), (0.55, 4.35), (6.85, 4.35)]
card_shapes = []
for (title_, tech, why, col), (x, y) in zip(cards, positions):
    c = card(s, Inches(x), Inches(y), Inches(5.9), Inches(1.95), col)
    text(s, Inches(x + 0.3), Inches(y + 0.22), Inches(5.3), Inches(0.35),
         title_, size=12, bold=True, color=col)
    text(s, Inches(x + 0.3), Inches(y + 0.62), Inches(5.3), Inches(0.5),
         tech, size=17, bold=True, color=TXT)
    text(s, Inches(x + 0.3), Inches(y + 1.22), Inches(5.3), Inches(0.6),
         why, size=12.5, color=MUT, line_spacing=1.05)
    card_shapes.append(c)

fn = text(s, Inches(0.55), Inches(6.7), Inches(12), Inches(0.4),
          [[("Zero licence cost — ", {"bold": True, "color": GOOD}),
            ("every service runs on a free tier; deployable to Vercel in one click.", {})]],
          size=13, color=MUT, align=PP_ALIGN.CENTER)

transition(s, "wipe")
add_timing(s, [
    {"shape": k, "type": "in", "preset": "wipe", "from_dir": "l", "dur": 450, "delay": 0},
    {"shape": h, "type": "in", "preset": "fly", "from_dir": "l", "dur": 600, "delay": 200},
    {"shape": card_shapes[0], "type": "in", "preset": "fly", "from_dir": "b", "dur": 500, "delay": 500},
    {"shape": card_shapes[1], "type": "in", "preset": "fly", "from_dir": "b", "dur": 500, "delay": 700},
    {"shape": card_shapes[2], "type": "in", "preset": "fly", "from_dir": "b", "dur": 500, "delay": 900},
    {"shape": card_shapes[3], "type": "in", "preset": "fly", "from_dir": "b", "dur": 500, "delay": 1100},
    {"shape": fn, "type": "in", "preset": "fade", "dur": 600, "delay": 1500},
    {"shape": card_shapes[0], "type": "emphasis", "preset": "pulse", "scale": 1.02, "dur": 800, "delay": 2200},
    {"shape": card_shapes[1], "type": "emphasis", "preset": "pulse", "scale": 1.02, "dur": 800, "delay": 2500},
    {"shape": card_shapes[2], "type": "emphasis", "preset": "pulse", "scale": 1.02, "dur": 800, "delay": 2800},
    {"shape": card_shapes[3], "type": "emphasis", "preset": "pulse", "scale": 1.02, "dur": 800, "delay": 3100},
])

# ======================================================================
# SLIDE 4 — EXPECTED OUTCOME
# ======================================================================
s = new_slide()
deco(s, 0)
k = kicker(s, "EXPECTED OUTCOME", "◆")
h = head(s, "The core loop, running live")

steps = [
    ("1", "BILL", "Pick products,\nset discount & tax", ACCENT),
    ("2", "SAVE", "Invoice stored,\nstock auto-deducted", ACCENT2),
    ("3", "TRACK", "Dues, alerts &\nhistory update", ACCENT3),
    ("4", "DECIDE", "Dashboard & reports\nshow the business", WARM),
]
x = 0.55
step_shapes = []
for n, t1, t2, col in steps:
    c = card(s, Inches(x), Inches(2.2), Inches(2.85), Inches(2.0), col)
    text(s, Inches(x + 0.25), Inches(2.38), Inches(2.4), Inches(0.5),
         [(n, {"size": 22, "bold": True, "color": col}),
          ("  " + t1, {"size": 15, "bold": True})])
    text(s, Inches(x + 0.25), Inches(3.05), Inches(2.4), Inches(1.0),
         t2, size=12.5, color=MUT, line_spacing=1.1)
    step_shapes.append(c)
    if n != "4":
        ar = s.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(x + 2.9), Inches(3.05),
                                Inches(0.42), Inches(0.34))
        set_solid(ar, "3A4C6E"); no_line(ar); no_shadow(ar)
    x += 3.2

out_cards = [
    ("VERIFIED", "Typecheck + production build pass · every route smoke-tested", GOOD),
    ("DEMO-READY", "60 days of seeded invoices make dashboards look real from minute one", ACCENT),
    ("ZERO-COST", "Free-tier infra end to end — nothing to buy to run the POC", ACCENT2),
]
x = 0.55
oc_shapes = []
for t1, t2, col in out_cards:
    c = card(s, Inches(x), Inches(4.75), Inches(3.93), Inches(1.5), col)
    text(s, Inches(x + 0.25), Inches(4.95), Inches(3.5), Inches(0.4),
         t1, size=13, bold=True, color=col)
    text(s, Inches(x + 0.25), Inches(5.4), Inches(3.5), Inches(0.75),
         t2, size=12, color=MUT, line_spacing=1.1)
    oc_shapes.append(c)
    x += 4.09

transition(s, "push")
add_timing(s, [
    {"shape": k, "type": "in", "preset": "wipe", "from_dir": "l", "dur": 450, "delay": 0},
    {"shape": h, "type": "in", "preset": "fly", "from_dir": "l", "dur": 600, "delay": 200},
    {"shape": step_shapes[0], "type": "in", "preset": "fly", "from_dir": "l", "dur": 500, "delay": 500},
    {"shape": step_shapes[1], "type": "in", "preset": "fly", "from_dir": "l", "dur": 500, "delay": 800},
    {"shape": step_shapes[2], "type": "in", "preset": "fly", "from_dir": "l", "dur": 500, "delay": 1100},
    {"shape": step_shapes[3], "type": "in", "preset": "fly", "from_dir": "l", "dur": 500, "delay": 1400},
    {"shape": oc_shapes[0], "type": "in", "preset": "grow", "dur": 450, "delay": 1800},
    {"shape": oc_shapes[1], "type": "in", "preset": "grow", "dur": 450, "delay": 2050},
    {"shape": oc_shapes[2], "type": "in", "preset": "grow", "dur": 450, "delay": 2300},
    {"shape": step_shapes[3], "type": "emphasis", "preset": "pulse", "scale": 1.03, "dur": 900, "delay": 2900},
])

# ======================================================================
# SLIDE 5 — NOVELTY / UNIQUENESS
# ======================================================================
s = new_slide()
deco(s, 2)
k = kicker(s, "NOVELTY / UNIQUENESS", "◆")
h = head(s, "Why DOS is different")

uc = card(s, Inches(0.55), Inches(2.05), Inches(5.9), Inches(4.4), ACCENT)
text(s, Inches(0.85), Inches(2.3), Inches(5.3), Inches(0.4),
     "WHAT MAKES IT UNIQUE", size=13, bold=True, color=ACCENT)
novel = [
    ("Built for micro-shops", "not a stripped-down ERP — a 30-second billing loop plus a dues ledger made for non-technical owners"),
    ("Stock-aware billing", "every invoice auto-deducts stock and writes an auditable movement trail — invoicing apps don't do this"),
    ("Owns the whole loop", "billing → stock → dues → insight in one system, not four disconnected apps"),
    ("Zero-cost by design", "runs entirely on free-tier infrastructure — nothing to license"),
]
py = 2.85
for t1, t2 in novel:
    text(s, Inches(0.85), Inches(py), Inches(5.45), Inches(0.85),
         [[("◆ ", {"color": ACCENT, "bold": True, "size": 11}),
           (t1 + " — ", {"bold": True}),
           (t2, {"color": MUT})]],
         size=13, line_spacing=1.08)
    py += 0.88

ic = card(s, Inches(6.85), Inches(2.05), Inches(5.95), Inches(1.02), ACCENT2)
text(s, Inches(7.15), Inches(2.2), Inches(5.4), Inches(0.35),
     "IMPACT ON TARGET AUDIENCE", size=12, bold=True, color=ACCENT2)
text(s, Inches(7.15), Inches(2.55), Inches(5.4), Inches(0.45),
     "Micro-retail & service owners move from paper and memory to live, trustworthy data — digitally included.",
     size=12.5, color=MUT, line_spacing=1.05)

benefits = [
    ("SOCIAL", "Builds digital literacy and confidence for small vendors; brings them into the digital economy", ACCENT3),
    ("ECONOMIC", "No licence fees; fewer stock-outs; recovered credit dues — direct margin improvement", WARM),
    ("ENVIRONMENTAL", "Paperless bills and records; reuses the owner's existing phone — no new hardware", ACCENT),
]
by = 3.3
b_shapes = []
for t1, t2, col in benefits:
    c = card(s, Inches(6.85), Inches(by), Inches(5.95), Inches(1.06), col)
    text(s, Inches(7.15), Inches(by + 0.13), Inches(5.4), Inches(0.35),
         t1, size=11.5, bold=True, color=col)
    text(s, Inches(7.15), Inches(by + 0.45), Inches(5.4), Inches(0.55),
         t2, size=11.5, color=MUT, line_spacing=1.05)
    b_shapes.append(c)
    by += 1.16

transition(s, "push")
add_timing(s, [
    {"shape": k, "type": "in", "preset": "wipe", "from_dir": "l", "dur": 450, "delay": 0},
    {"shape": h, "type": "in", "preset": "fly", "from_dir": "l", "dur": 600, "delay": 200},
    {"shape": uc, "type": "in", "preset": "fly", "from_dir": "l", "dur": 600, "delay": 500},
    {"shape": ic, "type": "in", "preset": "fly", "from_dir": "r", "dur": 600, "delay": 800},
    {"shape": b_shapes[0], "type": "in", "preset": "grow", "dur": 450, "delay": 1200},
    {"shape": b_shapes[1], "type": "in", "preset": "grow", "dur": 450, "delay": 1450},
    {"shape": b_shapes[2], "type": "in", "preset": "grow", "dur": 450, "delay": 1700},
    {"shape": uc, "type": "emphasis", "preset": "pulse", "scale": 1.015, "dur": 1000, "delay": 2300},
])

# ======================================================================
# SLIDE 6 — METHODOLOGY / ARCHITECTURE
# ======================================================================
s = new_slide()
deco(s, 1)
k = kicker(s, "METHODOLOGY", "◆")
h = head(s, "Architecture — request to insight")

layers = [
    ("PRESENTATION", "Dashboard · Inventory · Billing · Invoices · Customers · Reports\nReact Server Components + Tailwind UI", ACCENT),
    ("APPLICATION", "Next.js Server Actions — createInvoice, adjustStock, saveProduct…\nValidation · rounding · invoice numbering", ACCENT2),
    ("DATA", "Supabase PostgreSQL — 6 tables with row-level security\nproducts · stock_movements · customers · invoices · invoice_items · profiles", ACCENT3),
]
y = 2.1
layer_shapes = []
for name, body, col in layers:
    c = card(s, Inches(1.4), Inches(y), Inches(10.5), Inches(1.28), col)
    text(s, Inches(1.75), Inches(y + 0.18), Inches(9.9), Inches(0.35),
         name, size=12, bold=True, color=col)
    text(s, Inches(1.75), Inches(y + 0.55), Inches(9.9), Inches(0.65),
         body, size=12.5, color=MUT, line_spacing=1.1)
    layer_shapes.append(c)
    y += 1.62

d1 = s.shapes.add_shape(MSO_SHAPE.DOWN_ARROW, Inches(6.5), Inches(3.38), Inches(0.3), Inches(0.3))
d2 = s.shapes.add_shape(MSO_SHAPE.DOWN_ARROW, Inches(6.5), Inches(5.0), Inches(0.3), Inches(0.3))
for d in (d1, d2):
    set_solid(d, "3A4C6E"); no_line(d); no_shadow(d)

fn = text(s, Inches(0.55), Inches(6.85), Inches(12.2), Inches(0.4),
          "Every stock change is written to an auditable movement log — the full loop is traceable.",
          size=13, color=MUT, align=PP_ALIGN.CENTER)

transition(s, "wipe")
add_timing(s, [
    {"shape": k, "type": "in", "preset": "wipe", "from_dir": "l", "dur": 450, "delay": 0},
    {"shape": h, "type": "in", "preset": "fly", "from_dir": "l", "dur": 600, "delay": 200},
    {"shape": layer_shapes[0], "type": "in", "preset": "fly", "from_dir": "t", "dur": 550, "delay": 500},
    {"shape": layer_shapes[1], "type": "in", "preset": "fly", "from_dir": "b", "dur": 550, "delay": 900},
    {"shape": layer_shapes[2], "type": "in", "preset": "fly", "from_dir": "b", "dur": 550, "delay": 1300},
    {"shape": fn, "type": "in", "preset": "fade", "dur": 600, "delay": 1800},
    {"shape": layer_shapes[2], "type": "emphasis", "preset": "pulse", "scale": 1.015, "dur": 1100, "delay": 2500},
])

# ======================================================================
# SLIDE 6 — PROJECT STATUS / RISKS
# ======================================================================
s = new_slide()
deco(s, 2)
k = kicker(s, "PROJECT STATUS", "◆")
h = head(s, "Where we stand — built, verified, demo-ready")

sc = card(s, Inches(0.55), Inches(2.05), Inches(6.0), Inches(4.4), GOOD)
text(s, Inches(0.85), Inches(2.3), Inches(5.4), Inches(0.4),
     "DONE & VERIFIED", size=13, bold=True, color=GOOD)
dones = [
    "All 6 modules implemented",
    "TypeScript typecheck — zero errors",
    "Production build — 12/12 routes",
    "Live smoke test — no server errors",
    "Guided setup screen until DB connected",
    "Seed script: 20 products · 10 customers · 130 invoices",
]
py = 2.85
for d in dones:
    text(s, Inches(0.85), Inches(py), Inches(5.5), Inches(0.6),
         [[("✓  ", {"color": GOOD, "bold": True}), (d, {})]], size=13.5)
    py += 0.58

cc = card(s, Inches(6.95), Inches(2.05), Inches(5.85), Inches(4.4), WARM)
text(s, Inches(7.25), Inches(2.3), Inches(5.3), Inches(0.4),
     "RISKS → STRATEGIES", size=13, bold=True, color=WARM)
risks = [
    ("Free-tier limits", "connection pooling; efficient indexed queries"),
    ("Adoption hurdle", "phone-first UI; 5-minute guided setup"),
    ("Data safety", "row-level security; daily Supabase backups"),
    ("Tax rules change", "tax % is one constant — GST-ready refactor path"),
]
py = 2.85
for r1, r2 in risks:
    text(s, Inches(7.25), Inches(py), Inches(5.4), Inches(0.75),
         [[("▲ ", {"color": WARM, "bold": True, "size": 11}),
           (r1 + " → ", {"bold": True}),
           (r2, {"color": MUT})]],
         size=13, line_spacing=1.05)
    py += 0.85

transition(s, "fade", "slow")
add_timing(s, [
    {"shape": k, "type": "in", "preset": "wipe", "from_dir": "l", "dur": 450, "delay": 0},
    {"shape": h, "type": "in", "preset": "fly", "from_dir": "l", "dur": 600, "delay": 200},
    {"shape": sc, "type": "in", "preset": "fly", "from_dir": "l", "dur": 600, "delay": 500},
    {"shape": cc, "type": "in", "preset": "fly", "from_dir": "r", "dur": 600, "delay": 900},
    {"shape": sc, "type": "emphasis", "preset": "pulse", "scale": 1.012, "dur": 1000, "delay": 1700},
])

# ======================================================================
# SLIDE 7 — ROADMAP
# ======================================================================
s = new_slide()
deco(s, 0)
k = kicker(s, "FUTURE ROADMAP", "◆")
h = head(s, "Beyond the POC")

road = [
    ("NOW", "POC complete", "Inventory · Billing · Customers · Reports", ACCENT),
    ("NEXT", "Expenses module", "net profit = sales − expenses, live", ACCENT2),
    ("LATER", "Staff roles & GST", "owner/cashier permissions; GST invoices", ACCENT3),
    ("VISION", "Payments & PWA", "UPI, WhatsApp invoices, offline-first", WARM),
]
x = 0.55
tl_shapes = []
for tag, t1, t2, col in road:
    c = card(s, Inches(x), Inches(2.3), Inches(2.95), Inches(2.3), col)
    text(s, Inches(x + 0.25), Inches(2.5), Inches(2.5), Inches(0.35),
         tag, size=11, bold=True, color=col)
    text(s, Inches(x + 0.25), Inches(2.9), Inches(2.5), Inches(0.55),
         t1, size=15.5, bold=True, color=TXT)
    text(s, Inches(x + 0.25), Inches(3.5), Inches(2.5), Inches(0.95),
         t2, size=12, color=MUT, line_spacing=1.1)
    tl_shapes.append(c)
    x += 3.13

q = text(s, Inches(0.55), Inches(5.4), Inches(12.2), Inches(0.8),
         [[("The ask:  ", {"bold": True, "color": ACCENT, "size": 16}),
           ("mentoring to harden the POC into a deployable v1 during the expo.", {"size": 14})]],
         align=PP_ALIGN.CENTER)

transition(s, "push")
add_timing(s, [
    {"shape": k, "type": "in", "preset": "wipe", "from_dir": "l", "dur": 450, "delay": 0},
    {"shape": h, "type": "in", "preset": "fly", "from_dir": "l", "dur": 600, "delay": 200},
    {"shape": tl_shapes[0], "type": "in", "preset": "grow", "dur": 450, "delay": 500},
    {"shape": tl_shapes[1], "type": "in", "preset": "grow", "dur": 450, "delay": 750},
    {"shape": tl_shapes[2], "type": "in", "preset": "grow", "dur": 450, "delay": 1000},
    {"shape": tl_shapes[3], "type": "in", "preset": "grow", "dur": 450, "delay": 1250},
    {"shape": q, "type": "in", "preset": "fade", "dur": 600, "delay": 1700},
    {"shape": q, "type": "emphasis", "preset": "pulse", "scale": 1.05, "dur": 1000, "delay": 2500},
])

# ======================================================================
# SLIDE 9 — NOVELTY / UNIQUENESS vs ALTERNATIVES
# ======================================================================
s = new_slide()
deco(s, 1)
k = kicker(s, "NOVELTY / UNIQUENESS", "◆")
h = head(s, "How we compare — and why it matters")

# ---- comparison table ----
rows_data = [
    ("Capability", "DOS", "Vyapar", "Khatabook", "Tally/Excel"),
    ("Billing + auto stock deduction", "✅", "⚠️ paid", "❌", "❌/⚠️"),
    ("Customer dues ledger", "✅", "✅", "✅", "❌"),
    ("Owner dashboards & trends", "✅", "⚠️ paid", "❌", "⚠️"),
    ("Free, no feature paywall", "✅", "❌", "⚠️ ads", "❌"),
    ("Auditable stock movement log", "✅", "⚠️", "❌", "❌"),
    ("Browser-based, no install", "✅", "❌ app", "❌ app", "❌"),
]
gfx = s.shapes.add_table(len(rows_data), 5, Inches(0.55), Inches(2.05),
                         Inches(7.35), Inches(3.9))
tbl = gfx.table
tbl.columns[0].width = Inches(2.55)
for ci in range(1, 5):
    tbl.columns[ci].width = Inches(1.2)
for ri, row in enumerate(rows_data):
    for ci, val in enumerate(row):
        cellx = tbl.cell(ri, ci)
        cellx.text = val
        cellx.vertical_anchor = MSO_ANCHOR.MIDDLE
        cellx.margin_left = Inches(0.08)
        cellx.margin_right = Inches(0.04)
        cellx.margin_top = cellx.margin_bottom = Inches(0.02)
        para = cellx.text_frame.paragraphs[0]
        para.alignment = PP_ALIGN.LEFT if ci == 0 else PP_ALIGN.CENTER
        for r in para.runs:
            r.font.size = Pt(11 if ri == 0 else 10.5)
            r.font.name = FONT
            r.font.bold = (ri == 0 or ci == 1)
            if ri == 0:
                r.font.color.rgb = RGBColor.from_string(TXT)
            elif ci == 1:
                r.font.color.rgb = RGBColor.from_string(ACCENT)
            else:
                r.font.color.rgb = RGBColor.from_string(MUT)
        cellx.fill.solid()
        if ri == 0:
            cellx.fill.fore_color.rgb = RGBColor.from_string("1D2B47")
        elif ci == 1:
            cellx.fill.fore_color.rgb = RGBColor.from_string("12304A")
        else:
            cellx.fill.fore_color.rgb = RGBColor.from_string(
                PANEL if ri % 2 else "0E1930")

# ---- three differentiators ----
diffs = [
    ("STOCK-AWARE BILLING IS THE MOAT",
     "saving an invoice IS the stock update IS the audit entry", ACCENT),
    ("WHOLE-LOOP SIMPLICITY",
     "5 screens a micro-shop needs — not 50 features it doesn't", ACCENT3),
    ("ZERO-COST + DATA OWNERSHIP",
     "open SQL the owner can export — no ads, no lock-in", WARM),
]
dy = 2.05
d_shapes = []
for t1, t2, col in diffs:
    c = card(s, Inches(8.25), Inches(dy), Inches(4.55), Inches(1.12), col)
    text(s, Inches(8.5), Inches(dy + 0.15), Inches(4.05), Inches(0.35),
         t1, size=11, bold=True, color=col)
    text(s, Inches(8.5), Inches(dy + 0.5), Inches(4.05), Inches(0.55),
         t2, size=11.5, color=MUT, line_spacing=1.05)
    d_shapes.append(c)
    dy += 1.28

gap = card(s, Inches(8.25), Inches(5.95), Inches(4.55), Inches(0.85), ACCENT2)
text(s, Inches(8.5), Inches(6.08), Inches(4.05), Inches(0.65),
     [[("Honest gaps → roadmap: ", {"bold": True, "color": ACCENT2}),
       ("payments, GST, offline — planned, not a rebuild.", {"color": MUT})]],
     size=11, line_spacing=1.05)

fn = text(s, Inches(0.55), Inches(6.35), Inches(7.4), Inches(0.6),
          "Others digitise one slice of a shop's day. DOS owns the whole loop — free, in a browser, learned in minutes.",
          size=12.5, color=TXT, line_spacing=1.1)

transition(s, "push")
add_timing(s, [
    {"shape": k, "type": "in", "preset": "wipe", "from_dir": "l", "dur": 450, "delay": 0},
    {"shape": h, "type": "in", "preset": "fly", "from_dir": "l", "dur": 600, "delay": 200},
    {"shape": gfx, "type": "in", "preset": "fly", "from_dir": "l", "dur": 700, "delay": 500},
    {"shape": d_shapes[0], "type": "in", "preset": "grow", "dur": 450, "delay": 1100},
    {"shape": d_shapes[1], "type": "in", "preset": "grow", "dur": 450, "delay": 1350},
    {"shape": d_shapes[2], "type": "in", "preset": "grow", "dur": 450, "delay": 1600},
    {"shape": gap, "type": "in", "preset": "fade", "dur": 600, "delay": 2000},
    {"shape": fn, "type": "in", "preset": "wipe", "from_dir": "l", "dur": 600, "delay": 2300},
    {"shape": d_shapes[0], "type": "emphasis", "preset": "pulse", "scale": 1.02, "dur": 800, "delay": 3000},
])

# ======================================================================
# SLIDE 10 — THANK YOU
# ======================================================================
s = new_slide()
deco(s, 0)
ty = text(s, 0, Inches(2.7), SW, Inches(1.2), "THANK YOU", size=60, bold=True,
          color=TXT, align=PP_ALIGN.CENTER)
sub = text(s, 0, Inches(4.05), SW, Inches(0.5),
           "Digital Operation System for Small Businesses  ·  CresIgnite CSE Project Expo 2K26",
           size=15, color=MUT, align=PP_ALIGN.CENTER)
qa = box(s, Inches(5.42), Inches(4.9), Inches(2.5), Inches(0.52), fill=None,
         line=ACCENT, line_w=Pt(1.5), radius=0.5)
qt = text(s, Inches(5.42), Inches(5.02), Inches(2.5), Inches(0.3), "Questions?",
          size=14, bold=True, color=ACCENT, align=PP_ALIGN.CENTER)

transition(s, "fade", "slow")
add_timing(s, [
    {"shape": ty, "type": "in", "preset": "zoom", "dur": 700, "delay": 0},
    {"shape": sub, "type": "in", "preset": "fade", "dur": 600, "delay": 500},
    {"shape": qa, "type": "in", "preset": "grow", "dur": 450, "delay": 1000},
    {"shape": ty, "type": "emphasis", "preset": "pulse", "scale": 1.05, "dur": 1200, "delay": 1800},
])

# ------------------------------------------------------------- progress
for i, sl in enumerate(prs.slides, start=1):
    dots(sl, i, TOTAL, Inches(0.55), SH - Inches(0.5))
    slide_num_tag(sl, i, TOTAL, DECK_LABEL)

prs.save("CresIgnite-DOS-Animated.pptx")
print("Saved CresIgnite-DOS-Animated.pptx with", len(prs.slides._sldIdLst), "slides")
