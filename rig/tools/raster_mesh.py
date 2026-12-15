"""Rastérisation CPU du maillage exporté par tests/dump_mesh.mjs (même ordre de couches que le rendu WebGL,
sans contour régénéré). Usage en module : render(dump, textures, size, layers=None) -> RGBA float, ids."""
import json, numpy as np, cv2
from PIL import Image

def load_tex(path):
    return np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255.0

def render(dump, tex, size, only=None, skip_provisional=True, want_ids=False):
    W, H = size
    col = np.zeros((H, W, 4), np.float32); ids = np.full((H, W), -1, np.int32)
    for li, L in enumerate(dump['layers']):
        if skip_provisional and L['provisional']: continue
        if only and L['mesh'] not in only: continue
        m = dump['meshes'][L['mesh']]; T = tex[m['tex']]; th, tw = T.shape[:2]
        O = np.array(m['out'], np.float32).reshape(-1, 2); UV = np.array(m['uv'], np.float32).reshape(-1, 2) * [tw, th]
        I = np.array(L['idx'], np.int64).reshape(-1, 3)
        for t, (a, b, c) in enumerate(I):
            dst = O[[a, b, c]]; src = UV[[a, b, c]]
            x0, y0 = np.floor(dst.min(0)).astype(int) - 1; x1, y1 = np.ceil(dst.max(0)).astype(int) + 1
            x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W), min(y1, H)
            if x1 <= x0 or y1 <= y0: continue
            M = cv2.getAffineTransform(src.astype(np.float32), (dst - [x0, y0]).astype(np.float32))
            patch = cv2.warpAffine(T, M, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
            mask = np.zeros((y1 - y0, x1 - x0), np.uint8); cv2.fillConvexPoly(mask, np.round((dst - [x0, y0]) * 16).astype(np.int32), 1, lineType=cv2.LINE_8, shift=4)
            mk = mask.astype(bool); reg = col[y0:y1, x0:x1]
            a_ = patch[..., 3:4]; rgb = patch[..., :3] * L.get('tint', 1)
            new = np.concatenate([rgb * a_ + reg[..., :3] * (1 - a_), a_ + reg[..., 3:4] * (1 - a_)], 2)   # « over » (couleurs prémultipliées)
            reg[mk] = new[mk]
            if want_ids: ids[y0:y1, x0:x1][mk & (a_[..., 0] > 0.5)] = li * 100000 + t
    return (col, ids) if want_ids else col

def over_white(col):
    return np.clip(col[..., :3] + (1 - col[..., 3:4]), 0, 1)
