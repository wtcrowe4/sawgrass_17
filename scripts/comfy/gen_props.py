#!/usr/bin/env python3
"""Prop generation pipeline: reference photo -> Qwen Image Edit render
-> BiRefNet cutout -> (glb props) Hunyuan3D 2.0 GLB.

Usage:
  python3 scripts/comfy/gen_props.py                 # all props, all stages
  python3 scripts/comfy/gen_props.py grandstand oak  # just these props
  python3 scripts/comfy/gen_props.py --stage edit grandstand
  python3 scripts/comfy/gen_props.py --stage cutout,3d grandstand

Stages: edit, cutout, 3d. Each stage reads the previous stage's file from
scripts/comfy/out/<prop>/, so you can rerun one stage after hand-tweaking
a prompt or deleting a bad intermediate. Jobs run strictly one at a time
(shared GPU -- be a polite tenant).
"""
import argparse
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comfy_api as comfy

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(HERE, "out")
WF = os.path.join(HERE, "workflows")


def load_wf(name):
    with open(os.path.join(WF, name)) as fh:
        return json.load(fh)


def newest(files, exts):
    cand = [f for f in files if os.path.splitext(f)[1].lower() in exts]
    if not cand:
        raise RuntimeError("no output file with extension %s in %s"
                           % (exts, files))
    return max(cand, key=os.path.getmtime)


def stage_edit(name, spec, out_dir):
    ref = os.path.join(REPO, spec["ref"])
    if not os.path.exists(ref):
        raise FileNotFoundError(ref)
    input_name = comfy.upload_input(ref, "propref_%s%s"
                                    % (name, os.path.splitext(ref)[1]))
    wf = load_wf("qwen_edit.json")
    wf["1"]["inputs"]["image"] = input_name
    wf["10"]["inputs"]["prompt"] = spec["prompt"]
    wf["13"]["inputs"]["seed"] = spec["seed"]
    wf["15"]["inputs"]["filename_prefix"] = "props/%s_render" % name
    files = comfy.run(wf, out_dir, timeout_s=1800)
    dst = os.path.join(out_dir, "render.png")
    shutil.copy2(newest(files, {".png"}), dst)
    print("[%s] render -> %s" % (name, dst))


def stage_cutout(name, spec, out_dir):
    render = os.path.join(out_dir, "render.png")
    if not os.path.exists(render):
        raise FileNotFoundError("%s -- run --stage edit first" % render)
    input_name = comfy.upload_input(render, "proprender_%s.png" % name)
    wf = load_wf("birefnet_cutout.json")
    wf["1"]["inputs"]["image"] = input_name
    wf["5"]["inputs"]["filename_prefix"] = "props/%s_cutout" % name
    files = comfy.run(wf, out_dir, timeout_s=900)
    dst = os.path.join(out_dir, "cutout.png")
    shutil.copy2(newest(files, {".png"}), dst)
    print("[%s] cutout -> %s" % (name, dst))


def stage_3d(name, spec, out_dir):
    if spec["kind"] != "glb":
        return
    cutout = os.path.join(out_dir, "cutout.png")
    if not os.path.exists(cutout):
        raise FileNotFoundError("%s -- run --stage cutout first" % cutout)
    input_name = comfy.upload_input(cutout, "propcut_%s.png" % name)
    wf = load_wf("hunyuan3d_glb.json")
    wf["1"]["inputs"]["image"] = input_name
    wf["7"]["inputs"]["seed"] = spec["seed"]
    wf["10"]["inputs"]["filename_prefix"] = "props/%s_model" % name
    files = comfy.run(wf, out_dir, timeout_s=3600)
    dst = os.path.join(out_dir, "model.glb")
    shutil.copy2(newest(files, {".glb"}), dst)
    print("[%s] glb -> %s" % (name, dst))


STAGES = {"edit": stage_edit, "cutout": stage_cutout, "3d": stage_3d}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("props", nargs="*", help="prop names (default: all)")
    ap.add_argument("--stage", default="edit,cutout,3d",
                    help="comma list of stages: edit,cutout,3d")
    args = ap.parse_args()

    with open(os.path.join(HERE, "props.json")) as fh:
        manifest = json.load(fh)["props"]

    names = args.props or list(manifest)
    stages = [s.strip() for s in args.stage.split(",") if s.strip()]
    for s in stages:
        if s not in STAGES:
            ap.error("unknown stage %r" % s)
    for n in names:
        if n not in manifest:
            ap.error("unknown prop %r (have: %s)" % (n, ", ".join(manifest)))

    for n in names:
        spec = manifest[n]
        out_dir = os.path.join(OUT, n)
        os.makedirs(out_dir, exist_ok=True)
        for s in stages:
            if s == "3d" and spec["kind"] != "glb":
                continue
            print("== %s / %s" % (n, s))
            STAGES[s](n, spec, out_dir)


if __name__ == "__main__":
    main()
