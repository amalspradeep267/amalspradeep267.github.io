"""STEP assembly -> colored, per-part GLB for the portfolio's three.js viewer.

Vendor parts (CubeMars motor, McMaster screws/bearings) are replaced by plain primitives
sized from their bounding box, so no vendor geometry is redistributed.
Usage: python step_to_glb.py in.step out.glb out_parts.json [actuator|umbrella]
"""
import sys, json, re
from OCP.STEPCAFControl import STEPCAFControl_Reader
from OCP.TDocStd import TDocStd_Document
from OCP.TCollection import TCollection_ExtendedString, TCollection_AsciiString
from OCP.XCAFDoc import XCAFDoc_DocumentTool
from OCP.TDF import TDF_Label
from OCP.collections import Sequence_TDF_Label
from OCP.TDataStd import TDataStd_Name
from OCP.Quantity import Quantity_Color, Quantity_TOC_sRGB
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib
from OCP.IFSelect import IFSelect_RetDone
from OCP.TopLoc import TopLoc_Location
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.BRepPrimAPI import BRepPrimAPI_MakeCylinder
from OCP.BRepAlgoAPI import BRepAlgoAPI_Cut
from OCP.gp import gp_Ax2, gp_Pnt, gp_Dir
from OCP.RWGltf import RWGltf_CafWriter
from OCP.collections import IndexedDataMap_TCollection_AsciiString_TCollection_AsciiString as TColStd_IndexedDataMapOfStringString
from OCP.Message import Message_ProgressRange
from OCP.RWMesh import RWMesh_CoordinateSystem

src, out_glb, out_json = sys.argv[1:4]

# name regex -> (hex color, role). First match wins. Roles starting "vendor" become primitives.
PALETTES = {
 "actuator": [
    (r"RI60",                 "#b87333", "vendor-motor"),
    (r"Bearing",              "#c9ccd1", "vendor-bearing"),
    (r"Screw",                "#9aa0a6", "vendor-screw"),
    (r"PTFE|Washer",          "#f2f0ea", "washer"),
    (r"Magnet",               "#6b6f76", "magnet"),
    (r"Wave Spring",          "#8a9099", "spring"),
    (r"shaft",                "#b0b5bb", "shaft"),
    (r"SunGear",              "#f2c230", "sun"),
    (r"PlanetGear",           "#e8eaed", "planet"),
    (r"RingGear",             "#d9dce0", "ring"),
    (r"PlanetCarrierBase",    "#c0392b", "carrier"),
    (r"PlanetCarrierOutput",  "#2e8b57", "carrier-out"),
    (r"Rotor_sun_coupler",    "#f2c230", "coupler"),
    (r"Acutator Housing",     "#2f5bea", "motor-housing"),
    (r"Output_Main",          "#1f1f22", "output"),
    (r"Outer Housing",        "#1f1f22", "gear-housing"),
    (r"Housing_Outer_Clamp",  "#2a2a2e", "clamp"),
    (r"Stand",                "#18181b", "stand"),
 ],
 "umbrella": [
    (r"REF_lower_tube",       "#000000", "skip"),            # reference body, not a part
    (r"Solenoid|transmotec",  "#2b2f36", "vendor-solenoid"),
    (r"684ZZ|B6700ZZ|B678ZZ", "#c9ccd2", "vendor-bearing"),
    (r"2705T91|G1FM|A290SM|GFM-04050", "#c8b98a", "vendor-bushing"),
    (r"90265A257|Shoulder Screw", "#9aa0a6", "vendor-screw"),
    (r"6711|snap_ring|Circlip|circlip|Washer|washer|spacer|Spacer|eclip|dowel|_pin|fork", "#9aa0a8", "metal"),
    (r"CF_Tube",              "#1b1c20", "carbon"),
    (r"Drive Tube",           "#c4c8ce", "metal"),
    (r"worm|rack",            "#c9a14a", "brass"),
    (r"^Housing",             "#1d1e22", "pla-dark"),
    (r"Inner Tube",           "#3a3d44", "anodised"),
    (r"Outer Tube",           "#6e0a1e", "anodised-crimson"),
    (r"Top cover|Bottom_end|bearingholder", "#2c2f35", "anodised"),
    (r"secondary_gear",       "#e3c766", "steel-gold"),
    (r"planet_gear",          "#c9962e", "steel-gold"),
    (r"selector",             "#7fa7c9", "steel-blue"),
    (r"^ring_gear$",          "#c9ccd2", "metal"),
    (r"^Key$|Bushing_rod",    "#ece8dc", "acetal"),
    (r"handle_half",          "#232429", "pla-dark"),
    (r"battery_6S",           "#2549c8", "pla"),
    (r"BMS",                  "#1e7a3c", "pcb"),
    (r"XT30",                 "#e0b000", "pla"),
    (r"switch_8mm_button",    "#c8102e", "pla"),
    (r"switch_8mm_body",      "#1a1a1a", "pla-dark"),
    (r"electronics_cap",      "#232429", "pla-dark"),
    (r"moteus",               "#1e6b3a", "pcb"),
    (r"rear_bearing_plate|gearbox_cap|motor_can", "#2c2f35", "anodised"),
    (r"RI30_windings",        "#b87333", "copper"),
    (r"RI30_stator",          "#6b6f76", "metal"),
    (r"RI30_rotor|rotor_hub|pinion|magnet|brg|wave_spring|ring_gear_3|screw", "#c4c8ce", "metal"),
    (r"carrier",              "#c0392b", "pla"),
    (r"planet_",              "#c9962e", "steel-gold"),
 ],
}
PALETTE = PALETTES[sys.argv[4] if len(sys.argv) > 4 else "actuator"]

