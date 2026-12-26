#!/bin/sh
# Installs the Blood release this repository is written for into ~/.blood, for CI.
set -eu
version=0.0.23
sum=22bc7b4896607dfc0d69dab91db54416b94367b81646e77d12054f682866ec9a
file="$(mktemp)"
curl -fsSL --retry 3 -o "$file" "https://github.com/anomalyco/blood/releases/download/v$version/blood-$version-linux-x86_64.tar.gz"
echo "$sum  $file" | sha256sum --check --quiet
mkdir -p "$HOME/.blood/bin"
tar -xzf "$file" -C "$HOME/.blood/bin"
"$HOME/.blood/bin/blood" --version
