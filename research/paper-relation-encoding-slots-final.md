# Relation Encoding for Search Space Compression in Multi-Line Slot Machines

---

## Abstract

Pattern verification and Return-to-Player (RTP) analysis in multi-line video slot machines require reasoning over an intractably large space of symbol configurations. For a standard 3-row, 5-column grid with 8 symbols, the number of distinct patterns is \(8^{15} \approx 3.52 \times 10^{13}\), rendering exhaustive enumeration infeasible. We propose a **relation encoding** method that abstracts each symbol matrix into the equality/inequality relations between adjacent columns, yielding a 9-bit code per column pair and a 36-bit full encoding for the grid. By enforcing two structural constraints — **transitivity** (via union-find consistency checking) and **interface compatibility** (via a four-dimensional lookup table) — we reduce the set of structurally distinct pattern classes to **516,676**, achieving a compression ratio of approximately \(6.8 \times 10^7 : 1\). The precomputation pipeline produces 127 valid connection groups and a compatibility table of size \(8 \times 8 \times 5 \times 5\); all 40 classical paylines are fully supported. Experimental evaluation on a single-machine implementation shows that the complete set of valid encodings is generated in 0.47 seconds (\(\sim\!1.09 \times 10^6\) sequences/s), with a storage footprint of approximately 60.7 MB. Correctness and completeness are verified through closed-loop validation. We further demonstrate a practical application: given a target payout, our system retrieves a valid 3 × 5 symbol pattern in under 0.3 seconds. To our knowledge, no prior work applies the combination of adjacent-column relation encoding, transitivity filtering, and interface compatibility to slot machine pattern space compression.

**Keywords:** slot machine, relation encoding, search space compression, transitivity constraint, interface compatibility, precomputation, Return-to-Player

---

## 1. Introduction

Video slot machines are among the most prevalent forms of electronic gaming. A typical configuration uses a grid of \(R\) rows and \(C\) columns (commonly \(3 \times 5\)) populated with symbols drawn from a finite alphabet \(\Sigma\) (commonly \(|\Sigma| = 8\)). The game defines a set of **paylines** — paths through adjacent columns — and awards payouts when a payline displays a contiguous run of identical symbols starting from the leftmost column. Both game design and regulatory compliance require analysis of all possible outcomes: computing hit frequencies, verifying payout tables, and certifying the Return-to-Player (RTP) percentage.

The fundamental challenge is scale. A \(3 \times 5\) grid with 8 symbols yields \(8^{15} \approx 3.52 \times 10^{13}\) distinct configurations. Even with modern hardware, exhaustive enumeration at this scale is impractical for interactive analysis or iterative design.

A key observation motivates our approach: many configurations are **structurally equivalent**. Two patterns that differ only in symbol labels — while preserving which positions share the same symbol — produce identical payline match structures. For example, if every occurrence of symbol A is replaced by symbol X and every B by Y, all payline matches, continuation lengths, and payout structures remain unchanged. This suggests compressing the space from concrete symbol matrices to **structural equivalence classes** defined by equality/inequality relations.

We introduce a representation called **relation encoding** that captures precisely this structural information. For each pair of adjacent columns, a 9-bit code records which of the \(3 \times 3\) cross-column position pairs share the same symbol. Four such codes (for five columns) form a 36-bit **full relation encoding**. Not all 36-bit vectors correspond to valid patterns: the equality relation must be **transitive** (if positions A and B share a symbol, and B and C share a symbol, then A and C must also share a symbol), and adjacent 9-bit blocks must be **interface-compatible** (they must agree on which rows are active and in what equality pattern). Enforcing these constraints via union-find and a four-dimensional compatibility table reduces the valid encodings from a theoretical \(2^{36} \approx 6.9 \times 10^{10}\) to **516,676**.

**Contributions.** (1) We formally define the 9-bit relation code, interface state, equality pattern, and the transitivity and compatibility rules, providing a complete and self-contained specification. (2) We describe a precomputation pipeline that produces 127 valid connection groups, a \(8 \times 8 \times 5 \times 5\) compatibility table, and 516,676 valid four-block sequences via constrained backtracking. (3) We present experimental results confirming correctness (40/40 paylines compatible, closed-loop validation), efficiency (\(\sim\!10^6\) sequences/s generation, O(1) compatibility check), and practical utility (target-payout pattern retrieval in < 0.3 s). (4) We position this work relative to existing slot mathematics, RTP optimization, and constraint satisfaction literature, identifying a gap that this paper fills.

