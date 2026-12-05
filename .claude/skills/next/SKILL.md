---
name: next
description: Recommend what to build next in Tidewake from docs/feature-plan.md and docs/STATUS.md, what can run in parallel, and which model and effort suits each piece; then start them on the user's word. Use for /next, or when the user asks "what should we do next", "what's next in the feature plan", "what can be done in parallel", "what's the biggest item" or similar.
argument-hint: "[parallel | small | biggest]"
---

# What's next

Answer from the docs' structure, not their full text: `feature-plan.md` is
about 1,100 lines and `STATUS.md` over 3,000, and a whole read costs every later
turn of the session. Read only the lines named below and the sections of the
candidates you end up recommending.

Arguments: `$ARGUMENTS`. `parallel`: lead with what can run at once.
`small`: only things a short session can finish (e.g. when usage is low).
`biggest`: size the open items and say which is largest.

## 1. What's open

```bash
sed -n 1,20p docs/feature-plan.md
grep -n '^#' docs/feature-plan.md
grep -n '^## \|- \[ \]' docs/STATUS.md
```

- The plan's intro lists what hasn't shipped; its headings give each phase's
  sections, including a "Phase N in smaller PRs" list of the next PR-sized steps.
- In STATUS, `- [ ]` lines under "Next up" are planned steps not done yet;
  under "Known issues" they are open bugs (small, good for a short session).
- If the user @-mentioned `docs/feature-plan.md`, it's already in context: use
  it, don't read it again.

## 2. What's already moving

```bash
git fetch origin
gh pr list --state open --json number,title,headRefName
git worktree list
```

Leave out anything with an open PR or a worktree named for it; mention it as
"in flight". Read the "in smaller PRs" section of a candidate phase
(`sed -n <start>,<end>p` from the heading numbers) to see the order its steps
must land in and what each depends on.

## 3. Recommend

Keep it short:

- **One top pick** and why (it unblocks others, it's next in its phase's order,
  or it fixes something the user hit while playing).
- **What can run at the same time**, as a short list. Two pieces can run in
  parallel only if neither needs the other's result and they don't edit the same
  files (watch the shared ones: `world.js`, `game.js`, `save.js`, `config.js`,
  `tools/check.mjs`, `docs/STATUS.md`; STATUS conflicts are easy to fix, the code
  ones aren't).
- **A model and effort for each**, from what the work is:
  - Fable 5.2, high: new levels, art and look-dev, music, hard game feel.
  - Opus 5.5, high: systems, saves, checks, tricky bugs.
  - Opus 5.5 or Sonnet 5.5, medium: docs and specs, small fixes, known
    issues, moving shipped designs to `shipped-plans.md`.
- Anything that has to wait, and what it's waiting for.

End with one question: which to start, and here or in new sessions.

## 4. Start them (only on the user's yes)

- **Here:** go ahead in a worktree named for the step, per CLAUDE.md.
- **In new sessions:** one `start_session` per piece, `context: "fresh"`,
  its own worktree. Each brief names: the plan section to build (heading and line
  numbers in `docs/feature-plan.md`), the "in smaller PRs" step it is, the files
  it's likely to touch, which sibling sessions run at the same time and the
  files to stay out of, and what done looks like: `node tools/check.mjs` passes,
  the relevant browser or gallery checks are done, STATUS updated, PR open but
  not merged (the user plays it first). Pass the suggested model if the tool
  takes one, and tell the user any effort level it can't set for them.