def classify(n):
    for pat, col, role in PALETTE:
        if re.search(pat, n, re.I):
            return col, role
    return "#808080", "other"

doc = TDocStd_Document(TCollection_ExtendedString("XmlOcaf"))
r = STEPCAFControl_Reader(); r.SetColorMode(True); r.SetNameMode(True)
assert r.ReadFile(src) == IFSelect_RetDone
r.Transfer(doc)
st = XCAFDoc_DocumentTool.ShapeTool_s(doc.Main())

def name(l):
    a = TDataStd_Name()
    return a.Get().ToExtString() if l.FindAttribute(TDataStd_Name.GetID_s(), a) else "part"

def bbox(shape):
    b = Bnd_Box(); BRepBndLib.Add_s(shape, b, False)
    p, q = b.CornerMin(), b.CornerMax()
    return [p.X(), p.Y(), p.Z()], [q.X(), q.Y(), q.Z()]

def primitive(local_shape, role):
    """Plain cylinder/annulus in the part's own frame, axis = the odd-one-out bbox dimension."""
    lo, hi = bbox(local_shape)
    d = [hi[i]-lo[i] for i in range(3)]
    c = [(hi[i]+lo[i])/2 for i in range(3)]
    pairs = [abs(d[1]-d[2]), abs(d[0]-d[2]), abs(d[0]-d[1])]   # axis i => others equal
    ax = pairs.index(min(pairs))
    length = d[ax]; dia = max(d[(ax+1) % 3], d[(ax+2) % 3])
    dirv = [0, 0, 0]; dirv[ax] = 1
    base = list(c); base[ax] -= length/2
    frame = gp_Ax2(gp_Pnt(*base), gp_Dir(*dirv))
    outer = BRepPrimAPI_MakeCylinder(frame, dia/2, length).Shape()
    if role in ("vendor-bearing", "vendor-motor", "vendor-bushing"):
        inner_r = dia * (0.28 if role == "vendor-bearing" else 0.30)
        inner = BRepPrimAPI_MakeCylinder(frame, inner_r, length).Shape()
        return BRepAlgoAPI_Cut(outer, inner).Shape()
    if role == "vendor-screw":   # shank + head
        head_len = min(length*0.3, dia*0.9)
        head = BRepPrimAPI_MakeCylinder(frame, dia/2, head_len).Shape()
        top = list(base); top[ax] += head_len
        shank = BRepPrimAPI_MakeCylinder(gp_Ax2(gp_Pnt(*top), gp_Dir(*dirv)), dia*0.3, length-head_len).Shape()
        from OCP.BRepAlgoAPI import BRepAlgoAPI_Fuse
        return BRepAlgoAPI_Fuse(head, shank).Shape()
    return outer

parts = []
def walk(l, loc):
    ref = TDF_Label(); lbl = l
    if st.IsReference_s(l):
        st.GetReferredShape_s(l, ref); lbl = ref
        loc = loc.Multiplied(st.GetLocation_s(l))
    pname = name(lbl)
    col, role = classify(pname)
    if role == "skip":
        return
    kids = Sequence_TDF_Label()
    if role.startswith("vendor") and st.GetComponents_s(lbl, kids) and kids.Length():
        from OCP.TopoDS import TopoDS_Shape
        parts.append((pname, col, role, primitive(st.GetShape_s(lbl), role).Moved(loc)))
        return
    kids = Sequence_TDF_Label()
    if st.GetComponents_s(lbl, kids) and kids.Length():
        for i in range(1, kids.Length()+1):
            walk(kids.Value(i), loc)
        return
    local = st.GetShape_s(lbl)
    if role.startswith("vendor"):
        local = primitive(local, role)
    parts.append((pname, col, role, local.Moved(loc)))

tops = Sequence_TDF_Label(); st.GetFreeShapes(tops)
for i in range(1, tops.Length()+1):
    walk(tops.Value(i), TopLoc_Location())

# new flat document: one named, colored top-level shape per part instance
out = TDocStd_Document(TCollection_ExtendedString("XmlOcaf"))
ost = XCAFDoc_DocumentTool.ShapeTool_s(out.Main())
oct_ = XCAFDoc_DocumentTool.ColorTool_s(out.Main())
from OCP.XCAFDoc import XCAFDoc_ColorType
meta, counts = [], {}
for pname, col, role, shp in parts:
    BRepMesh_IncrementalMesh(shp, 0.04, False, 0.25, True)
    clean = re.sub(r"[-_ ]?\d+$", "", pname).strip()
    counts[clean] = counts.get(clean, 0) + 1
    node = f"{clean}#{counts[clean]}"
    lab = ost.AddShape(shp, False)
    TDataStd_Name.Set_s(lab, TCollection_ExtendedString(node))
    h = col.lstrip("#")
    qc = Quantity_Color(int(h[0:2],16)/255, int(h[2:4],16)/255, int(h[4:6],16)/255, Quantity_TOC_sRGB)
    oct_.SetColor(lab, qc, XCAFDoc_ColorType.XCAFDoc_ColorSurf)
    lo, hi = bbox(shp)
    meta.append({"node": node, "part": clean, "role": role, "color": col,
                 "center": [(lo[i]+hi[i])/2 for i in range(3)], "size": [hi[i]-lo[i] for i in range(3)]})

w = RWGltf_CafWriter(TCollection_AsciiString(out_glb), True)
w.SetMergeFaces(True); w.SetParallel(True)
w.ChangeCoordinateSystemConverter().SetInputLengthUnit(0.001)      # mm -> m
ok = w.Perform(out, TColStd_IndexedDataMapOfStringString(), Message_ProgressRange())
json.dump(meta, open(out_json, "w"), indent=1)
print("glb written:", ok, "parts:", len(meta))
