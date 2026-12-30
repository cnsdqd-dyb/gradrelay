# GradRelay Open-Source Roadmap, Empirical Lessons & Open Limits (TODO)

## 1. Minimal Plug-and-Play PyTorch Package (`pip install gradrelay`)
Goal: Let any 3DGS / 4DGS / feed-forward GS user try GradRelay in **under 5 minutes** without touching their rasterizer or scene representation.

- [x] Interactive project page, 3D trajectory comparisons, empirical lab, and strict `80 KB/frame` streaming benchmark tables.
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
- [ ] **Full Paper Benchmark Reproduction Suite (Post-Review)**:
  - [ ] Release full 15-scene benchmark scripts (`N3DV`, `MeetRoom`, `CMU Panoptic`) and fixed-cardinality baseline adapters (`HiCoM`, `ReCon-GS`, `3DGStream-NTC`, `3DGS²-TR`, `Learn2Splat`).

---

## 2. Empirical Lessons — Directions Explored With Limited Gains (To Save Future Researchers Detours)

1. **Learned Step / Update-Parameter Models Do Not Pay Off Under Tight Few-Step Budgets**:
   - **What happens**: Training neural networks to predict per-Gaussian update steps or acceleration parameters adds substantial per-step forward/backward inference latency (e.g., `~997 ms/frame` at `K = 25` for learned update baselines) and suffers from generalization drift across different scene scales, point densities, and camera rigs.
   - **Takeaway**: Our parameter-free closed-form `2x2` per-anchor quadratic solver (`(alpha, beta) >= 0`) takes `< 1 ms`, needs zero offline meta-training, adapts instantaneously to local gradient alignment on every step, and achieves higher PSNR at a fraction of the runtime.

2. **Deeper Multi-Level Anchor Pyramids Yield Diminishing / Zero Extra Gains Over Two Levels**:
   - **What happens**: Extending the spatial coordinate split from two levels (individual Gaussians + a single `A = 4,096` sparse anchor layer) to a four-level coarse-to-fine anchor pyramid brings no improvement on N3DV (`32.78 dB` Full / `26.75 dB` Dynamic PSNR for 4-level vs. `32.92 dB` Full / `27.09–27.20 dB` Dynamic for 2-level at `K = 10`) while increasing projection and graph-maintenance overhead.
   - **Takeaway**: Keep the spatial relay flat and two-level (`Delta x = z_f + P z_c`); one well-distributed sparse anchor layer already captures neighborhood motion coherence cleanly.

---

## 3. Known Failure Regimes & Open Research TODOs

1. **Ultra-Fast Motion & Broken Inter-Frame Continuity**:
   - When scene elements move so fast within a single frame interval that rendered silhouettes jump completely outside their photometric overlap basin (or across frame drops / abrupt temporal discontinuities), linear anchor trajectory forecasting cannot bridge the displacement and first-order rendering gradients lose directional pull. In this regime, GradRelay cannot achieve few-step convergence on its own.
   - *Future TODO*: Couple anchor warm-start with lightweight 2D feature matching / optical-flow displacement priors when inter-frame photometric residual spikes.

2. **Rapidly Separating Surfaces & Topological Tearing**:
   - Because the sparse anchor graph `P` is constructed once from `t = 0` Euclidean proximity, two surfaces that start in close contact (e.g., hands touching before pulling apart, or an object detaching rapidly from another) share anchors. When they separate quickly, opposing motion gradients cancel at shared anchors (increasing the motion-boundary bias `||(I - M) v*||^2` in Proposition 4.1) and force pointwise residuals `z_f` to carry the update, losing few-step collective speedup.
   - *Future TODO*: Detect persistent divergence between individual proposals `f_i` and shared anchor proposals `c_a` to dynamically prune or split cross-boundary anchor edges online.
