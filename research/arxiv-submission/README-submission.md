# arXiv Submission Guide

## Files

- `main.tex` — Complete LaTeX source, ready for arXiv upload.

## Step-by-Step Submission

### 1. Create an arXiv Account

Go to https://arxiv.org/user/register and register. You'll need:
- An email address (institutional preferred, but not required)
- ORCID (optional but recommended)

### 2. (First-time) Get Endorsement

arXiv requires endorsement for first-time submitters in most categories.
- Recommended category: **cs.AI** (Artificial Intelligence) or **cs.GT** (Computer Science and Game Theory)
- Alternative: **math.CO** (Combinatorics)
- If you know someone who has published on arXiv in these categories, ask them to endorse you
- arXiv may auto-endorse based on your institutional email

### 3. Verify the Paper Compiles

**Option A — Overleaf (recommended, no local install):**
1. Go to https://www.overleaf.com
2. New Project → Upload Project → upload `main.tex`
3. Click "Recompile" — verify PDF renders correctly
4. Fix author name/affiliation in the `\author{}` block

**Option B — Local (requires MacTeX):**
```bash
brew install --cask mactex-no-gui
# restart terminal, then:
cd research/arxiv-submission
pdflatex main.tex
pdflatex main.tex   # run twice for references
```

### 4. Update Author Info

In `main.tex`, replace line:
```latex
\author{
  Anonymous Author \\
  \textit{Affiliation} \\
  \texttt{email@example.com}
}
```
with your real name, affiliation, and email.

### 5. Submit to arXiv

1. Go to https://arxiv.org/submit
2. Choose category: **cs.AI** or **cs.GT**
3. Upload `main.tex` (arXiv compiles LaTeX server-side)
4. Fill in metadata:
   - **Title:** Relation Encoding for Search Space Compression in Multi-Line Slot Machines
   - **Authors:** (your name)
   - **Abstract:** (copy from paper)
   - **Comments:** 10 pages, 6 tables, 2 algorithms
   - **ACM-class:** I.2.8 (Problem Solving, Control Methods, and Search)
   - **MSC-class:** 68T20, 05A15
5. Preview the compiled PDF
6. Submit

### 6. After Submission

- arXiv assigns an ID like `2602.XXXXX`
- Paper appears on arXiv within ~24 hours (next business day)
- You receive an email with the permanent URL
- You can update the paper later with new versions

## Category Recommendations

| Category | Code | Why |
|---|---|---|
| **Primary** | cs.AI | Combinatorial search space compression, precomputation |
| Cross-list | cs.GT | Game theory / gaming application |
| Cross-list | math.CO | Combinatorics of equivalence classes |

## Notes

- arXiv is a **preprint server**, not a peer-reviewed journal
- You can still submit to a conference/journal after posting on arXiv
- Most CS venues (IEEE, ACM) allow arXiv preprints
