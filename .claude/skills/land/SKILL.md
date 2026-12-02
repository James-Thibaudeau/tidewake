---
name: land
description: Land a finished Tidewake change on main — commit what's left, push, open the PR if there isn't one, merge it with a merge commit, then delete the branch locally and on origin, stop its preview server and remove its worktree. Use only when the user asks for it, by /land or in words like "merge and clean up", "commit, PR, merge", "merge it and delete the branch", "I merged it, clean up" or "commit and open a PR" (no-merge). Never on your own initiative.
argument-hint: "[PR number] [no-merge]"
---

# Land a change

The user asking for this is the go-ahead CLAUDE.md wants before committing,
merging and deleting: don't ask again for those. Do stop and ask if anything
below looks wrong (checks fail, the branch has someone else's commits, the PR
has conflicts, the work isn't finished).

Arguments: `$ARGUMENTS`. A number is the PR to land (otherwise the current
branch's). `no-merge` stops after the PR is open (for "commit and open a PR",
or when the user wants to merge it on GitHub themselves).

## 1. Where are we

Run these as separate, plain commands (a worktree session refuses compound
git commands):

```bash
git branch --show-current
git status --short
gh pr view --json number,state,url,title,headRefName,mergeable
```

- On `main` with changes: make a branch first (`feature/…`, `fix/…`,
  `chore/…`), named for the change.
- PR already `MERGED` (the user merged it on GitHub): skip to step 4.
- PR `CLOSED`, or `mergeable` is `CONFLICTING`: stop and tell the user.

## 2. Commit and check

- `node tools/check.mjs`. If it fails, stop and show the failing group.
- Does the diff (`git diff origin/main...HEAD --stat` plus uncommitted work)
  update `docs/STATUS.md`? If not, add the line for this change before
  committing. A design that has now fully shipped moves from
  `docs/feature-plan.md` to `docs/shipped-plans.md` in the same PR.
- Commit what's left with a message in the repo's style (`git log --oneline -15`):
  plain words, what changed for the player.
- `git branch --show-current` again right before pushing, then
  `git push -u origin HEAD:refs/heads/<branch>`.

## 3. PR and merge

- No PR yet: `gh pr create` with a short title and a body that says what changed,
  how it was checked (check groups, browser, gallery sheets) and what nobody has
  tried yet (sound nobody has listened to, things only a playtest shows). End
  the body with the attribution line from the session's instructions.
- `no-merge`: stop here and give the PR link and how to test it
  (`python3 tools/serve.py`, the URL, the `tidewake.debug` lines that reach the
  change).
- Otherwise `gh pr merge <n> --merge`. Don't pass `--delete-branch`: from a worktree
  it tries to check out `main`, which the main checkout already has.

## 4. Clean up

In this order (git won't delete a branch a worktree still has checked out):

1. Stop this worktree's preview server: `preview_list`, then `preview_stop` for
   the one serving this worktree. Leave other sessions' servers alone.
2. Delete the remote branch: `git push origin --delete <branch>` (fine if
   GitHub already did).
3. Remove the worktree:
   - If this session is inside it, use `ExitWorktree` with `action: "remove"`.
   - Otherwise, from the main checkout:
     `git worktree remove .claude/worktrees/<name>` then `git worktree prune`.
   - Only your own. A `locked` worktree in `git worktree list` belongs to a running session.
4. `git fetch origin`, check the branch is merged
   (`git merge-base --is-ancestor <branch> origin/main`), then `git branch -d <branch>`.
   If `-d` refuses, stop and say why; never `-D` without asking.
5. Bring the main checkout up to date only if it is on `main` and clean
   (`git -C <main checkout> status --short` is empty): `git -C <main checkout> pull --ff-only`.
   Otherwise say it's behind and leave it: other sessions use it.

## 5. Report

Three lines at most: the PR link and that it's merged, what was removed (branch,
worktree, server), and anything left over (main checkout not pulled, a check
the user still needs to play or listen to).
