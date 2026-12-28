#!/usr/bin/env bash
# Puts the newest files of a hosting branch online: fetch-release.sh live|preview
#
# Each release gets its own folder, and "current" points at the one being served.
# If anything fails, "current" stays as it was.
set -euo pipefail
umask 022

name=${1:?Usage: fetch-release.sh live|preview}
branch="refs/heads/hosting-$name"
repository=${SITE_REPOSITORY:-https://github.com/CodeWithNJ/team-saitama-official-website.git}
base="${SITE_ROOT:-/srv/saitama}/$name"
export GIT_TERMINAL_PROMPT=0

newest=$(git ls-remote "$repository" "$branch" | cut -f1)
if [[ -z "$newest" ]]; then
  echo "The branch hosting-$name doesn't exist yet."
  exit 0
fi
if [[ "$(readlink "$base/current" || true)" == "releases/$newest" ]]; then
  exit 0
fi

mkdir -p "$base/releases"
work=$(mktemp -d "$base/releases/.new.XXXXXX")
trap 'rm -rf "$work"' EXIT

git init --quiet --bare "$work/git"
git -C "$work/git" fetch --quiet --depth=1 "$repository" "$branch"
commit=$(git -C "$work/git" rev-parse FETCH_HEAD)
release="$base/releases/$commit"

if [[ ! -d "$release" ]]; then
  mkdir "$work/files"
  git -C "$work/git" archive "$commit" | tar -x -C "$work/files"
  for file in index.html 404.html; do
    if [[ ! -s "$work/files/$file" ]]; then
      echo "Release $commit has no $file, so it was not used." >&2
      exit 1
    fi
  done
  # On disk before it is used, so that a power cut can't leave empty files.
  sync -f "$work/files"
  mv "$work/files" "$release"
fi

# Renaming a link over another replaces it in one step.
touch "$release"
ln -s "releases/$commit" "$work/current"
mv -T "$work/current" "$base/current"
echo "Now serving $commit on $name."

# Keep the newest five, and remove what an interrupted run left behind.
find "$base/releases" -mindepth 1 -maxdepth 1 -name '.new.*' -mmin +1440 -exec rm -rf {} +
find "$base/releases" -mindepth 1 -maxdepth 1 -type d ! -name '.*' -printf '%T@ %p\n' |
  sort -rn | tail -n +6 | cut -d' ' -f2- | xargs -r rm -rf --