---

## 2. Related Work

### 2.1 Slot Machine Mathematics

Barboianu [1] provides a comprehensive mathematical treatment of slot machine configurations, formalizing paylines as paths of at least three adjacent points on a Cartesian grid and deriving probability formulas using the inclusion–exclusion principle. His work establishes that probability calculations depend primarily on payline length and count rather than geometric shape. While foundational for understanding slot mathematics, this line of work focuses on **probability computation** given a fixed configuration, not on compressing or enumerating the space of configurations themselves.

### 2.2 RTP and Symbol Distribution Optimization

Several metaheuristic approaches have been applied to the problem of adjusting reel strips or symbol distributions to achieve a target RTP. Balabanov et al. [2] use Discrete Differential Evolution (DDE) to optimize symbol placement while equalizing win frequencies across symbols. Kamanas et al. [3] introduce a Variable Neighborhood Search (VNS) framework with two local search operators controlling symbol distribution. Chen et al. [4] propose an embedding symbol algorithm for rapid hit-rate convergence. These methods operate on **reel-strip configurations** — the physical or virtual arrangement of symbols on each reel — which is a fundamentally different representation from our relation encoding. Our method is complementary: it provides a compact structural catalog of ~516k valid pattern classes that could serve as the candidate space for such optimizers.

### 2.3 Constraint Satisfaction and Symmetry Breaking

The idea of reducing search spaces through equivalence and symmetry has a long history in constraint satisfaction (CSP). Crawford et al. [5] introduce symmetry-breaking predicates (SBPs) that restrict search to one representative per equivalence class, often achieving orders-of-magnitude speedups on symmetric problems. In heuristic search planning, Ball and Holte [6] show that symbolic pattern databases (using algebraic decision diagrams) compress state spaces by one or more orders of magnitude compared to explicit lookup tables. While our work shares the high-level principle of **compression via structural equivalence**, the specific encoding (adjacent-column relations), the constraint types (transitivity + interface compatibility), and the application domain (multi-line slot patterns) are novel and domain-specific.

To our knowledge, **no prior work** combines adjacent-column relation encoding, union-find transitivity filtering, and a four-dimensional interface compatibility table for multi-line slot pattern space compression.

---

## 3. Problem Formulation

### 3.1 Grid, Symbols, and Paylines

Let the grid \(\mathcal{G}\) have \(R = 3\) rows and \(C = 5\) columns. Each cell \((r, c)\) with \(r \in \{0, 1, 2\}\) and \(c \in \{0, 1, 2, 3, 4\}\) is assigned a symbol from alphabet \(\Sigma = \{s_1, s_2, \ldots, s_8\}\). A **pattern** is a mapping \(\pi : \mathcal{G} \to \Sigma\), and the set of all patterns has cardinality \(|\Sigma|^{R \times C} = 8^{15}\).

A **payline** \(L = \langle (r_0, 0), (r_1, 1), (r_2, 2), (r_3, 3), (r_4, 4) \rangle\) is a sequence of five cells, one per column, where \(r_j \in \{0, 1, 2\}\). A payline has a **match of length** \(\ell\) (\(2 \le \ell \le 5\)) if \(\pi(r_0, 0) = \pi(r_1, 1) = \cdots = \pi(r_{\ell-1}, \ell-1)\) and either \(\ell = 5\) or \(\pi(r_{\ell-1}, \ell-1) \ne \pi(r_\ell, \ell)\). The payout is determined by a table \(P(s, \ell)\) indexed by symbol \(s\) and length \(\ell\).

### 3.2 Structural Equivalence

**Definition 1 (Structural Equivalence).** Two patterns \(\pi_1\) and \(\pi_2\) are *structurally equivalent*, written \(\pi_1 \sim \pi_2\), if for every pair of cells \((r_a, c_a)\) and \((r_b, c_b)\) with \(|c_a - c_b| = 1\):

\[
\pi_1(r_a, c_a) = \pi_1(r_b, c_b) \iff \pi_2(r_a, c_a) = \pi_2(r_b, c_b)
\]

Structurally equivalent patterns have identical payline match structures: the same paylines match at the same lengths. They differ only in the symbol labels assigned to each connected component, which affects the payout amounts but not the combinatorial structure. The total payout of a pattern can be decomposed as:

