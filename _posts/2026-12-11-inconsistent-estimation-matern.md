---
title: Inconsistent Estimation of Parameters in Matérn Covariance
description: The Matérn covariance class, the modified Bessel function behind it, and which of its parameters data in a fixed region can pin down.
topics: [Spatial statistics, Gaussian processes]
---

<p class="toc-title">Contents</p>

* TOC
{:toc}

Spatial statistics deals with data observed at locations: temperatures at weather stations, ore grades in boreholes, disease counts across a map. What sets these data apart is that nearby observations tend to be similar. That dependence breaks the independence assumption behind most of classical statistics, which assume i.i.d. samples. A standard model choice in spatial statistics is to view the data as one realization of a Gaussian process $$\{Z(s) : s \in D \subset \mathbb{R}^d\}$$, so that any finite set of observations is multivariate normal. If the process is stationary and isotropic, its whole dependence structure comes down to one covariance function of distance, $$\operatorname{Cov}\{Z(s), Z(s')\} = K(\lVert s - s' \rVert)$$. Spatial prediction (kriging) is built on this function. A popular choice of this covariance function is called the *Matérn covariance function*.

## 1. Matérn Covariance Function

The ***Matérn covariance class*** is defined as

$$
K(x;\sigma^2,\alpha,\nu) := \frac{\sigma^2(\alpha x)^{\nu}}{\Gamma(\nu)2^{\nu - 1}}\mathcal{K}_{\nu}(\alpha x), \quad x \geqslant 0, \tag{1}
$$

where $$\sigma^2, \alpha > 0$$ and $$\nu > 0$$ are parameters and $$\mathcal{K}_\nu$$ is the modified Bessel function of the second kind. Each parameter has a clear role: $$\sigma^2$$ is the variance, $$\alpha$$ is a scale parameter ($$1/\alpha$$ sets how far the correlation reaches. If $$\alpha$$ is large, correlation drops off quickly with distance; if $$\alpha$$ is small, correlation stays high over long distances), and $$\nu$$ controls smoothness.

### 1.1 Modified Bessel Function of the Second Kind

For most values of $$\nu$$, $$\mathcal{K}_\nu$$ has no closed form in elementary functions. A way to write it as an integral is

$$
\mathcal{K}_\nu(x) = \int_0^\infty e^{-x\cosh{t}}\cosh(\nu t) \,\mathrm{d}t, \quad x > 0. \tag{2}
$$

The exception is half-integer $$\nu$$. When $$\nu = m + \tfrac12$$ for an integer $$m \geqslant 0$$, it reduces to an exponential times a polynomial in $$1/x$$:

$$
\mathcal{K}_{m+1/2}(x) = \sqrt{\frac{\pi}{2x}}\, e^{-x} \sum_{k=0}^m \frac{(m+k)!}{k!\,(m-k)!}(2x)^{-k}. \tag{3}
$$

Let $$m = 0, 1, 2$$, we have the following table:

<div class="table-scroll">
<table class="booktabs">
  <caption><span class="table-label">Table 1.</span> Closed forms of \(\mathcal{K}_\nu\) and the Matérn covariance for half-integer \(\nu\).</caption>
  <thead>
    <tr><th>\(\nu\)</th><th>\(\mathcal{K}_\nu(x)\)</th><th>Matérn covariance \(K(h)\)</th></tr>
  </thead>
  <tbody>
    <tr><td>\(\tfrac12\)</td><td>\(\sqrt{\dfrac{\pi}{2x}}\, e^{-x}\)</td><td>\(\sigma^2 e^{-\alpha h}\) (exponential)</td></tr>
    <tr><td>\(\tfrac32\)</td><td>\(\sqrt{\dfrac{\pi}{2x}}\, e^{-x}\left(1 + \dfrac{1}{x}\right)\)</td><td>\(\sigma^2 (1 + \alpha h)\, e^{-\alpha h}\)</td></tr>
    <tr><td>\(\tfrac52\)</td><td>\(\sqrt{\dfrac{\pi}{2x}}\, e^{-x}\left(1 + \dfrac{3}{x} + \dfrac{3}{x^2}\right)\)</td><td>\(\sigma^2 \left(1 + \alpha h + \dfrac{(\alpha h)^2}{3}\right) e^{-\alpha h}\)</td></tr>
  </tbody>
</table>
</div>

As $$x \rightarrow 0$$, $$\mathcal{K}_\nu(x) \sim \Gamma(\nu)2^{\nu -1}x^{-\nu}$$ for $$\nu > 0$$. Thus, the factors cancel and give $$K(0) = \sigma^2$$. As $$x \rightarrow \infty$$, $$\mathcal{K}_\nu(x) \sim \sqrt{\pi/(2x)}\,e^{-x}$$, so every Matérn correlation eventually decays roughly exponentially, at rate $$\alpha$$.
