#!/usr/bin/env python3
"""Thin ComfyUI HTTP client for the prop pipeline. Stdlib only.

Transport order:
  1. $COMFY_URL (if set), then the tailnet IP http://100.90.102.98:8188
     via urllib from WSL.
  2. Windows curl.exe interop against http://127.0.0.1:8188 -- survives
     Tailscale shields-up, which blocks the tailnet IP from WSL.

File movement never uses HTTP: inputs are copied straight into the
ComfyUI input/ folder and outputs read back from output/ via /mnt/c.
"""
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.request
import uuid

CANDIDATE_URLS = [u for u in [os.environ.get("COMFY_URL"),
                              "http://100.90.102.98:8188"] if u]
WIN_LOOPBACK = "http://127.0.0.1:8188"
# The server is launched by run_comfy_shared.bat with
#   --input-directory  C:\ComfyUI\shared\input
#   --output-directory C:\ComfyUI\shared\output
# NOT the portable install's own input/ and output/ folders.
INPUT_DIR = os.environ.get("COMFY_INPUT_DIR", "/mnt/c/ComfyUI/shared/input")
OUTPUT_DIR = os.environ.get("COMFY_OUTPUT_DIR", "/mnt/c/ComfyUI/shared/output")

CLIENT_ID = str(uuid.uuid4())

_transport = None  # ("urllib", base_url) | ("curlexe",)


def _urllib_req(base, path, data=None, timeout=20):
    headers = {"Content-Type": "application/json"} if data else {}
    req = urllib.request.Request(base + path, data=data, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def _curlexe_req(path, data=None):
    cmd = ["curl.exe", "-s", "-S", "-m", "600", WIN_LOOPBACK + path]
    if data is not None:
        cmd += ["-H", "Content-Type: application/json", "--data-binary", "@-"]
    proc = subprocess.run(cmd, input=data, capture_output=True)
    if proc.returncode != 0:
        raise RuntimeError("curl.exe failed: %s" % proc.stderr[:300])
    return proc.stdout


def api(path, payload=None):
    """GET (payload is None) or POST JSON to the ComfyUI API. Returns bytes."""
    global _transport
    data = json.dumps(payload).encode() if payload is not None else None
    if _transport and _transport[0] == "urllib":
        try:
            return _urllib_req(_transport[1], path, data)
        except (OSError, urllib.error.URLError):
            _transport = None  # fall through and re-probe
    if _transport is None:
        for base in CANDIDATE_URLS:
            try:
                out = _urllib_req(base, path, data)
                _transport = ("urllib", base)
                return out
            except (OSError, urllib.error.URLError):
                continue
        _transport = ("curlexe",)
        print("[comfy] tailnet unreachable, using curl.exe interop",
              file=sys.stderr)
    return _curlexe_req(path, data)


def api_json(path, payload=None):
    return json.loads(api(path, payload))


def upload_input(src_path, dest_name=None):
    """Copy a file into ComfyUI's input/ folder. Returns the input name."""
    name = dest_name or os.path.basename(src_path)
    dest = os.path.join(INPUT_DIR, name)
    shutil.copy2(src_path, dest)
    return name


def queue(workflow):
    """Queue an API-format workflow. Returns prompt_id."""
    resp = api_json("/prompt", {"prompt": workflow, "client_id": CLIENT_ID})
    if "prompt_id" not in resp:
        raise RuntimeError("queue failed: %s" % json.dumps(resp)[:2000])
    return resp["prompt_id"]


def wait(prompt_id, timeout_s=1800, poll_s=3):
    """Poll /history until the prompt finishes. Returns its outputs dict."""
    t0 = time.time()
    while time.time() - t0 < timeout_s:
        hist = api_json("/history/" + prompt_id)
        entry = hist.get(prompt_id)
        if entry:
            status = entry.get("status", {})
            if status.get("status_str") == "error":
                msgs = [m for m in status.get("messages", [])
                        if m[0] == "execution_error"]
                raise RuntimeError("execution error: %s"
                                   % json.dumps(msgs)[:2000])
            if status.get("completed") or entry.get("outputs"):
                return entry.get("outputs", {})
        time.sleep(poll_s)
    raise TimeoutError("prompt %s did not finish in %ss"
                       % (prompt_id, timeout_s))


def collect(outputs, dest_dir):
    """Copy every produced file out of ComfyUI's output/ dir.

    Returns list of destination paths. Works for SaveImage ("images")
    and SaveGLB ("3d"/"mesh") alike: any list of dicts with a filename.
    """
    os.makedirs(dest_dir, exist_ok=True)
    got = []
    for node_out in outputs.values():
        for val in node_out.values():
            if not isinstance(val, list):
                continue
            for item in val:
                if not (isinstance(item, dict) and "filename" in item):
                    continue
                sub = item.get("subfolder", "")
                src = os.path.join(OUTPUT_DIR, sub, item["filename"])
                if not os.path.exists(src):
                    print("[comfy] missing output file: %s" % src,
                          file=sys.stderr)
                    continue
                dst = os.path.join(dest_dir, item["filename"])
                shutil.copy2(src, dst)
                got.append(dst)
    return got


def run(workflow, dest_dir, timeout_s=1800):
    """queue + wait + collect in one call."""
    pid = queue(workflow)
    print("[comfy] queued %s" % pid)
    outputs = wait(pid, timeout_s=timeout_s)
    files = collect(outputs, dest_dir)
    for f in files:
        print("[comfy] got %s" % f)
    return files


if __name__ == "__main__":
    # Smoke test: print queue state + system stats through whichever
    # transport works.
    stats = api_json("/system_stats")
    print("ComfyUI", stats["system"]["comfyui_version"],
          "via", _transport[0] if _transport else "?")
    q = api_json("/queue")
    print("queue running=%d pending=%d"
          % (len(q.get("queue_running", [])), len(q.get("queue_pending", []))))
