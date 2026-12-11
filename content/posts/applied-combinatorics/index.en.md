---
title: "Introduction to Combinatorics"
search_title: "MAT344 Notes – Introduction to Combinatorics"
featured_label: "MAT344 Notes"
description: "University of Toronto MAT344 study notes on counting, induction, graph theory, generating functions, and recurrences, with worked examples and exercises."
date: 2026-12-08
lastmod: 2026-12-11
draft: false
categories: ["Combinatorics"]
tags: ["MAT344", "Counting", "Induction", "Pigeonhole Principle", "Graph Theory", "Inclusion-Exclusion", "Generating Function", "Recurrence"]
cover: posts/applied-combinatorics/cover.jpeg
toc: true
---

Remember permutations and combinations from high school? I was fine with the formulas. Deciding what to count took longer (x

<!--more-->

I used to think combinatorics was mostly about counting. I had underestimated how much work it takes to count every case exactly once. And sometimes the question is whether something has to happen at all. In the handshake problem below, can we say anything about the numbers of hands people shook without knowing who shook hands with whom?

The second time I do a problem, I usually have a better idea of where to start. What I find useful is going back to see which part of the solution made it work. A binomial identity makes a lot more sense to me once I can point to what both sides count. 

These are my notes from MAT344 at the University of Toronto. I'll start with the basic counting rules, since we'll keep using them in the examples. [MAT344H1 course listing](https://artsci.calendar.utoronto.ca/course/mat344h1)

Some proof diagrams come from the course handouts.

- [Counting](#2-counting)
- [Recursion and induction](#3-recursion-and-induction)
- [The pigeonhole principle](#41-the-pigeonhole-principle)
- [Graphs](#5-graphs)
- [Inclusion–exclusion](#7-inclusionexclusion)
- [Generating functions](#8-generating-functions)
- [Recurrence equations](#9-recurrence-equations)

## Counting {#2-counting}

### Strings

A string over ${}X{}$ of length ${}n{}$ is a function ${}S:[n]\to X{}$, with ${}[n]=\{1,\ldots,n\}{}$. Write ${}S=x_1\cdots x_n{}$, where ${}x_i=S(i){}$. Order matters. For example, `https` is the string ${}(h,t,t,p,s){}$, and `thpst` is different. The strings `abracadabra`, `235711`, and `MAT344` have lengths 11, 6, and 6.

A binary string uses ${}\{0,1\}{}$, like ${}101101{}$ or ${}0000001{}$. In general, there are ${}|X|^n{}$ strings of length ${}n{}$ over a finite alphabet ${}X{}$. At each step, append one of ${}|X|{}$ characters to a shorter string. Starting with the single empty string gives the count by induction. In particular the eight length-three binary strings are `000, 001, 010, 011, 100, 101, 110, 111`.

**Ontario plates.** For a plate of the form `ABCD 123`, the count is ${}26^4\cdot 10^3{}$ since the four letters and three digits can be chosen independently.

### Permutations

A permutation of ${}X{}$ of length ${}n{}$ is a string with distinct characters. Over ${}\{a,b,c,d\}{}$, `abc`, `ab`, and `a` qualify. The strings `aa`, `aba`, and `bcb` do not.

If ${}|X|=m{}$ and ${}0\le n\le m{}$, the number is
$$
P(m,n)=m(m-1)\cdots(m-n+1)=\frac{m!}{(m-n)!}
$$
Here ${}m!=m(m-1)\cdots1{}$ and ${}0!=1{}$. Each choice removes one option for the next slot. For instance, ${}P(26,5)=26\cdot25\cdot24\cdot23\cdot22{}$ and ${}P(11,6)=11!/5!{}$. Setting ${}m=n{}$ gives the ${}m!{}$ orderings of the entire set.

**Plates again.** With no repeated letter or digit, there are ${}P(26,4)P(10,3){}$ plates. If at least one of the two blocks must be repetition-free, subtract plates where both blocks have a repeat:
$$
26^4\cdot 10^3-\bigl(26^4-P(26,4)\bigr)
                 \bigl(10^3-P(10,3)\bigr)
$$

**Four people, seven chairs.** Number the chairs first. There are ${}P(7,4){}$ placements. Each circular placement has seven distinct rotations on numbered chairs, since the position of any one person determines the rotation. The count up to rotation is ${}P(7,4)/7=120{}$.

**TORONTONIAN.** Temporarily label the two T's, three O's, and three N's. There are ${}11!{}$ labelled arrangements. Removing the labels identifies ${}2!3!3!{}$ arrangements for each word, giving ${}11!/(2!3!3!){}$.

{{< exercise title="TORONTONIAN without adjacent vowels" id="torontonian-vowels" >}}

How many arrangements have no two consecutive vowels?

{{< answer >}}

Arrange the six consonants first, in ${}6!/(2!3!){}$ ways. Pick five of the seven gaps, including the ends. Put one vowel in each chosen gap, in ${}5!/3!{}$ orders:
$$
\frac{6!}{2!3!}\binom75\frac{5!}{3!}=25200
$$

{{< /answer >}}
{{< /exercise >}}

### Combinations

A combination of size ${}k{}$ is a ${}k{}$-element subset. For example, the 3-subsets of ${}[5]{}$ are ${}123,124,125,134,135,145,234,235,245,345{}$, where the digits stand for the elements. A single subset accounts for ${}k!{}$ orderings, so
$$
\binom nk=\frac{P(n,k)}{k!}=\frac{n!}{k!(n-k)!}
$$
Taking the complement shows ${}\binom nk=\binom n{n-k}{}$. Choosing what to leave out gives the same count.

### Double counting

**Two sums.** A staircase with rows of sizes ${}1,\ldots,n{}$ and its rotated copy fill an ${}n\times(n+1){}$ rectangle. In an ${}n\times n{}$ square, successive L-shaped layers add ${}1,3,\ldots,2n-1{}$ cells. Hence
$$
1+2+\cdots+n=\frac{n(n+1)}2,\qquad
1+3+\cdots+(2n-1)=n^2
$$

![A triangular staircase paired with its rotated copy fills a rectangle. Nested L-shaped layers fill a square.](double-counting.png)

**Pascal's identity.** Split the ${}k{}$-subsets of ${}[n]{}$ according to whether they contain ${}n{}$:
$$
\binom nk=\binom{n-1}{k-1}+\binom{n-1}k
$$

**Count binary strings by their ones.** The count is ${}2^n{}$, and for exactly ${}k{}$ ones we choose their positions in ${}\binom nk{}$ ways. Thus ${}\sum_{k=0}^n\binom nk=2^n{}$.

{{< exercise title="Mark one element" id="marked-subset" >}}

Give a combinatorial proof that ${}\sum_{k=0}^n k\binom nk=n2^{n-1}{}$.

{{< answer >}}

Count pairs ${}(S,s){}$ with ${}s\in S\subseteq[n]{}$. Either choose ${}S{}$ of size ${}k{}$ and mark ${}s{}$, or choose ${}s{}$ first and then any subset of the remaining ${}n-1{}$ elements.

{{< /answer >}}
{{< /exercise >}}

**Choose from two halves.** An ${}n{}$-subset of ${}[2n]{}$ has ${}k{}$ odd elements and ${}n-k{}$ even ones. So
$$
\binom{2n}{n}
=\sum_{k=0}^n\binom nk\binom n{n-k}
=\sum_{k=0}^n\binom nk^2
$$

{{< exercise title="Mark an element in the first half" id="marked-half" >}}

Prove ${}\sum_{k=0}^n k\binom nk^2=n\binom{2n-1}{n-1}{}$.

{{< answer >}}

Count the ${}n{}$-subsets of ${}[2n]{}$ with one marked odd element. If there are ${}k{}$ odds in the subset, there are ${}k{}$ ways to mark one. Or choose the marked odd first and fill the other ${}n-1{}$ places from the remaining ${}2n-1{}$ elements.

{{< /answer >}}
{{< /exercise >}}

### Stars and bars

The following are the same count: distribute ${}s{}$ identical objects among ${}r{}$ people, choose ${}s{}$ items from ${}r{}$ types with repetition, or solve ${}x_1+\cdots+x_r=s{}$ in nonnegative integers. Choose ${}r-1{}$ bar positions among ${}s+r-1{}$ slots. Adjacent bars or bars at the ends give an empty group. The answer is ${}\binom{s+r-1}{r-1}{}$.

![Seven dots split by two bars. The groups have 2, 4, and 1 dots.](stars-and-bars.png)

Seven apples among three people gives ${}\binom92=36{}$. That's also the number of length-nine binary strings with two ones, or the number of ways to buy seven hats of three types.

- **At least one apple each.** Put the two bars into distinct interior gaps, giving ${}\binom62=15{}$. Equivalently hand out one apple each, then split the remaining four into three groups.
- **Ten apples, with at least two for Alice and one for Bob.** Give them their minimums first. Seven apples remain, giving ${}\binom92=36{}$.
- **Eight hats of four types, at most two of type four.** Count all ${}\binom{11}3{}$ choices, then subtract the ${}\binom83{}$ where type four gets at least three. The latter count comes from setting aside those three hats.
- **Four variables with sum at most 356.** Add ${}x_5=356-(x_1+x_2+x_3+x_4){}$. Now there are five nonnegative variables with sum 356. The answer is ${}\binom{360}{4}{}$.

### Lattice paths

Use unit steps right or up. From ${}(0,0){}$ to ${}(m,n){}$, choose the positions of the ${}n{}$ up steps, giving ${}\binom{m+n}n{}$.

- To reach ${}(11,11){}$ through ${}(4,5){}$, count each leg independently. The answer is ${}\binom94\binom{13}6{}$.
- To require ${}(4,5){}$ and avoid ${}(7,7){}$, subtract paths through both points. The answer is ${}\binom94\binom{13}6-\binom94\binom52\binom84{}$.

To stay on or below ${}y=x{}$ on the way to ${}(n,n){}$, count all paths and subtract the ones that go above. Take a bad path and stop the first time there is one more up step than right steps. Keep that prefix and swap all subsequent right and up steps. The new path ends at ${}(n-1,n+1){}$.

![Keep the path through its first step above the diagonal. Swapping the rest changes the endpoint from (4,4) to (3,5).](path-reflection.png)

Every path to ${}(n-1,n+1){}$ must go above the diagonal. Swapping again after its first crossing recovers the original. Thus the number of paths on or below the diagonal is
$$
C_n=\binom{2n}{n}-\binom{2n}{n+1}
=\frac1{n+1}\binom{2n}{n}
$$
These are the Catalan numbers. They turn up again when we [count binary trees](#a-nonlinear-recurrence-for-binary-trees).

### The binomial theorem

In ${}(x+y)^n{}$, choose which ${}k{}$ factors supply ${}y{}$ and let the rest supply ${}x{}$:
$$
(x+y)^n=\sum_{k=0}^n\binom nk x^{n-k}y^k
$$
For instance, the coefficient of ${}x^2y^3{}$ in ${}(x-2y)^5{}$ is ${}\binom53(-2)^3=-80{}$. Setting ${}x=y=1{}$ gives ${}\sum_k\binom nk=2^n{}$ again.

{{< exercise title="The marked-subset identity by algebra" id="marked-subset-algebra" >}}

Use the binomial theorem to prove ${}\sum_{k=0}^n k\binom nk=n2^{n-1}{}$.

{{< answer >}}

Differentiate ${}(1+x)^n=\sum_{k=0}^n\binom nk x^k{}$ and set ${}x=1{}$.

{{< /answer >}}
{{< /exercise >}}

### Multinomial coefficients

With 3 red and 5 blue dots in 8 positions, the count is ${}\binom83=8!/(3!5!){}$. With 8 red, 5 blue, and 3 green in 16 positions, it is ${}16!/(8!5!3!){}$.

More generally, partition ${}n{}$ distinct positions into ordered groups ${}A_1,\ldots,A_r{}$ of sizes ${}k_1,\ldots,k_r{}$. Choose each group from the remaining positions. The factorials from the successive binomial coefficients cancel, leaving
$$
\binom{n}{k_1,\ldots,k_r}=\frac{n!}{k_1!\cdots k_r!}
\qquad(k_1+\cdots+k_r=n)
$$
When multiplying ${}n{}$ copies of ${}x_1+\cdots+x_r{}$, the group ${}A_i{}$ specifies which factors supply ${}x_i{}$. This gives the multinomial theorem:
$$
(x_1+\cdots+x_r)^n
=\sum_{k_1+\cdots+k_r=n}\binom n{k_1,\ldots,k_r}
 x_1^{k_1}\cdots x_r^{k_r}
$$
The coefficient of ${}x^9y^3z^5{}$ in ${}(2x+y-5z)^{17}{}$ is ${}\binom{17}{9,3,5}2^9(-5)^5{}$.

{{< exercise title="Three terms can contribute to one monomial" id="multinomial-coefficient" >}}

Find the coefficient of ${}x^8y^4{}$ in ${}(2xy-x^2+y^2)^6{}$.

{{< answer >}}

If ${}(a,b,c){}$ counts the choices of ${}2xy,-x^2,y^2{}$, then ${}a+2b=8{}$ and ${}a+2c=4{}$. The possibilities are ${}(0,4,2),(2,3,1),(4,2,0){}$. Their contributions are ${}15,-240,240{}$. The coefficient is 15.

{{< /answer >}}
{{< /exercise >}}

## Recursion and induction {#3-recursion-and-induction}

### Recursive definitions

A recurrence defines an object using earlier ones. The initial values matter just as much as the rule. For Fibonacci,
$$
F_1=F_2=1,\qquad F_n=F_{n-1}+F_{n-2}\quad(n\ge3)
$$
The first terms are ${}1,1,2,3,5,8,13{}$. Likewise ${}1!=1{}$ and ${}n!=n(n-1)!{}$ for ${}n\ge2{}$. For Pascal's triangle the outer terms are 1 and each inner term is the sum of the two immediately above it, by Pascal's identity:
$$
\begin{array}{ccccccccc}
&&&&1\\
&&&1&&1\\
&&1&&2&&1\\
&1&&3&&3&&1\\
1&&4&&6&&4&&1
\end{array}
$$

**Dominoes.** Tile a ${}2\times n{}$ rectangle. At the left edge there is either one vertical domino or a pair of horizontal ones. After removing that piece, there are ${}D_{n-1}{}$ or ${}D_{n-2}{}$ ways to finish. Thus ${}D_n=D_{n-1}+D_{n-2}{}$. There is one empty tiling and one tiling of a single column, so ${}D_0=D_1=1{}$, ${}D_2=2{}$, and ${}D_n=F_{n+1}{}$.

### Induction

Ordinary induction proves ${}P(1){}$ and then ${}P(k)\Rightarrow P(k+1){}$ for every ${}k\ge1{}$.

- **Sum of odd numbers.** The first odd number is 1. If the first ${}k{}$ odd numbers sum to ${}k^2{}$, add ${}2k+1{}$ to get ${}(k+1)^2{}$.
- **Geometric sum.** For ${}x\ne1{}$, the claim is ${}\sum_{i=0}^n x^i=(x^{n+1}-1)/(x-1){}$. For ${}n=1{}$, factor ${}x^2-1{}$. In the induction step add ${}x^{k+1}{}$, which changes the numerator from ${}x^{k+1}-1{}$ to ${}x^{k+2}-1{}$.

{{< exercise title="Products over nonempty subsets" id="subset-products" >}}

Let ${}b_n=\sum_{\emptyset\ne S\subseteq[n]}\prod_{i\in S}i{}$. For ${}n=3{}$ the seven products sum to 23. Show ${}b_n=(n+1)!-1{}$.

{{< answer >}}

Include the empty product to get ${}b_n+1{}$. Upon adding ${}n+1{}$ to the ground set, a subset either stays unchanged or its product gains a factor of ${}n+1{}$. Thus ${}b_{n+1}+1=(n+2)(b_n+1){}$. Start at ${}b_1+1=2{}$. Equivalently, the full sum factors as ${}\prod_{i=1}^n(1+i){}$.

{{< /answer >}}
{{< /exercise >}}

**Strong induction** lets the step assume all earlier cases. Supply as many initial cases as the step needs. For instance, take ${}a_1=1,a_2=2{}$ and ${}a_n=2a_{n-1}-a_{n-2}{}$ for ${}n\ge3{}$. The step gives ${}2(n-1)-(n-2)=n{}$, so ${}a_{2026}=2026{}$.

**Binet's formula.** Let ${}\phi=(1+\sqrt5)/2{}$ and ${}\psi=(1-\sqrt5)/2{}$. They satisfy ${}r^2=r+1{}$. The formula is
$$
F_n=\frac{\phi^n-\psi^n}{\phi-\psi}
$$
For ${}n=1,2{}$ the right side is respectively 1 and ${}\phi+\psi=1{}$. The powers of each root satisfy the same recurrence as Fibonacci. Taking the difference and dividing by ${}\phi-\psi{}$ preserves that recurrence, so strong induction gives the formula.

{{< exercise title="Rational symmetric powers" id="rational-symmetric-powers" >}}

Suppose ${}\alpha\ne0{}$ is real and ${}\alpha+\alpha^{-1}{}$ is rational. Show that ${}\alpha^n+\alpha^{-n}{}$ is rational for every ${}n\ge1{}$.

{{< answer >}}

Let ${}s=\alpha+\alpha^{-1}{}$ and ${}u_n=\alpha^n+\alpha^{-n}{}$. Multiplying out gives ${}u_{n+1}=su_n-u_{n-1}{}$. The two starting values ${}u_0=2{}$ and ${}u_1=s{}$ are rational, and the recurrence stays in the rationals.

{{< /answer >}}
{{< /exercise >}}

## The pigeonhole principle {#41-the-pigeonhole-principle}

If ${}X,Y{}$ are finite and ${}|X|>|Y|{}$, every map ${}X\to Y{}$ sends two distinct elements to the same value. More generally, if ${}|X|>(m-1)|Y|{}$, some fibre has at least ${}m{}$ elements. Otherwise summing the fibre sizes over ${}Y{}$ would give ${}|X|\le(m-1)|Y|{}$. Equivalently, ${}N{}$ items in ${}k\ge1{}$ boxes force some box to hold at least ${}\lceil N/k\rceil{}$.

**Handshakes.** Among ${}n\ge2{}$ people, degrees range from 0 to ${}n-1{}$. These extremes cannot both occur, since someone who shook everyone's hand also shook the first person's. So there are at most ${}n-1{}$ possible degrees for ${}n{}$ people.

**Erdős–Szekeres.** Every sequence of ${}mn+1{}$ distinct real numbers contains an increasing subsequence of length ${}m+1{}$ or a decreasing one of length ${}n+1{}$. The terms need not be consecutive.

{{< proof title="Use the two lengths as the boxes" collapse=true >}}

At position ${}i{}$, let ${}a_i,b_i{}$ be the lengths of the longest increasing and decreasing subsequences starting there. If both desired subsequences are absent, the pair ${}(a_i,b_i){}$ belongs to ${}[m]\times[n]{}$. There are ${}mn+1{}$ positions, so some ${}i<j{}$ have the same pair.

If ${}x_i<x_j{}$, prepend ${}x_i{}$ to a longest increasing subsequence starting at ${}x_j{}$. This gives ${}a_i\ge a_j+1{}$. For ${}x_i>x_j{}$ the same argument on decreasing subsequences gives ${}b_i\ge b_j+1{}$. Either case contradicts equality.

{{< /proof >}}

**Six people.** Pick one person and sort the other five into those who have and have not met them. At least three land in the same box because ${}5>2\cdot2{}$. If all three have met the chosen person, either a pair among them has met and forms a triangle with that person, or the three are mutual strangers. If all three have not met the chosen person, use the same argument with met and not met reversed. This is the first nontrivial case of Ramsey's theorem. For a group of ${}k{}$ mutual acquaintances or mutual strangers, some finite group size always works. The bound in the notes is ${}4^k{}$.

{{< exercise title="A nonempty sum divisible by n" id="divisible-sum" >}}

Let ${}A\subseteq\mathbb N{}$ have ${}n{}$ elements. Show that a nonempty subset has sum divisible by ${}n{}$.

{{< answer >}}

List the elements as ${}a_1,\ldots,a_n{}$ and use partial sums ${}s_0=0{}$ and ${}s_j=a_1+\cdots+a_j{}$. There are ${}n+1{}$ sums and only ${}n{}$ residues. If ${}s_i\equiv s_j\pmod n{}$ with ${}i<j{}$, the nonempty block ${}a_{i+1},\ldots,a_j{}$ has sum ${}s_j-s_i{}$.

{{< /answer >}}
{{< /exercise >}}

## Graphs {#5-graphs}

### Vertices, walks, and trees

Here the graphs are finite. A simple graph ${}G=(V,E){}$ has a vertex set ${}V{}$ and an edge set made of unordered two-element subsets of ${}V{}$. We write ${}xy{}$ for ${}\{x,y\}{}$. If ${}xy\in E{}$, the vertices are adjacent (neighbours), and the edge is incident to both. For instance, in ${}E=\{ab,bc,cd,ce,ae\}{}$, ${}a{}$ is adjacent to ${}b{}$ and ${}e{}$.

![The five-vertex example with edges ab, bc, cd, ce, and ae.](simple-graph.png)

An **isomorphism** ${}f:V(G)\to V(H){}$ is a bijection with ${}xy\in E(G)\iff f(x)f(y)\in E(H){}$. If such a map exists, write ${}G\cong H{}$. The position of a vertex in a drawing is irrelevant. The identity, inverse and composition of the relabellings show that isomorphism is an equivalence relation. Properties such as the number of edges are invariant under it.

![The same K4 drawn in two ways. Matching labels show one isomorphism.](isomorphism.png)

The **degree** ${}\deg_G(x){}$ is the number of neighbours of ${}x{}$, or the number of edges incident to it. The [handshake example](#41-the-pigeonhole-principle) gives two equal degrees in any simple graph on at least two vertices. Each edge has two ends, so
$$
\sum_{v\in V}\deg_G(v)=2|E|
$$
The sum of the odd degrees must therefore be even, which means there are an even number of odd-degree vertices.

A **walk** follows adjacent vertices and may repeat them. A **path** has distinct vertices, so a path on ${}n{}$ vertices has length ${}n-1{}$. A **cycle** closes up, with only the first and last vertex repeated. Its length is its number of edges.

![The lettered ten-vertex graph from the notes, used for the walk, path, cycle, and subgraph examples.](walks-graph.png)

In the drawing, ${}(a,b,g,b,c,h,f,h,j){}$ is a walk, ${}(a,f,i,d,e){}$ is a path of length 4, and ${}(c,h,j,g,i,d,c){}$ is a cycle of length 6.

A **subgraph** ${}H=(W,F){}$ has ${}W\subseteq V{}$ and ${}F\subseteq E{}$, with both ends of each edge in ${}W{}$. It is **spanning** if ${}W=V{}$. The path graph ${}P_n{}$ joins ${}1,2,\ldots,n{}$ consecutively. The cycle graph ${}C_n{}$ for ${}n\ge3{}$ also joins ${}n{}$ to 1. Paths and cycles in ${}G{}$ are subgraphs isomorphic to these graphs.

![One subgraph of the lettered graph. Its selected vertices and edges are shown in black.](subgraph.png)

A graph is **connected** if any two vertices have a path between them. A **forest** has no cycles, and a **tree** is a connected forest. In a tree on at least two vertices, both ends of a longest path are leaves (degree 1). A neighbour outside the path would extend it, and a second neighbour on the path would create a cycle. A **multigraph** can also have parallel edges or loops. Here the graph results use simple graphs unless stated otherwise.

![A multigraph with parallel edges between two vertices and a loop at d.](multigraph.png)

### Eulerian and Hamiltonian graphs

An **Eulerian circuit** is a closed walk traversing every edge exactly once. In a graph with no isolated vertices, such a circuit exists iff the graph is connected and every degree is even.

{{< proof title="Construct the circuit by splicing closed trails" collapse=true >}}

An Eulerian circuit reaches every vertex because there are no isolated vertices. Each arrival at a vertex pairs with a departure, so its degree is even.

Conversely, start with the walk ${}(x_0){}$ consisting of one vertex. Maintain a closed walk with no repeated edges. If some edge is unused, a vertex on the walk is incident to an unused edge. If no endpoint of that edge belongs to the walk, use connectedness to take the first edge on a path that leaves the walk's vertex set.

From that vertex, follow unused edges as far as possible. The new trail ends at its start. If it ended at a different vertex, it would have one more arrival than departure there. The original closed walk used an even number of edges at that vertex, so the total used there would be odd, leaving one more edge available. This contradicts stopping. Splice the new closed trail into the old one. Each splice uses some new edges, so the process stops when all edges have been used.

{{< /proof >}}

**Example.** Start at ${}a{}$. The first trail is ${}a,b,c,d,a{}$. Splice ${}b,g,h,b{}$ at ${}b{}$, then ${}d,e,f,d{}$ at ${}d{}$. The final circuit is ${}a,b,g,h,b,c,d,e,f,d,a{}$.

![The example graph and the successive closed trails inserted at b and d, from the notes.](euler-splicing.png)

A **Hamiltonian cycle** is a spanning cycle. It visits every vertex once before returning to its starting point. A cycle graph is both Eulerian and Hamiltonian. Two triangles sharing one vertex are Eulerian, but a spanning cycle would have to revisit the shared vertex. A square with a diagonal has a Hamiltonian cycle around the boundary and two odd-degree vertices. A three-vertex path is neither.

![Two triangles share a degree-four vertex in the Eulerian example. The Hamiltonian square uses its outer edges and skips the diagonal.](graph-circuits.png)

![From left to right, both Eulerian and Hamiltonian, Eulerian only, Hamiltonian only, and neither.](hamiltonian-cases.png)

Deciding if a general graph is Hamiltonian is NP-hard. **Dirac's theorem** gives a sufficient condition for a simple graph on ${}n\ge3{}$ vertices. If every vertex has degree at least ${}n/2{}$, there is a Hamiltonian cycle.

{{< proof title="Close a longest path, then check that it spans" collapse=true >}}

Let ${}x_1,\ldots,x_t{}$ be a longest path. All neighbours of the two endpoints are on the path. In particular ${}t-1\ge n/2{}$. Among indices ${}1,\ldots,t-1{}$, mark ${}i{}$ in one set when ${}x_1x_{i+1}\in E{}$, and in another when ${}x_tx_i\in E{}$. Each set has at least ${}n/2{}$ indices. There are at most ${}n-1{}$ indices in total, so the sets intersect. At a shared index the two edges close the cycle
$$
x_1,x_2,\ldots,x_i,x_t,x_{t-1},\ldots,x_{i+1},x_1
$$
![The two extra edges close the longest path into a cycle.](dirac-cycle.png)

If a vertex ${}y{}$ were off the cycle, there would be fewer than ${}n/2{}$ vertices off it. Some neighbour of ${}y{}$ would therefore belong to the cycle. Start at ${}y{}$, enter the cycle at that neighbour, and go around without closing it. This gives a longer path.

![Enter the cycle from the new vertex and stop before closing it.](dirac-longer-path.png)

{{< /proof >}}

### Colouring

A proper ${}t{}$-colouring is a map ${}\phi:V\to[t]{}$ with ${}\phi(x)\ne\phi(y){}$ for adjacent vertices. Equivalently partition ${}V{}$ into ${}t{}$ independent sets, each spanning no edges. The least possible ${}t{}$ is the **chromatic number** ${}\chi(G){}$. A **bipartite** graph is 2-colourable, with every edge going between two independent parts. Cycles have chromatic number 2 if even and 3 if odd.

![Two colours alternate around the even cycle. The odd cycle needs a third colour.](cycle-colouring.png)

**Bipartite criterion.** A graph is bipartite iff it has no odd cycle.

{{< proof title="Colour by the parity of the distance" collapse=true >}}

In a bipartite graph any cycle alternates between the two parts, so its length is even. Conversely, in each connected component, fix a root and colour vertices by parity of their shortest distance from the root.

If adjacent vertices ${}x,y{}$ have the same parity, their distances differ by at most one, so they have the same distance. Take shortest paths from the root to them. The last common vertex lies at the same depth on both paths. Their two disjoint tails, together with ${}xy{}$, give a cycle of length ${}2\ell+1{}$, where ${}\ell{}$ is the length of either tail. This is an odd cycle, a contradiction.

{{< /proof >}}

Every pair is adjacent in ${}K_n{}$, so ${}\chi(K_n)=n{}$. In a complete bipartite graph ${}K_{m,n}{}$, all edges between its two parts are present. It can have many edges and still ${}\chi(K_{m,n})=2{}$ for positive ${}m,n{}$. A **clique** is a set of pairwise adjacent vertices. Its largest possible size is ${}\omega(G){}$, and ${}\omega(G)\le\chi(G){}$. The 5-cycle has ${}\omega=2{}$ and ${}\chi=3{}$. Odd cycles characterize the obstruction to 2-colourability. The analogous question for higher chromatic number is much harder.

![Drawings of K5 and K3,3, with the two parts of K3,3 visibly separated.](complete-graphs.png)

**Mycielski's construction.** For every ${}t\ge2{}$ there is a graph with ${}\omega(G)=2{}$ and ${}\chi(G)=t{}$.

![The first three stages of Mycielski's construction, starting with an edge. The third graph has chromatic number four.](mycielski.png)

{{< proof title="Adding a colour without adding a triangle" collapse=true >}}

Start with ${}G_2=K_2{}$. Given ${}G_t{}$ on vertices ${}x_i{}$, add a clone ${}y_i{}$ adjacent to all the original neighbours of ${}x_i{}$, and add ${}z{}$ adjacent to every clone. There are no edges between clones. No triangle uses ${}z{}$. A triangle using one clone would give a triangle in the old graph by replacing the clone with its original vertex. So the new clique number is still 2.

For an upper bound, use the original colours, give each clone the colour of its original, and give ${}z{}$ a new one. For a lower bound, suppose there is a ${}t{}$-colouring and ${}z{}$ has colour ${}t{}$. In the old graph give every original vertex of colour ${}t{}$ the colour of its clone. No clone uses ${}t{}$, and for an old edge ${}x_ix_j{}$ with ${}x_i{}$ recoloured, the edge ${}y_ix_j{}$ guarantees that the new colour differs from that of ${}x_j{}$. Both original ends could never have had colour ${}t{}$ together. This gives a ${}(t-1){}$-colouring of ${}G_t{}$, a contradiction.

{{< /proof >}}

**Greedy colouring.** Order the vertices, then give each the smallest colour that none of its already coloured neighbours uses. The colouring is proper, but the order can waste colours. Consider the path with edges ${}x_2x_3,x_3x_4,x_4x_1{}$. In the order ${}x_1,x_2,x_3,x_4{}$ the colours are ${}1,1,2,3{}$, though the path is bipartite.

![The path x2, x3, x4, x1 in the greedy-colouring example.](greedy-path.png)

**Interval graphs.** Each vertex stands for a closed interval ${}I_i=[a_i,b_i]{}$, with an edge iff two intervals intersect. Greedy is optimal in order of nondecreasing left endpoint. An earlier interval ${}I_i{}$ adjacent to ${}I_j{}$ contains ${}a_j{}$, since ${}a_i\le a_j\le b_i{}$. Thus all earlier neighbours form a clique together with ${}I_j{}$. They can forbid at most ${}\omega(G)-1{}$ colours. We get ${}\chi(G)=\omega(G){}$.

![Four closed intervals from the notes and their intersection graph. The first and fourth intervals are the only disjoint pair.](interval-graph.png)

### Planarity

A graph is planar if it can be drawn in the plane with edges meeting only at common endpoints. A **face** is a region of the complement, including the unbounded one. For any connected planar drawing, **Euler's formula** is
$$
|V|-|E|+|F|=2
$$
For example, the icosahedron has 12 vertices, 30 edges, and 20 faces, so ${}12-30+20=2{}$.

![A crossing-free drawing of the icosahedron graph from the notes.](icosahedron.png)

{{< proof title="Remove one cycle edge at a time" collapse=true >}}

A tree on ${}|V|{}$ vertices has ${}|V|-1{}$ edges by deleting leaves one at a time. Its drawing has one face. If there is a cycle, removing one of its edges keeps the drawing connected and merges two faces into one. Thus ${}|E|{}$ and ${}|F|{}$ fall together. Repeat until a tree remains.

{{< /proof >}}

For a simple planar graph with ${}v\ge3{}$ vertices and ${}e{}$ edges, ${}e\le3v-6{}$. If it is triangle-free, ${}e\le2v-4{}$.

{{< proof title="Count face boundaries" collapse=true >}}

It is enough to prove the bounds for a connected graph. We can join different components with edges without introducing crossings or triangles. This keeps the vertex count fixed and increases the edge count, so the bounds for the connected graph also hold for the original graph.

In a connected planar drawing, let ${}\ell(F){}$ be the boundary length of a face ${}F{}$, counting edge occurrences, and let ${}\mathcal F{}$ be the set of faces. Each edge has two sides, and each side contributes once to the boundary length of the face it borders. Both sides of a bridge border the same face, so that face counts the bridge twice. Each edge also has two endpoints and contributes one to the degree of each. Counting all edges in these two ways gives
$$
\sum_{F\in\mathcal F}\ell(F)=2e=\sum_{x\in V}\deg(x).
$$

Because the graph is simple, a boundary walk of length one would require a loop. A boundary walk of length two would have to traverse the same edge in both directions and turn back immediately at both endpoints. This would require both endpoints to have degree one, making the connected graph a single edge. Since ${}v\ge3{}$, every face has boundary length at least 3, giving ${}3f\le2e{}$. In a simple graph, a closed walk of length three forms a triangle. Thus in the triangle-free case every face has boundary length at least 4, giving ${}4f\le2e{}$.

Euler's formula gives ${}f=2-v+e{}$. Hence
$$
3(2-v+e)\le 2e \quad\Longrightarrow\quad e\le 3v-6.
$$
In the triangle-free case,
$$
4(2-v+e)\le 2e \quad\Longrightarrow\quad e\le 2v-4.
$$

{{< /proof >}}

- ${}K_5{}$ has 10 edges, exceeding ${}3\cdot5-6=9{}$. So ${}K_n{}$ is nonplanar for all ${}n\ge5{}$.
- ${}K_{3,3}{}$ has 9 edges and no triangles, exceeding ${}2\cdot6-4=8{}$.

An **elementary subdivision** replaces one edge ${}xy{}$ by ${}xz,zy{}$ through a new vertex ${}z{}$. Two graphs are **homeomorphic** when they have isomorphic subdivisions. **Kuratowski's theorem** says a graph is planar iff it contains no subgraph that is a subdivision of ${}K_5{}$ or ${}K_{3,3}{}$. The Petersen graph is nonplanar because it contains a subdivision of ${}K_{3,3}{}$.

![In the Petersen graph drawing from the notes, red and blue mark the two sets of branch vertices of a subdivided K3,3.](petersen.png)

## Inclusion–exclusion {#7-inclusionexclusion}

For two sets, ${}|A\cup B|=|A|+|B|-|A\cap B|{}$. For three sets, add the three sizes, subtract the three pairwise intersections, then add the triple intersection. Taking a complement starts with ${}|X|{}$ and reverses those signs. In the three-set case this is
$$
\begin{aligned}
|X\setminus(A\cup B\cup C)|={}&|X|-|A|-|B|-|C|\\
 &{}+|A\cap B|+|A\cap C|+|B\cap C|\\
 &{}-|A\cap B\cap C|
\end{aligned}
$$

For ${}A_1,\ldots,A_m\subseteq X{}$ with ${}X{}$ finite, put ${}A_S=\bigcap_{i\in S}A_i{}$, including ${}A_\emptyset=X{}$. The **principle of inclusion–exclusion** says
$$
\begin{aligned}
\left|\bigcup_{i=1}^m A_i\right|
 &=\sum_{\emptyset\ne S\subseteq[m]}(-1)^{|S|+1}|A_S|\\
\left|X\setminus\bigcup_{i=1}^m A_i\right|
 &=\sum_{S\subseteq[m]}(-1)^{|S|}|A_S|
\end{aligned}
$$
Equivalently, if ${}N(S){}$ counts the objects satisfying every property indexed by ${}S{}$, then ${}\sum_S(-1)^{|S|}N(S){}$ counts those satisfying none. An object belonging to exactly ${}t{}$ of the sets contributes ${}\sum_{j=0}^t(-1)^j\binom tj{}$, which is 1 for ${}t=0{}$ and 0 otherwise.

{{< proof title="Induction on the number of sets" collapse=true >}}

For one set the complement count is ${}|X|-|A_1|{}$. Suppose the formula holds for ${}k{}$ sets. Remove ${}A_{k+1}{}$ first. In the remaining universe, the intersection for each ${}S\subseteq[k]{}$ has size ${}|A_S|-|A_{S\cup\{k+1\}}|{}$. Apply the ${}k{}$-set formula there:
$$
\sum_{S\subseteq[k]}(-1)^{|S|}
 \bigl(|A_S|-|A_{S\cup\{k+1\}}|\bigr)
 =\sum_{T\subseteq[k+1]}(-1)^{|T|}|A_T|
$$
The new terms receive the extra minus sign because they contain ${}k+1{}$.

{{< /proof >}}

**Students.** Of 344 students, suppose 200 are math majors, 100 have taken MAT246, and 50 satisfy both. The number satisfying neither is ${}344-200-100+50=94{}$.

**Two upper bounds.** Count solutions to ${}x_1+x_2+x_3+x_4=100{}$ with ${}x_1>0,\ x_2\ge0,\ 0\le x_3\le7,\ 2\le x_4\le10{}$. Subtract the minimums 1 and 2 from ${}x_1{}$ and ${}x_4{}$. The total is now 97, and the bad events are ${}x_3\ge8{}$ and ${}x'_4\ge9{}$. For their intersection subtract both excesses. Stars and bars gives
$$
\binom{100}3-\binom{92}3-\binom{91}3+\binom{83}3=6516
$$

**Surjections.** For ${}f:[n]\to[m]{}$, a bad event is missing one specified target. If a given ${}k{}$-set of targets is missed, there are ${}(m-k)^n{}$ functions. Sum over the choices of the missing set to get
$$
S(n, m)
=\sum_{k=0}^m(-1)^k\binom mk(m-k)^n
$$

### Derangements

A permutation of ${}[n]{}$ is a bijection ${}\sigma:[n]\to[n]{}$. A **fixed point** is an ${}i{}$ with ${}\sigma(i)=i{}$, and a **derangement** has no fixed point. Fixing a specified set of ${}k{}$ points leaves ${}(n-k)!{}$ choices. Applying inclusion–exclusion to the fixed-point events gives
$$
d_n=\sum_{k=0}^n(-1)^k\binom nk(n-k)!
=n!\sum_{k=0}^n\frac{(-1)^k}{k!}
$$

### Euler's totient

The totient ${}\varphi(n){}$ counts integers in ${}[n]{}$ coprime to ${}n{}$. For instance ${}\varphi(4)=2,\ \varphi(12)=4,\ \varphi(7)=6{}$, and ${}\varphi(p)=p-1{}$ for prime ${}p{}$.

Take the distinct prime divisors ${}p_1,\ldots,p_m{}$ of ${}n{}$. A set ${}S{}$ of these divisibility conditions holds exactly at multiples of ${}\prod_{i\in S}p_i{}$. Since the product divides ${}n{}$, there are exactly ${}n/\prod_{i\in S}p_i{}$ such multiples. Excluding all divisibility conditions gives
$$
\varphi(n)
=n\sum_{S\subseteq[m]}\prod_{i\in S}\left(-\frac1{p_i}\right)
=n\prod_{i=1}^m\left(1-\frac1{p_i}\right)
$$
Each term of the expanded product comes from taking ${}-1/p_i{}$ at the indices in ${}S{}$ and taking 1 at all others.

## Generating functions {#8-generating-functions}

### Ordinary generating functions

Write ${}A(x)=\sum_{n\ge0}a_nx^n{}$ to record the sequence ${}(a_n){}$. Treat this as a **formal power series**. Equality means equality of every coefficient. Each coefficient of a product depends on only finitely many terms, so convergence isn't needed for these calculations.

- The sequence beginning with ${}m+1{}$ ones and then zeroes has series ${}1+x+\cdots+x^m=(1-x^{m+1})/(1-x){}$. The all-ones sequence gives ${}1/(1-x){}$ because multiplication by ${}1-x{}$ leaves 1.
- Addition gives coefficients ${}a_n+b_n{}$. Multiplication gives ${}[x^n]A(x)B(x)=\sum_{k=0}^n a_k b_{n-k}{}$.
- Formal differentiation gives ${}A'(x)=\sum_{n\ge1}na_nx^{n-1}{}$.

**Five people, at least one apple each.** One person contributes ${}x+x^2+\cdots=x/(1-x){}$. The coefficient of ${}x^n{}$ in ${}(x/(1-x))^5{}$ counts all five choices with total ${}n{}$. Differentiating ${}1/(1-x){}$ four times gives the coefficients of ${}1/(1-x)^5{}$ after dividing by ${}4!{}$. Thus the answer is ${}\binom{n-1}{4}{}$ for ${}n\ge5{}$ and zero otherwise.

**A basket of 20 fruits.** Require at least one apple, at most three pears, a multiple of four oranges, and any number of grapefruit. Multiplying the four series gives
$$
\frac{x}{1-x}\cdot\frac{1-x^4}{1-x}\cdot
\frac1{1-x^4}\cdot\frac1{1-x}
=\frac{x}{(1-x)^3}
$$
By differentiating the geometric series twice and dividing by ${}2!{}$, we get ${}[x^n]x/(1-x)^3=\binom{n+1}{2}{}$ for ${}n\ge1{}$. At ${}n=20{}$ this is 210.

**Even and bounded variables.** Count ${}x_1+x_2+x_3=n{}$ with ${}x_1{}$ even and nonnegative, ${}x_2\ge0{}$, and ${}0\le x_3\le2{}$. The generating function is
$$
\frac{1+x+x^2}{(1+x)(1-x)^2}
=\frac{1}{4(1+x)}-\frac{3}{4(1-x)}
 +\frac{3}{2(1-x)^2}
$$
For the partial fractions, write the numerators as ${}A,B,C{}$. After clearing denominators, comparison gives ${}A+B+C=1,\ -2A+C=1,\ A-B=1{}$. The coefficients of ${}1/(1+x),1/(1-x),1/(1-x)^2{}$ are ${}(-1)^n,1,n+1{}$. Thus the count is ${}\bigl((-1)^n+6n+3\bigr)/4{}$.

**The general power.** The coefficient of ${}(1-x)^{-k}{}$ counts ways to give ${}n{}$ identical apples to ${}k{}$ people with no minimum. Stars and bars gives
$$
\frac1{(1-x)^k}=\sum_{n\ge0}\binom{n+k-1}{k-1}x^n
$$

### Newton's binomial theorem

For any real ${}p{}$, the falling product is ${}P(p,0)=1{}$ and ${}P(p,k)=pP(p-1,k-1){}$. Thus ${}\binom pk=P(p,k)/k!{}$. If ${}p=n{}$ is a nonnegative integer, this agrees with the usual binomial coefficient, including zero for ${}k>n{}$. For example ${}\binom{1/2}{3}=(1/2)(-1/2)(-3/2)/3!=1/16{}$.

Newton's extension is
$$
(1+x)^p=\sum_{k\ge0}\binom pk x^k
$$
As a real series the equality holds for ${}|x|<1{}$. Here we also use it formally.

**All diagonal paths.** The number of unrestricted paths to ${}(n,n){}$ is ${}\binom{2n}{n}{}$. Their generating function is
$$
\sum_{n\ge0}\binom{2n}{n}x^n=\frac{1}{\sqrt{1-4x}}
$$

{{< proof title="Identify the coefficients in the square-root series" collapse=true >}}

Newton's theorem gives the coefficient ${}(-4)^n\binom{-1/2}{n}{}$. The falling product obeys ${}P(p,n+1)=P(p,n)(p-n){}$ by appending the next factor. This also follows from the recursive definition by induction on ${}n{}$ for all ${}p{}$ at once.

At ${}n=0{}$ the coefficient is 1. Its ratio from ${}n{}$ to ${}n+1{}$ is ${}(-4)(-1/2-n)/(n+1)=2(2n+1)/(n+1){}$, exactly the ratio for ${}\binom{2n}{n}{}$. So the two coefficients agree by induction.

{{< /proof >}}

### Integer partitions

A partition of ${}n{}$ is an unordered collection of positive parts with sum ${}n{}$. Set ${}p_0=1{}$ for the empty partition. For 4 the partitions are ${}4,3+1,2+2,2+1+1,1+1+1+1{}$, giving ${}p_4=5{}$. For 5 they are ${}5,4+1,3+2,3+1+1,2+2+1,2+1+1+1,1+1+1+1+1{}$, giving ${}p_5=7{}$.

For each part size ${}k{}$, selecting ${}x^{km_k}{}$ records ${}m_k{}$ copies of that part. So
$$
\sum_{n\ge0}p_nx^n=\prod_{k\ge1}\frac{1}{1-x^k}
$$
For any fixed coefficient ${}[x^n]{}$, the factors with ${}k>n{}$ contribute only their constant terms. For example three 1's and four 2's contribute to ${}[x^{11}]{}$.

**Odd parts and distinct parts.** For 5, the odd-part partitions are ${}5,3+1+1,1+1+1+1+1{}$, and the distinct-part ones are ${}5,4+1,3+2{}$. In general they are equinumerous:
$$
\prod_{k\ge1}(1+x^k)
=\prod_{k\ge1}\frac{1-x^{2k}}{1-x^k}
=\prod_{k\ge1}\frac1{1-x^{2k-1}}
$$
On the left, use a part once or zero times. In the middle, cancel the factors with even exponents. On the right, use any number of copies of each odd part. The finite-coefficient observation justifies the cancellation.

### Exponential generating functions

The exponential generating function (EGF) is ${}\sum_{n\ge0}a_nx^n/n!{}$. In particular the all-ones sequence gives ${}e^x{}$, and the sequence ${}a_n=r^n{}$ (strings over ${}r{}$ letters) gives ${}e^{rx}{}$.

For two EGFs ${}A,B{}$, the sequence for the product is
$$
c_n=n![x^n]A(x)B(x)=\sum_{k=0}^n\binom nk a_k b_{n-k}
$$
Indeed, ${}n!/(k!(n-k)!)=\binom nk{}$. For strings over two disjoint alphabets, choose the ${}k{}$ positions that use the first alphabet, then fill those and the remaining positions in order. If the alphabets have sizes ${}r,s{}$, this gives ${}e^{rx}e^{sx}=e^{(r+s)x}{}$. The same product works when each alphabet's subsequence has its own restriction.

**Even number of zeroes.** For ternary strings, the zero-subsequence has EGF ${}(e^x+e^{-x})/2{}$, because the odd powers cancel. Ones and twos are unrestricted, so the full EGF is ${}(e^{3x}+e^x)/2{}$. The count is ${}(3^n+1)/2{}$.

**At least one 0 and one 1.** Each of those digits contributes ${}e^x-1{}$, and 2 contributes ${}e^x{}$. The product is ${}e^{3x}-2e^{2x}+e^x{}$, giving ${}3^n-2^{n+1}+1{}$ strings.

**Surjections again.** A function ${}[n]\to[m]{}$ is a string of length ${}n{}$ on ${}[m]{}$. To be onto, each of the ${}m{}$ letters must have a nonempty set of positions. The EGF is ${}(e^x-1)^m{}$. Expanding gives
$$
(e^x-1)^m=\sum_{j=0}^m(-1)^j\binom mj e^{(m-j)x}
$$
Multiply the coefficient of ${}x^n{}$ by ${}n!{}$ to recover the [inclusion–exclusion answer](#7-inclusionexclusion).

**Derangements again.** Let ${}d_0=1{}$. Choose the ${}k{}$ fixed points, then derange the remaining ${}n-k{}$ elements. This counts every permutation once and gives ${}n!=\sum_{k=0}^n\binom nk d_{n-k}{}$. The EGF for all permutations is ${}1/(1-x){}$, and the choice of fixed points contributes ${}e^x{}$ by the EGF product rule. Therefore
$$
\sum_{n\ge0}d_n\frac{x^n}{n!}=\frac{e^{-x}}{1-x}
$$
Expanding the two factors on the right and multiplying as ordinary series gives ${}d_n/n!=\sum_{k=0}^n(-1)^k/k!{}$.

## Recurrence equations {#9-recurrence-equations}

### Linear recurrences and the advancement operator

We found a closed form for Fibonacci in [Recursion and induction](#3-recursion-and-induction). To do this systematically, start with a linear recurrence with constant coefficients:
$$
c_0a_{n+k}+c_1a_{n+k-1}+\cdots+c_ka_n=g(n),
\qquad c_0c_k\ne0
$$
The order is ${}k{}$. It is **homogeneous** if ${}g=0{}$ and **nonhomogeneous** otherwise. Fibonacci satisfies ${}F_{n+2}-F_{n+1}-F_n=0{}$.

On sequences ${}f:\mathbb Z\to\mathbb C{}$, let ${}(Af)(n)=f(n+1){}$. This is the linear **advancement operator**, so ${}(A^kf)(n)=f(n+k){}$. Put ${}p(x)=c_0x^k+c_1x^{k-1}+\cdots+c_k{}$. The recurrence is ${}p(A)f=g{}$ with ${}f(n)=a_n{}$. For example, ${}a_{n+2}-a_{n+1}-a_n=0{}$ with ${}a_0=a_1=1{}$ becomes ${}(A^2-A-1)f=0{}$ with ${}f(0)=f(1)=1{}$.

**Apply an operator.** If ${}f(n)=7n-9{}$, then ${}Af(n)=7n-2{}$ and ${}A^2f(n)=7n+5{}$. Thus ${}((3A^2-5A+4)f)(n)=14n-11{}$.

**A first-order equation.** Solve ${}a_{n+1}=2a_n{}$ with ${}a_0=3{}$. This is ${}(A-2)f=0{}$. Much like trying an exponential in ${}h'=2h{}$, try ${}f(n)=c\,2^n{}$. Shifting multiplies it by 2, and the initial condition gives ${}c=3{}$.

### Homogeneous equations

For a nonzero root ${}r{}$ of ${}p{}$ of multiplicity ${}s{}$, include the solutions
$$
r^n,\ nr^n,\ \ldots,\ n^{s-1}r^n
$$
Take a linear combination over all roots. The solution space has dimension ${}k=\deg p{}$. With ${}k{}$ initial values, solve for the ${}k{}$ constants.

- ${}A^2+A-6=(A+3)(A-2){}$. Since the two factors commute and each kills one of the two exponential sequences, the general solution is ${}c_1 2^n+c_2(-3)^n{}$.
- For ${}a_{n+3}=2a_{n+2}+a_{n+1}-2a_n{}$ the factorization is ${}(A-1)(A+1)(A-2){}$. So ${}a_n=c_1+c_2(-1)^n+c_3 2^n{}$.
- For ${}(A-2)^2f=0{}$, listing ${}2^n{}$ twice only gives one direction. Instead try ${}n2^n{}$. The first application of ${}A-2{}$ gives ${}2^{n+1}{}$ and the second gives zero. Thus ${}f(n)=(c_1+c_2n)2^n{}$.

**Ternary strings avoiding `20`.** Let ${}t_n{}$ be their count. The first values are ${}t_0=1,t_1=3,t_2=8{}$. For length ${}n+2{}$, a final 1 or 2 can follow any allowed prefix, giving ${}2t_{n+1}{}$. A final 0 is allowed after any prefix except one ending in 2. There are exactly ${}t_n{}$ such excluded prefixes, because appending 2 is always allowed. Hence ${}t_{n+2}=3t_{n+1}-t_n{}$. The roots are ${}r_\pm=(3\pm\sqrt5)/2{}$. The initial values determine the coefficients ${}r_+/\sqrt5{}$ and ${}-r_-/\sqrt5{}$:
$$
t_n=\frac{r_+^{n+1}-r_-^{n+1}}{\sqrt5}
$$

**An order-four example.** Take ${}a_{n+4}=-2a_{n+3}+12a_{n+2}-14a_{n+1}+5a_n{}$ and initial values ${}1,2,4,4{}$. Its polynomial factors as ${}(A-1)^3(A+5){}$. Write ${}a_n=c_1(-5)^n+c_2+c_3n+c_4n^2{}$.

{{< proof title="Use the four initial values" collapse=true >}}

At ${}n=0,1,2,3{}$ the equations are
$$
\begin{pmatrix}
1&1&0&0\\
-5&1&1&1\\
25&1&2&4\\
-125&1&3&9
\end{pmatrix}
\begin{pmatrix}c_1\\c_2\\c_3\\c_4\end{pmatrix}=
\begin{pmatrix}1\\2\\4\\4\end{pmatrix}
$$
For a quick start, the third forward difference of the polynomial part is zero. The third difference of the initial values is ${}4-3\cdot4+3\cdot2-1=-3{}$, so ${}(-6)^3c_1=-3{}$. Back-substitution gives ${}c_1=1/72,\ c_2=71/72,\ c_3=5/6,\ c_4=1/4{}$.

{{< /proof >}}

The closed form is
$$
a_n=\frac{(-5)^n}{72}+\frac{71}{72}+\frac{5n}{6}+\frac{n^2}{4}
$$

### Nonhomogeneous equations

Find one particular solution ${}f_0{}$ to ${}p(A)f=g{}$. The general solution is ${}f_0+f_h{}$ with ${}p(A)f_h=0{}$. This follows by linearity in both directions: subtract ${}f_0{}$ from any solution or add it to any homogeneous solution.

If the right side has the form ${}q(n)r^n{}$ with ${}r\ne0{}$ and ${}q{}$ polynomial, try ${}n^s r^n Q(n){}$ with ${}\deg Q=\deg q{}$. Here ${}s{}$ is the multiplicity of ${}r{}$ as a root of ${}p{}$, zero if it isn't a root. The extra power of ${}n{}$ is needed when the simpler guess is killed by the operator.

- **Right side ${}3^n{}$.** For ${}(A+2)(A-6)f=3^n{}$, a trial ${}d3^n{}$ gets multiplied by ${}(3+2)(3-6)=-15{}$. The answer is ${}-3^n/15+c_1(-2)^n+c_2 6^n{}$.
- **Right side ${}6^n{}$.** For ${}(A+2)(A-6)f=6^n{}$, try ${}dn6^n{}$. The first factor applied, ${}A-6{}$, leaves ${}6d\,6^n{}$, and ${}A+2{}$ multiplies that by 8. Thus ${}d=1/48{}$. With ${}f(0)=1,f(1)=5{}$, solving ${}c_1+c_2=1{}$ and ${}-2c_1+6c_2=5-6/48{}$ gives ${}c_1=9/64,c_2=55/64{}$. The answer is
$$
f(n)=\frac{n6^n}{48}+\frac9{64}(-2)^n+\frac{55}{64}6^n
$$
- **Two different terms.** For ${}(A-2)^2f=3^n+2n{}$, use ${}f_0(n)=d_1 3^n+d_2 n+d_3{}$. Applying ${}(A-2)^2{}$ gives ${}d_1 3^n+d_2 n-2d_2+d_3{}$. Thus ${}d_1=1,d_2=2,d_3=4{}$ and ${}f(n)=3^n+2n+4+(c_1+c_2n)2^n{}$.

**Regions cut by lines.** Suppose no two lines are parallel and no three are concurrent. The counts for one through four lines are ${}2,4,7,11{}$, including unbounded regions. An added line meets the first ${}n{}$ lines at ${}n{}$ different points. Its ${}n+1{}$ pieces each split an old region. Thus ${}r_{n+1}-r_n=n+1{}$. For a trial ${}d_1 n+d_2n^2{}$, the difference is ${}2d_2n+d_1+d_2{}$, so ${}d_1=d_2=1/2{}$. The homogeneous part is constant. Using ${}r_1=2{}$ gives ${}r_n=1+\binom{n+1}{2}{}$.

### Why the solution formulas work

The homogeneous space is the kernel of ${}p(A){}$. Since ${}c_0\ne0{}$, any ${}k{}$ consecutive starting values determine the future. Since ${}c_k\ne0{}$, they also determine the past. Every choice of those values is possible, so the dimension is exactly ${}k{}$. In particular ${}Af=rf{}$ gives ${}f(n)=f(0)r^n{}$ by iterating forward and backward.

{{< proof title="Distinct roots by induction" collapse=true >}}

Suppose the formula is known for ${}k{}$ distinct roots and add another root ${}s{}$. If ${}(A-r_1)\cdots(A-r_k)(A-s)f=0{}$, then ${}g=(A-s)f{}$ satisfies the equation for the first ${}k{}$ roots. Write ${}g(n)=\sum_i b_i r_i^n{}$. Since ${}(A-s)r_i^n=(r_i-s)r_i^n{}$, a particular solution is ${}\sum_i b_i r_i^n/(r_i-s){}$. Add the homogeneous part ${}cs^n{}$. Conversely each exponential is killed by its own factor, so all those combinations work.

{{< /proof >}}

{{< exercise title="Prove the repeated-root rule" id="repeated-root-proof" >}}

For ${}r\ne0{}$, prove that the solutions of ${}(A-r)^sf=0{}$ are ${}f(n)=r^nQ(n){}$ with ${}\deg Q<s{}$.

{{< answer >}}

Write ${}f(n)=r^n u(n){}$. Then ${}((A-r)f)(n)=r^{n+1}\Delta u(n){}$ with ${}\Delta u(n)=u(n+1)-u(n){}$. Thus the problem is ${}\Delta^s u=0{}$. Every such polynomial works, because a difference lowers the degree. Conversely, by induction ${}\Delta u{}$ is a polynomial of degree at most ${}s-2{}$. It has a polynomial antidifference of degree at most ${}s-1{}$: expand it in the binomial basis and use ${}\Delta\binom{n}{j+1}=\binom nj{}$. The difference between ${}u{}$ and that antidifference is constant.

{{< /answer >}}
{{< /exercise >}}

For several roots with multiplicities, the spaces from different roots are independent. On ${}r^nQ(n){}$, a factor ${}A-s{}$ with ${}s\ne r{}$ multiplies the leading coefficient of ${}Q{}$ by ${}r-s{}$, so it is invertible on the corresponding finite-dimensional polynomial space. Applying all the other factors isolates any chosen root's contribution in a putative linear relation. The combined spaces therefore have dimension ${}\deg p{}$, as required.

**A mixed-root example.** In ${}(A-1)^5(A+1)^3(A-3)^2(A+8)(A-9)^4 f=0{}$ the roots ${}1,-1,3,-8,9{}$ have multiplicities ${}5,3,2,1,4{}$. The general solution is
$$
\begin{aligned}
f(n)={}&P_4(n)+(-1)^nP_2(n)+3^nP_1(n)\\
      &+c(-8)^n+9^nP_3(n)
\end{aligned}
$$
Here each ${}P_j{}$ is an independent polynomial of degree at most ${}j{}$, so there are 15 free constants.

### Solving with generating functions

Multiplying a series by ${}x{}$ shifts its coefficients forward. Multiply each recurrence by ${}x^n{}$ and sum, keeping track of the terms before the recurrence starts.

**Homogeneous example.** For ${}r_n+r_{n-1}-6r_{n-2}=0{}$ when ${}n\ge2{}$, take ${}r_0=1,r_1=3{}$. If ${}F(x)=\sum_{n\ge0}r_nx^n{}$, then all terms of ${}(1+x-6x^2)F(x){}$ after degree 1 vanish. The first two are ${}r_0+(r_1+r_0)x=1+4x{}$. Hence
$$
F(x)=\frac{1+4x}{(1+3x)(1-2x)}
=-\frac1{5(1+3x)}+\frac6{5(1-2x)}
$$
For the partial fractions the numerators ${}B,C{}$ satisfy ${}B+C=1,\ -2B+3C=4{}$. Expanding the geometric series gives ${}r_n=(6\cdot2^n-(-3)^n)/5{}$.

**Nonhomogeneous example.** For ${}r_n-r_{n-1}-2r_{n-2}=2^n{}$ when ${}n\ge2{}$, take ${}r_0=2,r_1=1{}$. Set ${}R(x)=\sum_{n\ge0}r_nx^n{}$. The three sums on the left, before applying their signs, are ${}R-2-x,\ xR-2x,\ 2x^2R{}$. The right side is ${}1/(1-2x)-1-2x{}$. So
$$
\begin{aligned}
(1-x-2x^2)R(x)&=\frac1{1-2x}+1-3x\\
R(x)&=\frac{2-5x+6x^2}{(1-2x)^2(1+x)}\\
&=-\frac1{9(1-2x)}+\frac2{3(1-2x)^2}
 +\frac{13}{9(1+x)}
\end{aligned}
$$
To see the partial fractions, take numerators ${}B,C,D{}$ over ${}1-2x,(1-2x)^2,1+x{}$, respectively. Clear the denominator to get
$$
\begin{aligned}
&B(1-2x)(1+x)+C(1+x)+D(1-2x)^2\\
&\qquad=2-5x+6x^2
\end{aligned}
$$
Compare the coefficients of ${}1,x,x^2{}$ to obtain ${}B=-1/9,C=2/3,D=13/9{}$.

The three coefficients at degree ${}n{}$ come from ${}2^n,\ (n+1)2^n,\ (-1)^n{}$, respectively. Thus
$$
r_n=-\frac{2^n}{9}+\frac{(n+1)2^{n+1}}{3}+
\frac{13}{9}(-1)^n
$$

### A nonlinear recurrence for binary trees

A root is a distinguished vertex. The children of a vertex are its neighbours farther from the root. A full binary tree has either zero or two children at each vertex. Its leaves have zero children, including the root if it's the only vertex. In an ordered binary tree, the left and right children are distinguished. The trees here are unlabelled, so changing vertex names does not make a new tree.

Let ${}b_n{}$ count the rooted unlabelled ordered full binary trees with ${}n{}$ leaves. The counts start ${}1,1,2,5{}$. For four leaves the splits ${}1+3,2+2,3+1{}$ contribute ${}2,1,2{}$. In general the two subtrees can be chosen independently, giving
$$
b_1=1,\qquad b_n=\sum_{k=1}^{n-1}b_kb_{n-k}\quad(n\ge2)
$$

![The two ordered full binary trees with three leaves. Their subtree sizes are 1 and 2, or 2 and 1.](binary-trees.png)

Set ${}B(x)=\sum_{n\ge1}b_nx^n{}$. The sum on the right is ${}[x^n]B(x)^2{}$. Therefore
$$
B(x)=x+B(x)^2,\qquad B(x)=\frac{1-\sqrt{1-4x}}2
$$
The other root has constant term 1, while ${}B(0)=0{}$.

{{< proof title="Extract the Catalan coefficient" collapse=true >}}

Newton's theorem gives ${}b_n=-\tfrac12(-4)^n\binom{1/2}{n}{}$ for ${}n\ge1{}$. Pull out the first factor of the falling product to get
$$
\binom{1/2}{n}=\frac{1}{2n}\binom{-1/2}{n-1}
$$
Substitute the coefficient identity from the diagonal-path series. The signs and powers of 4 cancel, leaving ${}b_n=\frac1n\binom{2n-2}{n-1}{}$. A quick check is to differentiate ${}B(x){}$. Its derivative is ${}1/\sqrt{1-4x}{}$, whose ${}x^{n-1}{}$ coefficient is ${}\binom{2n-2}{n-1}{}$.

{{< /proof >}}

So ${}b_n=C_{n-1}{}$. Same numbers as the paths, shifted by one.
