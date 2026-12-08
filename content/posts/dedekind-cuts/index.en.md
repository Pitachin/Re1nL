---
title: "What Does a Dedekind Cut Actually Cut?"
date: 2026-12-05
draft: false
categories: ["Analysis"]
tags: ["Mathematical Analysis", "Real Numbers", "Analysis"]
cover: posts/dedekind-cuts/cover.png
---

The reason why we learn Dedekind cut is because we want to construct real number. Let's start from the definition

<!--more-->

### Dedekind Cuts

A Dedekind cut is a subset ${}A \subseteq \mathbb{Q}{}$ s.t.

(1). ${}A \neq \mathbb{Q}{}$, ${}A \neq \emptyset{}$\
(2). If ${}\alpha \in A{}$ and ${}\beta \in \mathbb{Q},\ \beta < \alpha{}$, then ${}\beta \in A{}$\
(3). ${}A{}$ has no largest element

> 1. ${}\sup A \in \mathbb{Q}{}$. e.g. ${}A = \{ \alpha \in \mathbb{Q} : \alpha < 2 \}{}$. But ${}\sup A{}$ is not in ${}A{}$.
> 2. ${}A{}$ has no supremum in ${}\mathbb{Q}{}$. e.g. ${}A = \{ \alpha \in \mathbb{Q} : \alpha \le 0 \text{ or } \alpha^{2} < 2 \}{}$. We need the negative rationals as well, since the cut is closed downward.

### Constructing the Real number
Now consider the following,
$$
\mathcal{F} = \{ A \subseteq \mathbb{Q} : A\text{ is a Dedekind cut} \}
$$
Define:

1. ${}A < B \iff A \subsetneq B{}$. For ${}A \le B{}$, use ${}A \subseteq B{}$.
2. ${}A + B = \{ \alpha + \beta \in \mathbb{Q} : \alpha \in A, \beta \in B \}{}$
3. ${}\hat{0} = \{ \alpha \in \mathbb{Q} : \alpha < 0 \}{}$
4. ${}-A = \{ \alpha  \in \mathbb{Q} : \exists s \in \mathbb{Q}, s> 0, s.t. -\alpha -s \notin A   \}{}$
5. If ${}A, B > \hat{0}{}$ then define,
$$
A \cdot B = \left\{  q \in \mathbb{Q} : q \le 0\text{ or }q < \alpha \cdot\beta \text{ for some } \alpha \in A, \beta \in B  \text{  w/  }\alpha, \beta>0  \right\}
$$
6. If ${}A > \hat{0}{}$, then define
$$
A ^{-1} = \{ q \in \mathbb{Q} : q \le 0  \}  \cup \left\{  q \in \mathbb{Q} : q < \frac{1}{c}  \text{ for some } c \in \mathbb{Q},\ c > 0,\ c \notin A \right\}
$$
7. ${}\hat{1} = \{ q \in \mathbb{Q} : q < 1 \}{}$

For a zero factor the product is ${}\hat{0}{}$. For negative factors, use the usual sign rules on the positive cuts. For example, if ${}A > \hat{0}{}$ and ${}B < \hat{0}{}$, then ${}AB = -(A(-B)){}$. If both are negative, ${}AB = (-A)(-B){}$. If ${}A < \hat{0}{}$, set ${}A^{-1} = -((-A)^{-1}){}$.

Theorem
${}(\mathcal{F}, <, +, \cdot){}$ is an ordered field.

For the additive inverse, let ${}r \in \mathbb{Q}{}$ and consider the cuts at ${}r{}$ and ${}-r{}$.

$$
A = \{ q \in \mathbb{Q}: q< r \} \quad B = \{ q \in \mathbb{Q} : q < -r \}
$$

Then clearly,
$$
A + B = \{ a + b : a,b \in \mathbb{Q},\ a<r,\ b<-r \} = \{ q \in \mathbb{Q} : q < 0 \}
$$

For the reverse inclusion, take ${}q < 0{}$ and write ${}q = (r+q/2)+(-r+q/2){}$. Each term is in the corresponding cut.
### Completeness of real numbers

Suppose

$$
\mathcal{A} = \{ \mathcal{D}_{\alpha} : \mathcal{D}_{\alpha} \text{ is a Dedekind Cut} \}
$$
which is non-empty

We assume that ${}\mathcal{A}{}$ is bounded above.

