# GradRelay Open-Source & Website TODO

## 1. Minimal Plug-and-Play PyTorch Package (`pip install gradrelay`)
Goal: Let any 3DGS / 4DGS / feed-forward GS user try GradRelay in **under 5 minutes** without touching their rasterizer or scene representation.

- [ ] **50-line standalone `GradRelayOptimizer` wrapper** (`from gradrelay import GradRelayOptimizer`):
  - One-time graph build at frame 0: `opt = GradRelayOptimizer(xyz_t0, rotation_t0, num_anchors=4096, k_neighbors=4, lr=...)`
  - Standard PyTorch loop compatibility: `loss.backward()` -> `opt.step()` -> `opt.zero_grad()`
  - Built-in temporal warm-start / skipped-frame prediction hook: `opt.predict_next_frame(stride=...)`
- [ ] **Drop-in 1-file examples**:
  - [ ] Vanilla `3DGS` (`diff-gaussian-rasterization`) online tracking example
  - [ ] High-throughput `gsplat` + fused-SSIM online tracking example (`26–39 FPS`)
  - [ ] `GradRelay-Grid` 2D pyramid refinement wrapper for pixel-aligned feed-forward models (`StreamSplat`, `MoVieS`)
- [ ] **`80 KB/frame` Compact Anchor-Only Streaming (`z_f = 0`) Demo**:
  - [ ] Minimal sender/receiver script encoding & decoding strict FP16 anchor deltas (`4096 x 7` geo = `56 KB/f`, `+ 4096 x 3` base RGB = `80 KB/f`) over WebSocket / LAN with zero per-frame index tables.

## 2. Full Paper Benchmark Reproduction Suite (Post-Review Release)
- [ ] Release full 15-scene benchmark scripts (`N3DV`, `MeetRoom`, `CMU Panoptic`) and fixed-cardinality baseline adapters (`HiCoM`, `ReCon-GS`, `3DGStream-NTC`, `3DGS²-TR`, `Learn2Splat`).
- [ ] Link camera-ready PDF, arXiv preprint, and PyPI package badge in `index.html` header pills.
