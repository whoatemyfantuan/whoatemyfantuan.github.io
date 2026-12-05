---
title: How Figure 1 works
description: The animation on the home page moves 600 particles along exact optimal transport maps. Here is the math and the code behind it.
math: true
figure_explainer: true
---

The figure at the top of the [home page]({{ '/' | relative_url }}) moves 600 particles through five distributions: a Gaussian, two moons, a ring, a Gaussian mixture and a sample from a log-Gaussian Cox process. Every move is an exact optimal transport map, computed ahead of time.

## Optimal transport in one formula

For probability measures $$\mu$$ and $$\nu$$ on $$\mathbb{R}^d$$, the 2-Wasserstein distance is

$$
W_2(\mu, \nu) = \left( \inf_{\pi \in \Pi(\mu, \nu)} \int \lVert x - y \rVert^2 \, \mathrm{d}\pi(x, y) \right)^{1/2},
$$

where $$\Pi(\mu, \nu)$$ is the set of couplings: joint distributions whose marginals are $$\mu$$ and $$\nu$$.

## From couplings to a matching

Each point cloud is an empirical measure with $$n = 600$$ atoms of equal weight. For two such measures, some optimal coupling is a permutation (a consequence of the Birkhoff–von Neumann theorem), so the problem becomes a linear assignment problem:

$$
W_2^2(\hat\mu_n, \hat\nu_n) = \min_{\sigma \in S_n} \frac{1}{n} \sum_{i=1}^{n} \lVert x_i - y_{\sigma(i)} \rVert^2 .
$$

The script that builds the figure solves it exactly with SciPy:

```python
import numpy as np
from scipy.optimize import linear_sum_assignment
from scipy.spatial.distance import cdist

cost = cdist(x, y, "sqeuclidean")          # n-by-n squared distances
rows, sigma = linear_sum_assignment(cost)  # an optimal permutation
w2 = np.sqrt(cost[rows, sigma].mean())
```

The value printed under the figure is this $$W_2$$ for the current pair, in the units of the plot.

## Moving the particles

During a transition, particle $$i$$ moves in a straight line from $$x_i$$ to $$y_{\sigma(i)}$$:

$$
x_i(t) = (1 - t)\, x_i + t\, y_{\sigma(i)}, \qquad t \in [0, 1].
$$

This is McCann's displacement interpolation. Because $$\sigma$$ is optimal, the empirical measures $$\mu_t$$ along the way form a constant-speed geodesic in Wasserstein space: $$W_2(\mu_s, \mu_t) = \lvert t - s \rvert \, W_2(\mu_0, \mu_1)$$. The animation eases $$t$$ in and out, which changes the speed along the path but not the path itself.

## The clustered pattern

The last distribution is a sample from a log-Gaussian Cox process, a standard model for clustered spatial point patterns. Its random intensity is $$\Lambda(s) = \exp Z(s)$$, where $$Z$$ is a smooth Gaussian random field, so points pile up where $$Z$$ is high.

## Colors and the pointer

Each particle keeps its color for a whole cycle, so the colors in every shape show where its mass came from. When the cycle returns to the Gaussian, the colors fade back to a smooth gradient. Moving the pointer over the figure pushes nearby particles aside; that part is for fun and is not optimal transport. Clicking the figure skips to the next distribution.

The full script is [`_tools/make_figure_data.py`](https://github.com/{{ site.repository }}/blob/master/_tools/make_figure_data.py).