Now we want to show that
$$
\sup \mathcal{A} = \bigcup_{\alpha} \mathcal{D}_{\alpha}
$$
Now we need to show that ${}\bigcup_{\alpha} \mathcal{D}_{\alpha}{}$ is a Dedekind Cut.

1. Since ${}\mathcal{A} \neq \emptyset{}$, then there is a ${}\mathcal{D}_{\alpha} \neq \emptyset{}$, ${}\bigcup_{\alpha} \mathcal{D}_{\alpha} \ne \emptyset{}$. Also, since ${}\mathcal{A}{}$ is bounded above, then we have a Dedekind cut ${}B{}$ s.t ${}\mathcal{D}_{\alpha} \subseteq B{}$ for every ${}\mathcal{D}_{\alpha} \in \mathcal{A}{}$. Thus, ${}\bigcup_{\alpha} \mathcal{D}_{\alpha} \subseteq B \neq \mathbb{Q} {}$. Then ${}\bigcup_{\alpha} \mathcal{D}_{\alpha} \neq \mathbb{Q}{}$
2. Let ${}r < a{}$ for some ${}a \in  \bigcup_{\alpha} \mathcal{D}_{\alpha} {}$, then ${}a \in \mathcal{D}_{\hat{\alpha}} {}$ for some ${}\hat{\alpha}{}$ since ${}\mathcal{D}_{\hat{\alpha}}{}$ is a Dedekind cut, then ${}r \in \mathcal{D}_{\hat{\alpha}}{}$, consequently, ${}r \in \bigcup_{\alpha} \mathcal{D}_{\alpha}{}$
3. Since ${}a \in \bigcup_{\alpha} \mathcal{D}_{\alpha}{}$, then ${}a \in \mathcal{D}_{\hat{\alpha}} {}$ for some ${}\hat{\alpha}{}$. Since ${}\mathcal{D}_{\hat{\alpha}}{}$ has no largest element, we can find some ${}r > a{}$ s.t. ${}r \in \mathcal{D}_{\hat{\alpha}} {}$. Consequently, ${}r \in \bigcup_{\alpha} \mathcal{D}_{\alpha}{}$

Thus, ${} \bigcup_{\alpha} \mathcal{D}_{\alpha}{}$ is a Dedekind Cut （__Now it would be a valid real number__）

1. ${}\bigcup_{\alpha} \mathcal{D}_{\alpha}{}$ is an upper bound

Since ${} \mathcal{D} _{\alpha}\subseteq \bigcup_{\alpha} \mathcal{D}_{\alpha}{}$, for every ${}\alpha{}$, then clearly, it is an upper bound

2. ${}\bigcup_{\alpha} \mathcal{D}_{\alpha}{}$ is the least

Suppose for every upper bound ${}C{}$, we have ${}\mathcal{D}_{\alpha} \subseteq C{}$, then taking the union both sides we obtain

$$
\bigcup_{\alpha} \mathcal{D}_{\alpha} \subseteq C
$$
Thus, it is the least.

Now we are done.

---
### Exercise

{{< exercise title="1" id="exercise-1" >}}

Suppose ${}A = \{ q < r: q \in \mathbb{Q} \}{}$ for some ${}r \in \mathbb{Q}{}$, show that
$$
-A = \{ q < -r : q \in \mathbb{Q} \}
$$

{{< answer >}}

Let ${}B = \{ q < -r : q \in \mathbb{Q}  \}{}$, then we want to show ${}B = -A{}$


1. ${}- A \subseteq B{}$

Take ${}q \in -A{}$, then by the definition of ${}-A{}$, ${}\exists s > 0{}$, s.t. ${}-q - s \notin A \implies - q -s  \ge r{}$. Moving the terms around, then we get ${}q + s \le -r{}$. (note: Recall that ${}s > 0{}$, when you add a number that is bigger than zero so as to merely achieve the equality of ${}-r{}$. Then when ${}s{}$ is removed, you can never achieve that) Thus, ${}q < -r \implies q \in B{}$

2. ${}B \subseteq - A{}$

Take ${}q \in  B{}$. Then ${}q < -r{}$. Then there exists some ${}s > 0{}$, s.t. ${}q + s < - r{}$. It follows that ${}-q -s > r \implies -q -s \notin A{}$ Thus, ${}q \in - A{}$

Thus, ${}-A = B{}$, and we are done.

{{< /answer >}}
{{< /exercise >}}

{{< exercise title="2" id="exercise-2" >}}