\[
\text{Payout}(\pi) = \sum_{s \in \Sigma} \sum_{\ell=2}^{5} f_{s,\ell}(\pi) \cdot P(s, \ell)
\]

where \(f_{s,\ell}(\pi) \in \{0, 1\}\) indicates whether symbol \(s\) appears as a match of length \(\ell\) on some payline. The structural equivalence class determines the set of possible \((f_{s,\ell})\) vectors; within a class, only the symbol-to-component assignment varies.

**Goal.** Enumerate all equivalence classes under \(\sim\), i.e., all structurally distinct patterns, without instantiating the full \(8^{15}\) space.

---

## 4. Method

### 4.1 Adjacent-Column Relation Code

For adjacent columns \(c\) and \(c+1\), define the **9-bit relation code** \(\mathbf{b}^{(c)} \in \{0,1\}^9\) as:

\[
b^{(c)}_{i \cdot 3 + j} = \begin{cases} 1 & \text{if } \pi(i, c) = \pi(j, c+1) \\ 0 & \text{otherwise} \end{cases}
\quad \text{for } i, j \in \{0, 1, 2\}
\]

Each bit records whether the symbol at row \(i\) of column \(c\) equals the symbol at row \(j\) of column \(c+1\). The **36-bit full relation encoding** concatenates four such codes:

\[
\mathbf{B} = \mathbf{b}^{(0)} \| \mathbf{b}^{(1)} \| \mathbf{b}^{(2)} \| \mathbf{b}^{(3)}
\]

where \(\|\) denotes concatenation and \(\mathbf{b}^{(g)}\) corresponds to column pair \(g \to g+1\). Note that \(\pi_1 \sim \pi_2\) if and only if they yield the same 36-bit encoding, so the encoding is a faithful representative of each equivalence class.

### 4.2 Transitivity Constraint and Valid Connection Groups

Not every 9-bit vector is realizable. The "equal symbol" relation is an equivalence relation and must satisfy transitivity: if \(\pi(i, c) = \pi(j, c+1)\) and \(\pi(j, c+1) = \pi(k, c+2)\) (encoded across two adjacent blocks), then within a single block, if \(\pi(i, c) = \pi(j, c+1)\) and \(\pi(i, c) = \pi(k, c+1)\), then necessarily \(\pi(j, c+1) = \pi(k, c+1)\).

For a single 9-bit code, transitivity manifests as follows. The code implicitly partitions the six interface positions (3 left-column rows + 3 right-column rows) into equivalence classes. We check consistency using a **union-find** data structure:

---

**Algorithm 1: Transitivity Validation**

**Input:** 9-bit code \(\mathbf{b}\)  
**Output:** `true` if valid, `false` otherwise

1. Initialize union-find \(U\) over 6 elements: \(\{L_0, L_1, L_2, R_0, R_1, R_2\}\)
2. **for** \(i \gets 0\) **to** 2 **do**
3. &emsp;**for** \(j \gets 0\) **to** 2 **do**
4. &emsp;&emsp;**if** \(b_{i \cdot 3 + j} = 1\) **then** \(U.\text{union}(L_i, R_j)\)
5. **for** \(i \gets 0\) **to** 2 **do**
6. &emsp;**for** \(j \gets 0\) **to** 2 **do**
7. &emsp;&emsp;**if** \(U.\text{connected}(L_i, R_j) \ne b_{i \cdot 3 + j}\) **then return** `false`
8. **return** `true`

---

The algorithm builds a union-find from the connections declared by \(\mathbf{b}\), then verifies that the implied transitive closure matches \(\mathbf{b}\) exactly. If not, the code is inconsistent: it asserts some equalities but omits others that are logically entailed.

After filtering all 511 non-zero 9-bit codes, **127 valid connection groups** remain. For each valid group \(G\), we compute two additional properties:

**Interface state.** A 3-bit **entry code** \(e_{\text{in}} \in \{0, \ldots, 7\}\) records which left-column rows participate in at least one connection; analogously, a 3-bit **exit code** \(e_{\text{out}}\) records active right-column rows.

**Equality pattern.** Among the active rows on each side, the union-find induces an equality pattern classifying which rows must hold the same symbol. We define five canonical patterns:

