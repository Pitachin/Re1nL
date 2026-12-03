---
title: Monte Carlo Unit Ball Volume
description: Uniformly sample a cube and compare the estimated volume, exact value, and confidence interval.
topics: [Probability, Numerical experiments, High-dimensional geometry]
---

Draw points uniformly in `[-1,1]^n`. A point is inside the unit ball when $x_1^2+\cdots+x_n^2\le 1$. Multiply the fraction of hits by the cube's volume, $2^n$, to estimate the volume of the ball.

{{< volumeLab >}}

The exact volume follows $V_n=2\pi V_{n-2}/n$ with $V_0=1$ and $V_1=2$. The experiment uses a Wilson interval for the hit rate and scales it by $2^n$. Try more samples in high dimensions and see how often a run gets zero hits.

{{< proof title="Why the hit rate estimates the volume" collapse=true >}}
Let $I$ indicate whether a sample lands inside the ball. Uniform sampling gives $\mathbb E[I]=V_n/2^n$. The sample mean of $I$ times $2^n$ therefore has expectation $V_n$. The law of large numbers gives convergence to $V_n$ as the number of independent samples increases.
{{< /proof >}}

{{< exercise title="Check the two-dimensional case" >}}
What hit rate should the experiment approach when $n=2$? Test it with the experiment above.

{{< answer >}}
The unit disk has area $\pi$ and the square has area $4$, giving an expected hit rate of $\pi/4\approx 0.7854$.
{{< /answer >}}
{{< /exercise >}}

See the [derivation in the original Chinese note]({{< relref path="/posts/gaussian-integral-to-euclidean-ball" lang="zh" >}}).
