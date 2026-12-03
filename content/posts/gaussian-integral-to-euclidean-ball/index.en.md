---
title: "From the Gaussian Integral to High-Dimensional Geometry: The Volume of an n-Dimensional Euclidean Ball"
date: 2026-11-07
draft: false
cover: posts/gaussian-integral-to-euclidean-ball/snow.png
banner: rgb(43, 13, 24)
categories: ["Machine Learning"]
tags: ["High-Dimensional Geometry", "Gaussian Integral", "Gamma Function", "Measure Theory", "Curse of Dimensionality", "Machine Learning"]
aliases: ["/en/posts/gaussian-integral-to-euclidean-ball/"]
---

![冬天快到了 www 期待下雪](snow.png)


---
> Preface: While exploring CSC311, the machine learning course at my university, I came across an interesting phenomenon. In KNN, we compute the Euclidean distance between a test sample and the training samples, find its nearest neighbours, and use their labels to make a prediction. However, under some common distributional assumptions, distances concentrate as the dimension increases, and their relative differences become smaller. This is one manifestation of the Curse of Dimensionality: our familiar low-dimensional intuition about “near” and “far” may become less useful in high dimensions...
---

Let us begin with a simple geometric problem. Inside the unit hypercube $[0, 1]^n \subseteq \mathbb{R}^n$, we want every point $x$ to have a training sample within distance $\varepsilon > 0$. How many training points do we need to guarantee this?

Draw a Euclidean ball of radius $\varepsilon$ around each training point. Our requirement is equivalent to having these balls cover the entire unit hypercube. The number of points required naturally depends on the volume of each ball, which brings us to the geometric quantity we want to calculate: the volume of an $n$-dimensional Euclidean ball of radius $r$.