| Pattern ID | Name | Condition |
|:---:|:---|:---|
| 0 | ALL_DIFFERENT | All active rows hold distinct symbols |
| 1 | ALL_SAME | All active rows hold the same symbol |
| 2 | FIRST_TWO | Rows 0 and 1 same, row 2 different |
| 3 | LAST_TWO | Rows 1 and 2 same, row 0 different |
| 4 | FIRST_LAST | Rows 0 and 2 same, row 1 different |

**Table 1: Filtering statistics for 9-bit relation codes.**

| Stage | Count | Percentage |
|:---|---:|---:|
| All non-zero 9-bit codes | 511 | 100% |
| Failed transitivity check | 384 | 75.1% |
| Passed (valid connection groups) | 127 | 24.9% |

### 4.3 Interface Compatibility and the 4-D Table

When concatenating blocks, the exit of block \(g\) and the entry of block \(g+1\) share the same physical column. Their interface states and equality patterns must be consistent. Specifically, two consecutive groups \(G_g\) and \(G_{g+1}\) are **compatible** if and only if all three conditions hold:

1. **Non-empty intersection:** \(e_{\text{out}}(G_g) \mathbin{\&} \, e_{\text{in}}(G_{g+1}) \ne 0\)
2. **Subset containment:** \(e_{\text{in}}(G_{g+1}) \subseteq e_{\text{out}}(G_g)\), i.e., \(e_{\text{out}}(G_g) \mathbin{|} \, e_{\text{in}}(G_{g+1}) = e_{\text{out}}(G_g)\)
3. **Pattern match:** \(p_{\text{out}}(G_g) = p_{\text{in}}(G_{g+1})\)

We precompute a four-dimensional Boolean table:

\[
T[e_{\text{out}}][e_{\text{in}}][p_{\text{out}}][p_{\text{in}}] \in \{0, 1\}
\]

of size \(8 \times 8 \times 5 \times 5 = 1{,}600\) entries. At runtime, compatibility of any two groups is answered in O(1) by a single table lookup.

**Table 2: Compatibility table statistics.**

| Metric | Value |
|:---|---:|
| Table dimensions | \(8 \times 8 \times 5 \times 5\) |
| Total entries | 1,600 |
| Compatible pairs | 95 |
| Fraction compatible | 5.9% |
| Average successors per group | ~7.0 |

### 4.4 Constrained Backtracking Enumeration

We enumerate all valid four-block sequences \((G_0, G_1, G_2, G_3)\) by backtracking. At each level \(g \in \{0,1,2,3\}\), we select a connection group and check compatibility with the previous group via the 4-D table. We also allow a special **null group** (all-zero encoding) at any position to represent columns where no payline continuation is active, enabling representation of patterns with matches shorter than 5.

---

**Algorithm 2: Valid Sequence Enumeration**

**Input:** Valid groups \(\mathcal{V}\), null group \(G_\emptyset\), compatibility table \(T\)  
**Output:** Set of valid sequences \(\mathcal{S}\)

1. \(\mathcal{S} \gets \emptyset\)
2. **procedure** Backtrack(\(\text{seq}[]\), \(g\)):
3. &emsp;**if** \(g = 4\) **then** \(\mathcal{S} \gets \mathcal{S} \cup \{\text{seq}\}\); **return**
4. &emsp;\(\mathcal{C} \gets\) **if** \(g = 0\) **then** \(\mathcal{V} \cup \{G_\emptyset\}\) **else** \(\{G \in \mathcal{V} \cup \{G_\emptyset\} \mid T[e_{\text{out}}(\text{seq}[g\!-\!1])][e_{\text{in}}(G)][p_{\text{out}}(\text{seq}[g\!-\!1])][p_{\text{in}}(G)] = 1\}\)
5. &emsp;**for each** \(G \in \mathcal{C}\) **do**
6. &emsp;&emsp;\(\text{seq}[g] \gets G\)
7. &emsp;&emsp;Backtrack(seq, \(g + 1\))
8. Call Backtrack(\([\,]\), 0)

---

**Table 3: Enumeration results.**

| Category | Count |
|:---|---:|
| All four groups non-null | 479,065 |
| At least one null group | 37,611 |
| **Total valid sequences** | **516,676** |

Each valid sequence maps to a unique 36-bit full encoding by concatenating the four 9-bit codes. The compression from the raw symbol space is:

\[
\frac{8^{15}}{516{,}676} \approx 6.81 \times 10^7
\]

### 4.5 Payline Matching

