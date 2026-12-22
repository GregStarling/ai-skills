# Working in a disposable copy

## Make the copy

A Git clone drops uncommitted work and can push back to the original. A linked
worktree shares its stash and branches. A plain `cp -R` keeps credentials and
links to live data. From the root of a Git project, use this instead:

```sh
copy=$(mktemp -d "${TMPDIR:-/tmp}/audit.XXXXXX")
git ls-files -z -co --exclude-standard |
  while IFS= read -r -d '' f; do
    if [ -f "$f" ] || [ -L "$f" ]; then printf './%s\0' "$f"; fi
  done |
  tar --null --exclude .git -cf - -T - | tar -xf - -C "$copy"
find "$copy" \( -type l -o -name '.env*' \) -print
printf 'Copy: %s\n' "$copy"
```

`$copy` may be empty in your next command, and `cd ""` stays in the real
project. Use the printed full path every time, and check `pwd` is inside the
copy before you break anything.

The recipe works in bash and zsh. It leaves out Git history, ignored files,
submodules and nested repositories. If you need one of those repositories,
repeat the recipe from its root and move the result into the copy. Outside Git,
copy the folder without credentials. Either way, before running anything in the
copy:

- Replace each link that points outside the copy, and any real data file, with
  fake data. Give each listed environment file fake values.
- Search the copy for live hosts, keys and absolute paths back to the original.
  Point them at fakes. If you can't, don't run that part; report it as not
  covered.
- Copy or reinstall dependencies; never link to the original's. If checks need
  Git, run `git init` in the copy.
- Read each command before you run it, then run it without your own logins or
  variables: `env -i PATH="$PATH" HOME="$(mktemp -d)" NO_COLOR=1 <command>`.

## Break one thing at a time

1. Run the checks unbroken and note the passes and failures. Failures already
   there prove nothing.
2. Make one break that the checks must catch. If they stay green, they aren't
   testing the copy, or need a rebuild. Fix that before going on.
3. Change one meaningful behaviour, confirm the file changed, rebuild if needed
   and run the checks. Only a new failure counts as caught. Missing output or
   a crash on startup counts as neither caught nor green.
4. Restore the file and see the baseline again before the next break.

## Clean up

Rewrite each proof command to run from the project root without the copy. Make
it set its own throwaway data, because the project's settings may point at live
data. If it can't, report the output you saw and say it came from the copy.

Before sending the report, stop only the processes you started and delete the
copy by its full path. If the host blocks that, don't work around it; give the
user the path. Check that the original's `git status` hasn't changed.