For any ${}\alpha \in \mathbb{R}{}$, show that
$$
\alpha_{2} \cdot \alpha = \{ 2q : q \in \alpha \}
$$
where ${}\alpha _{2} = \{ q \in \mathbb{Q} : q < 2 \}{}$

{{< answer >}}

First suppose ${}\alpha > \hat{0}{}$. Recall that
$$
\alpha_{2} \cdot \alpha = \{q \in \mathbb{Q} : q \le 0 \text{ or } q < r \cdot s \text{ for some } 0 < s \in \alpha,\ 0 < r \in \alpha_{2}\}
$$
Temporarily set ${}A = \alpha_{2} \alpha{}$ and ${}B = \{ 2q : q \in \alpha \}{}$

1. ${}A \subseteq B {}$

If ${}q \le 0{}$, then ${}q/2 \in \alpha{}$ since ${}\alpha > \hat{0}{}$, so ${}q \in B{}$.
If ${}q > 0{}$, then ${}q < r \cdot s{}$ for some ${}0 < r \in \alpha_2{}$ and ${}0 < s \in \alpha{}$. Now we actually wanna convert it into some form like ${}2 \cdot s{}$. So how should we do?

Focusing on ${}2{}$, we have ${}r \in \alpha_{2}{}$, so ${}r < 2{}$. Since ${}\alpha{}$ is a Dedekind cut, it is natural to think about using either "no largest element" or "closed downward". Here we have ${}q < rs < 2s{}$, so we should use "closed downward".

Since ${}q/2 < s{}$ and ${}s \in \alpha{}$, we have ${}q/2 \in \alpha{}$. Then ${}q = 2(q/2) \in B{}$. Thus, we have shown that ${}A \subseteq B{}$.

2. ${}B \subseteq A{}$
Take ${}x = 2q{}$,
if ${}q \le 0{}$, then it is trivial.
Now we consider the case when ${}q > 0{}$
Since ${}\alpha{}$ has no largest element, take ${}s \in \alpha{}$ with ${}s > q{}$. Now
$$
0 < 2q < 2s \implies 0 < \frac{2q}{s} < 2
$$
The reason we divide by ${}s{}$ is that we want to find something in ${}\alpha_2{}$. But if we use ${}2q/s{}$ itself, we only get equality. So pick a rational ${}r{}$ with ${}2q/s < r < 2{}$. Then ${}r \in \alpha_2{}$ and ${}2q < rs{}$. Thus ${}x \in A{}$.

If ${}\alpha = \hat{0}{}$, both sides are ${}\hat{0}{}$. If ${}\alpha < \hat{0}{}$, set ${}\beta = -\alpha{}$ and use the positive case on ${}\beta{}$. Here we need ${}-\{2q:q\in\beta\} = \{2q:q\in-\beta\}{}$. By the definition of the negative of a cut, ${}x{}$ is in the left side if and only if ${}-x/2-s/2 \notin \beta{}$ for some positive rational ${}s{}$. Since ${}s/2{}$ can be any positive rational, this says exactly that ${}x/2 \in -\beta{}$.

{{< /answer >}}
{{< /exercise >}}

{{< exercise title="3" id="exercise-3" >}}

Prove directly from the definition that for every ${}\alpha > \hat{0}{}$
$$
\alpha + \alpha = \alpha_{2} \cdot \alpha
$$
where ${}\alpha _{2} = \{ q \in \mathbb{Q} : q < 2 \}{}$ is the cut corresponding to the rational number ${}2{}$

{{< answer >}}

Let ${}x = a+b{}$ with ${}a,b \in \alpha{}$. Then ${}x/2 \le \max(a,b){}$, so ${}x/2 \in \alpha{}$. If ${}x \le 0{}$, it is already in the product. If ${}x > 0{}$, take ${}s \in \alpha{}$ with ${}s > x/2{}$. We can now choose a rational ${}r{}$ with ${}x/s < r < 2{}$, just as in the last exercise. Then ${}x < rs{}$, so ${}x \in \alpha_2 \cdot \alpha{}$.

For the other direction, take ${}x \in \alpha_2 \cdot \alpha{}$. If ${}x \le 0{}$, then ${}x/2 \in \alpha{}$. If ${}x > 0{}$, we have ${}x < rs < 2s{}$ for some ${}0 < r \in \alpha_2{}$ and ${}0 < s \in \alpha{}$. Again ${}x/2 \in \alpha{}$. Then ${}x = x/2+x/2 \in \alpha+\alpha{}$.

{{< /answer >}}
{{< /exercise >}}