Each payline \(L = \langle (r_0, 0), \ldots, (r_4, 4) \rangle\) induces a 36-bit **payline mask** \(\mathbf{m}_L\) with exactly four bits set:

\[
m_{L,\, g \cdot 9 + r_g \cdot 3 + r_{g+1}} = 1 \quad \text{for } g \in \{0,1,2,3\}
\]

A payline is **matched at full length** by encoding \(\mathbf{B}\) if \(\mathbf{m}_L \mathbin{\&} \mathbf{B} = \mathbf{m}_L\) (bitwise AND). The **continuation length** \(\ell\) is determined by testing truncated masks from length 5 down to 2: the longest prefix whose mask is fully covered by \(\mathbf{B}\) gives \(\ell\).

### 4.6 Connected-Component Analysis and Symbol Assignment

Given a 36-bit encoding, we construct a graph over the 15 grid cells where an edge connects \((r_a, c)\) and \((r_b, c+1)\) if the corresponding bit is 1. Connected components of this graph represent groups of cells that must hold the same symbol. By assigning symbols to components (rather than individual cells) and computing payouts per assignment, we can:

- Count the number of distinct symbols needed;
- Enumerate all symbol assignments in \(|\Sigma|^k\) time, where \(k\) is the number of components;
- Solve the **inverse problem**: given a target payout, search for encodings and symbol assignments that achieve it.

---

## 5. Experiments

### 5.1 Setup

The algorithm is implemented in TypeScript (Node.js 18+, TypeScript 5) and executed on a single machine. The test configuration uses a 3 × 5 grid with 8 symbols and 40 classical paylines. The payout table follows a standard descending multiplier scheme (higher symbols pay more, longer runs pay more).

The precomputation pipeline consists of five stages:

1. Generate valid connection groups and compatibility table;
2. Generate payline connection-group chains for all 40 paylines;
3. Enumerate all valid four-block sequences (chunked storage);
4. Precompute connected-component statistics per chunk;
5. (Optional) Symbol assignment and payout search.

### 5.2 Results

**Table 4: Summary of experimental results.**

| Metric | Value |
|:---|---:|
| Valid connection groups | 127 (from 511 non-zero codes) |
| Compatibility table size | \(8 \times 8 \times 5 \times 5 = 1{,}600\) entries |
| Compatible group pairs | 95 (5.9%) |
| Paylines validated | 40 / 40 (100%) |
| Total valid encodings | 516,676 |
| &emsp;— all non-null | 479,065 |
| &emsp;— with null blocks | 37,611 |
| Generation time | 0.47 s |
| Generation throughput | \(\sim\!1.09 \times 10^6\) seq/s |
| Storage (chunked) | 60.7 MB (6 chunks) |
| Raw symbol space | \(8^{15} \approx 3.52 \times 10^{13}\) |
| **Compression ratio** | **\(\mathbf{\sim\!6.8 \times 10^7 : 1}\)** |

**Correctness and completeness.** All 127 valid connection groups pass the union-find transitivity check (Algorithm 1). All 40 paylines produce valid connection-group chains whose consecutive pairs are confirmed compatible by the 4-D table. The full set of 516,676 sequences is validated by the connected-component precomputation pipeline without contradictions, providing closed-loop verification.

**Table 5: Compression at each stage.**

| Stage | Space size | Cumulative ratio |
|:---|---:|---:|
| Raw symbol space \(8^{15}\) | \(3.52 \times 10^{13}\) | 1 : 1 |
| All 36-bit vectors \(2^{36}\) | \(6.87 \times 10^{10}\) | \(\sim\!512\) : 1 |
| Independent valid blocks \(127^4\) | \(2.60 \times 10^{8}\) | \(\sim\!1.35 \times 10^{5}\) : 1 |
| After compatibility filtering | 516,676 | \(\sim\!6.81 \times 10^{7}\) : 1 |

**Practical application.** We implement a target-payout pattern generator that, given a desired total payout, searches the precomputed encodings for candidates and applies connected-component symbol assignment. In testing, a target payout of 80 is achieved in approximately 0.26 seconds with at least one valid 3 × 5 symbol pattern returned.

### 5.3 Analysis

The transitivity filter eliminates 75.1% of non-zero 9-bit codes, consistent with the theoretical expectation that most arbitrary binary relations over 6 elements are not equivalence-compatible. The compatibility table further reduces the four-block combination space from \(127^4 \approx 2.6 \times 10^8\) to 516,676 — a factor of ~503 — reflecting the stringent interface constraints.