Write $v_n$ for the volume of the $n$-dimensional unit ball. A ball of radius $\varepsilon$ then has volume $v_n \varepsilon^n$. If $N$ such balls cover the unit hypercube, subadditivity of volume gives
\[
1\leq Nv_n\varepsilon^n\Longleftrightarrow N\geq\frac{1}{v_n\varepsilon^n}.
\]
Notice that this is only a necessary condition. We have counted the entire volume of every ball, including overlaps and portions extending beyond the hypercube, neither of which provides additional coverage. Even with this generous accounting, for fixed $n$, the lower bound grows like $\varepsilon^{-n}$: halving the covering radius multiplies it by $2^n$. In twenty dimensions, that is a factor of over a million. A bit unreasonable, if you ask me (x

Now let us calculate $v_n$. First, fix the notation. In $\mathbb{R}^n$, define
\[
\|x\|_2=\left(\sum_{i=1}^n x_i^2\right)^{1/2},\qquad B_n(r)=\{x\in\mathbb{R}^n:\|x\|_2\leq r\}.
\]
Here $B_n(r)$ is the closed ball centred at the origin with radius $r > 0$. In one dimension, it is an interval; in two dimensions, a disk; in three dimensions, the usual solid ball. For higher dimensions, we simply keep the same definition. We can spare our spatial imagination for now (x

Let $\lambda_n$ denote $n$-dimensional Lebesgue measure, and define
\[
V_n(r)=\lambda_n(B_n(r))=\int_{B_n(r)}1\,dx,\qquad v_n=V_n(1).
\]
This puts length, area, and volume into a common framework. Since $B_n(r) = rB_n(1)$, the scaling property of Lebesgue measure,
\[
\lambda_n(rA)=r^n\lambda_n(A),
\]
gives
\[
V_n(r)=v_nr^n.
\]
The dependence on the radius is now settled. All that remains is the dimension-dependent constant $v_n$. We will use a classic trick: find an integral that can be evaluated both coordinate by coordinate and by grouping points according to their distance from the origin. The Gaussian integral has exactly these two structures. Set
\[
I_n=\int_{\mathbb{R}^n}e^{-\|x\|_2^2}\,dx.
\]
Since $|x|_2^2 = x_1^2 + \cdots + x_n^2$, the exponential of this sum factors into a product. The integrand is nonnegative, so Tonelli’s theorem gives
\[
I_n=\prod_{i=1}^n\int_{-\infty}^{\infty}e^{-x_i^2}\,dx_i=I_1^n.
\]
Let us first establish the one-dimensional result. The function $e^{-x^2}$ has no elementary antiderivative, but squaring its integral allows us to use polar coordinates in $\mathbb{R}^2$. Set $x = r\cos\theta$ and $y = r\sin\theta$. The absolute value of the Jacobian determinant is $r$, so
\[
\begin{aligned}
I_1^2&=\iint_{\mathbb{R}^2}e^{-(x^2+y^2)}\,dx\,dy\\
&=\int_0^{2\pi}\int_0^\infty e^{-r^2}r\,dr\,d\theta\\
&=2\pi\int_0^\infty re^{-r^2}\,dr=\pi.
\end{aligned}
\]
Since $I_1 > 0$, we obtain $I_1 = \sqrt{\pi}$, and therefore
\[
I_n=\pi^{n/2}.
\]
On the other hand, $e^{-|x|_2^2}$ is constant on each sphere centred at the origin, so we can also integrate by dividing the space into spherical shells. We need to account for the volume of each layer. The quantity $dr$ records only its thickness; shells with the same thickness can have different volumes depending on their radii.

More precisely, for $0 \leq a < b$, the shell between radii $a$ and $b$ has volume
\[
\begin{aligned}
\lambda_n\{x:a<\|x\|_2\leq b\}&=V_n(b)-V_n(a)\\
&=v_n(b^n-a^n)=\int_a^b nv_nr^{n-1}\,dr.
\end{aligned}
\]
This gives the density $nv_nr^{n-1}$ when integrating with respect to the radius, often written as $dV_n(r) = nv_nr^{n-1},dr$. In three dimensions, this is exactly $4\pi r^2,dr$: the familiar “surface area times thickness.” Hence,
\[
I_n=\int_0^\infty e^{-r^2}\,dV_n(r)=nv_n\int_0^\infty r^{n-1}e^{-r^2}\,dr.
\]
The first expression can be understood rigorously as a Lebesgue–Stieltjes integral with respect to $V_n$. Substituting $t = r^2$ and using $r^{n-1},dr = \frac{1}{2}t^{n/2-1},dt$, we obtain
\[
I_n=\frac{nv_n}{2}\int_0^\infty t^{n/2-1}e^{-t}\,dt.
\]
The remaining integral is precisely a Gamma function. Recall its definition and the recurrence relation obtained by integration by parts:
\[
\Gamma(s)=\int_0^\infty t^{s-1}e^{-t}\,dt,\qquad \Gamma(s+1)=s\Gamma(s),\qquad s>0.
\]
Since $\Gamma(1) = 1$, we have $\Gamma(m + 1) = m!$ for every nonnegative integer $m$, so the Gamma function extends the factorial to noninteger arguments. Taking $s = n/2$ gives
\[
I_n=\frac{nv_n}{2}\Gamma\left(\frac{n}{2}\right)=v_n\Gamma\left(\frac{n}{2}+1\right).
\]
Comparing this with the coordinate-wise calculation $I_n = \pi^{n/2}$ determines the volume of the unit ball:
\[
v_n=\frac{\pi^{n/2}}{\Gamma\left(\frac{n}{2}+1\right)}.
\]
Consequently, the volume of an $n$-dimensional Euclidean ball of radius $r$ is
\[
V_n(r)=\frac{\pi^{n/2}}{\Gamma\left(\frac{n}{2}+1\right)}r^n.
\]
The key to the calculation is that the same Gaussian has both a product structure and radial symmetry. The first lets us evaluate the integral; the second brings in the unknown constant $v_n$. Equating the two expressions determines the geometric constant.

Let us fix $r = 1$ and substitute a few dimensions to see what the formula gives:
\[
\begin{array}{ccc}
n & v_n & \text{Approx.}\\
1 & 2 & 2.0000\\
2 & \pi & 3.1416\\
3 & \frac{4\pi}{3} & 4.1888\\
4 & \frac{\pi^2}{2} & 4.9348\\
5 & \frac{8\pi^2}{15} & 5.2638\\
6 & \frac{\pi^3}{6} & 5.1677\\
7 & \frac{16\pi^3}{105} & 4.7248\\
8 & \frac{\pi^4}{24} & 4.0587\\
10 & \frac{\pi^5}{120} & 2.5502\\
20 & \frac{\pi^{10}}{10!} & 2.5807\times10^{-2}\\
50 & \frac{\pi^{25}}{25!} & 1.7302\times10^{-13}\\
100 & \frac{\pi^{50}}{50!} & 2.3682\times10^{-40}
\end{array}
\]
The first three rows recover the familiar length of an interval, area of a disk, and volume of a solid ball. More interesting is how the values change. They increase from dimension one through five, but the six-dimensional unit ball already has a smaller volume than the five-dimensional one. By fifty and one hundred dimensions, the numbers become almost absurdly small. Remember that the radius has remained fixed at $1$ throughout!

We can examine this behaviour using the recurrence relation for the Gamma function:
\[
\frac{v_{n+2}}{v_n}=\frac{2\pi}{n+2}.
\]
For sufficiently large $n$, increasing the dimension by two reduces the volume. Since the factor $2\pi/(n + 2)$ itself tends to zero, considering the odd- and even-dimensional subsequences separately also gives $v_n \to 0$. With the radius fixed, increasing the dimension does not make the volume grow indefinitely.

Returning to the original covering problem, we now have the explicit lower bound
\[
N\geq\frac{\Gamma\left(\frac{n}{2}+1\right)}{\pi^{n/2}\varepsilon^n}.
\]
That is where we will leave things for now.

Thanks for reading Pitachin! Subscribe for free to receive new posts and support my work.