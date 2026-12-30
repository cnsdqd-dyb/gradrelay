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