The two-stage compression architecture (transitivity → compatibility) yields a total ratio of \(\sim\!6.8 \times 10^7\), transforming an intractable enumeration problem into one solvable in under one second. The O(1) compatibility check and bitwise payline matching ensure that downstream analysis (payout computation, RTP estimation, target-payout search) operates efficiently over the compressed space.

Compared to RTP optimization methods [2–4] that search over reel-strip configurations, our approach provides a **complementary structural layer**: the 516,676 equivalence classes can serve as a pre-filtered candidate set for metaheuristic optimizers, potentially reducing their search space by orders of magnitude.

---

## 6. Discussion

**Scope and limitations.** The current formulation targets a fixed \(3 \times 5\) grid with left-to-right consecutive matching. Changes to the grid dimensions, number of symbols, or matching rules (e.g., scatter pays, cluster pays) would require regenerating the connection groups and compatibility table. However, the algorithmic framework — relation encoding, transitivity validation, compatibility table, backtracking enumeration — generalizes naturally to \(R \times C\) grids; only the group size and table dimensions change.

**Scalability.** For a \(4 \times 5\) grid, the single-block code grows to 16 bits (\(4 \times 4\)) with \(2^{16} = 65{,}536\) candidates before filtering. While the valid group count and combination count would increase, the precompute-once-query-many paradigm remains viable. Parallelization of the enumeration stage and chunked storage already handle the current scale; extending to larger grids is an engineering rather than fundamental challenge.

**Relation to equivalence reduction.** Our method can be viewed as a domain-specific instance of equivalence reduction in combinatorial search. Unlike general-purpose symmetry breaking [5], which adds predicates to a SAT/CSP formulation, we exploit the specific structure of adjacent-column relations in slot grids to design a specialized encoding and precomputation pipeline. This domain specificity is what enables the extreme compression ratio.

---

## 7. Conclusion

We presented a **relation encoding** method for compressing the pattern space of multi-line slot machines. By representing patterns as 36-bit vectors of adjacent-column equality relations and enforcing transitivity and interface compatibility constraints, the \(8^{15} \approx 3.52 \times 10^{13}\) symbol space is reduced to 516,676 structurally distinct equivalence classes — a compression ratio of approximately \(6.8 \times 10^7 : 1\). The precomputation yields 127 valid connection groups and a four-dimensional compatibility table; all 40 standard paylines are fully compatible. Generation throughput exceeds \(10^6\) sequences per second, and the system supports practical applications including target-payout pattern retrieval.

Future work includes: (1) extending the framework to larger grids (\(4 \times 5\), \(5 \times 5\)) and alternative matching rules; (2) integrating the compressed equivalence classes as a candidate space for metaheuristic RTP optimizers; and (3) formal analysis of the theoretical bounds on the number of valid connection groups as a function of grid dimensions.

---

## References

[1] C. Barboianu, *The Mathematics of Slots: Configurations, Combinations, Probabilities*. Craiova, Romania: INFAROM Publishing, 2013.

[2] T. Balabanov, I. Zankinski, and B. Shumanov, "Slot machine RTP optimization and symbols wins equalization with discrete differential evolution," in *Proc. Large-Scale Scientific Computing (LSSC)*, Lecture Notes in Computer Science, vol. 9374. Springer, 2015, pp. 210–217.

[3] P.-A. Kamanas, A. Sifaleras, and N. Samaras, "Slot machine RTP optimization using variable neighborhood search," *Mathematical Problems in Engineering*, vol. 2021, Art. no. 8784065, 2021.

[4] Y.-S. Chen, C.-H. Chen, and S.-T. Cheng, "Embedding symbol algorithm for fast hit rate convergence in slot machine games," in *Proc. IEEE Int. Conf. Consumer Electronics-Taiwan (ICCE-TW)*, 2017, pp. 307–308.

[5] J. Crawford, M. Ginsberg, E. Luks, and A. Roy, "Symmetry-breaking predicates for search problems," in *Proc. 5th Int. Conf. Principles of Knowledge Representation and Reasoning (KR)*, 1996, pp. 148–159.

[6] M. Ball and R. C. Holte, "The compression power of symbolic pattern databases," in *Proc. 18th Int. Conf. Automated Planning and Scheduling (ICAPS)*, 2008, pp. 2–9.
