# GradRelay

**Whose Gradient Moves a Gaussian? Few-Step Online Optimization for 4D Gaussian Splatting**

[View the interactive project page](https://cnsdqd-dyb.github.io/gradrelay/)

GradRelay uses one set of 3D anchors to guide optimization on keyframes and predict motion between them. Explore interactive trajectories, Gaussian fitting examples, and reconstruction results on the project page.

This repository hosts the project website and its demonstration assets. The research implementation is not included.

## Open-Source Release TODO
- [x] Interactive project page, 3D trajectory comparisons, and all-scene CSV benchmark scores
- [ ] **Standalone plug-and-play PyTorch optimizer (`from gradrelay import GradRelayOptimizer`)**: ~50-line zero-intrusion wrapper drop-in compatible with vanilla `3DGS` and `gsplat` (initialize once from frame-0 `xyz`, then call `opt.step()`)
- [ ] **`GradRelay-Grid` 2D pyramid wrapper** for fast test-time refinement of feed-forward predictors (`StreamSplat`, `MoVieS`)
- [ ] **`80 KB/frame` compact anchor-only streaming (`z_f = 0`)** sender/receiver demo & full 15-scene benchmark reproduction scripts (upon publication)

## Empirical Lessons & Known Failure Boundaries (See [`TODO.md`](TODO.md))
- **Limited-gain directions (to save detours)**:
  1. *Learned step/update-parameter predictors* add heavy per-step inference latency and generalize unevenly across scene scales compared with our `< 1 ms` closed-form `2×2` per-anchor quadratic solver.
  2. *Deeper multi-level anchor pyramids* (e.g., 4 levels) bring no quality gain over a clean 2-level split (`z_f + P z_c` with 4,096 anchors) while adding projection overhead.
- **Open limits where GradRelay cannot accelerate convergence**:
  1. *Ultra-fast displacements & broken inter-frame continuity* (silhouettes jumping past photometric overlap or abrupt frame drops), where trajectory forecasting and local rendering gradients both lose directional signal.
  2. *Rapidly separating surfaces (topological tearing)*, where surfaces initially in contact share `t = 0` anchors and opposing motions cancel at shared anchors without dynamic edge splitting.
