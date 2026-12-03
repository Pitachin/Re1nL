---
title: "Proving the Mean Value Theorem with Rolle’s Theorem (test)"
date: 2026-12-02T00:00:00-05:00
categories: ["Analysis"]
cover: images/banner.webp
banner: rgb(43, 13, 24)
description: "An auxiliary function with equal values at the endpoints lets us apply Rolle’s theorem."
tags: ["Mathematical Analysis", "Calculus"]
aliases: ["/en/posts/mean-value-theorem/"]
---

Draw a secant line through two points on a curve. If the function is continuous on the interval between them and differentiable in its interior, the Mean Value Theorem guarantees that some tangent between the two points is parallel to the secant.

<!--more-->

## Theorem

Let $a<b$, and suppose $f$ is continuous on $[a,b]$ and differentiable on $(a,b)$. Then there is a point $c\in(a,b)$ such that

$$
f'(c)=\frac{f(b)-f(a)}{b-a}.
$$

The left side is the instantaneous rate of change at $c$. The right side is the average rate of change of $f$ over $[a,b]$.

## Proof

Write the slope of the secant as $m=\frac{f(b)-f(a)}{b-a}$. Subtract the value of the secant line from $f(x)$ to define the auxiliary function

$$
g(x)=f(x)-\bigl(f(a)+m(x-a)\bigr).
$$

The secant passes through both endpoint values, so $g(a)=g(b)=0$. Since $g$ is continuous on $[a,b]$ and differentiable on $(a,b)$, Rolle’s theorem gives a point $c\in(a,b)$ where $g'(c)=0$. Therefore,

$$
\begin{aligned}
0 &= g'(c) \\
  &= f'(c)-m, \\
f'(c) &= \frac{f(b)-f(a)}{b-a}.
\end{aligned}
$$

## Example

Take $f(x)=x^2$ on $[1,3]$. The secant has slope $\frac{9-1}{3-1}=4$.
Since $f'(x)=2x$, the tangent at $c=2$ also has slope $4$.
