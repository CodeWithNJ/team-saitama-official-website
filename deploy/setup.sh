#!/usr/bin/env bash
# Sets up the VPS (Ubuntu 26.04). Safe to run again, also to install a changed file.
#
#   setup.sh             the server and the preview site
#   setup.sh --live      also the public site. Point the domain at the VPS first.
#   setup.sh --lock-ssh  turn off root and password logins. Only works when run
#                        by the administrator through sudo, which proves that
#                        their own login works.
set -euo pipefail
umask 022

admin=neeraj
here=$(cd "$(dirname "$0")" && pwd)

if [[ $EUID -ne 0 ]]; then
  echo "Run this as root or with sudo." >&2
  exit 1
fi

case "${1:-}" in
  "" | --live) ;;
  --lock-ssh)
    # The login user is set by SSH and stays the same through su and sudo.
    if [[ "${SUDO_USER:-}" != "$admin" || "$(cat /proc/self/loginuid)" != "$(id -u "$admin")" ]]; then
      echo "Log in over SSH as $admin and run this with sudo, so that nobody gets locked out." >&2
      exit 1
    fi
    config=/etc/ssh/sshd_config.d/00-saitama.conf
    backup=$(mktemp)
    if [[ -e "$config" ]]; then cp "$config" "$backup"; fi
    install -m 644 "$here/system/sshd.conf" "$config"
    settings=$(sshd -T || true)
    if ! grep -qx "permitrootlogin no" <<<"$settings" || ! grep -qx "passwordauthentication no" <<<"$settings"; then
      if [[ -s "$backup" ]]; then install -m 644 "$backup" "$config"; else rm "$config"; fi
      echo "sshd didn't take the new settings, so nothing was changed." >&2
      exit 1
    fi
    rm "$backup"
    systemctl try-reload-or-restart ssh
    echo "Only $admin can log in now, with a key. Test it in a second window before closing this one."
    exit 0
    ;;
  *)
    echo "Unknown option: $1" >&2
    exit 1
    ;;
esac

echo "== Packages"
export DEBIAN_FRONTEND=noninteractive
timedatectl set-timezone Asia/Kolkata
install -m 644 "$here/system/apt.conf" /etc/apt/apt.conf.d/60saitama
apt-get update -q
apt-get install -qy ca-certificates curl git gpg ufw unattended-upgrades
caddy_source=https://dl.cloudsmith.io/public/caddy/stable
key=$(mktemp)
curl -fsSL "$caddy_source/gpg.key" | gpg --dearmor --yes -o "$key"
install -m 644 "$key" /usr/share/keyrings/caddy-stable-archive-keyring.gpg
rm "$key"
curl -fsSL "$caddy_source/debian.deb.txt" -o /etc/apt/sources.list.d/caddy-stable.list
apt-get update -q
apt-get install -qy caddy

echo "== Administrator"
if ! id "$admin" >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash "$admin"
fi
usermod -aG adm "$admin" # may read the logs
if [[ ! -s "/home/$admin/.ssh/authorized_keys" ]]; then
  if [[ ! -s /root/.ssh/authorized_keys ]]; then
    echo "root has no SSH key to copy to $admin. Add one in hPanel first." >&2
    exit 1
  fi
  install -d -m 700 -o "$admin" -g "$admin" "/home/$admin/.ssh"
  install -m 600 -o "$admin" -g "$admin" /root/.ssh/authorized_keys "/home/$admin/.ssh/authorized_keys"
fi
# There is no password to ask for: the SSH key is the only way in.
rule=$(mktemp)
echo "$admin ALL=(ALL) NOPASSWD:ALL" >"$rule"
visudo -cqf "$rule"
install -m 440 "$rule" /etc/sudoers.d/saitama
rm "$rule"

echo "== Firewall"
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443
ufw --force enable

echo "== Releases"
if ! id site >/dev/null 2>&1; then
  useradd --system --home-dir /srv/saitama --no-create-home --shell /usr/sbin/nologin site
fi
install -d -m 755 -o site -g site /srv/saitama
install -m 755 "$here/fetch-release.sh" /usr/local/bin/fetch-release
install -m 644 "$here/system/fetch-release@.service" "$here/system/fetch-release@.timer" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now fetch-release@live.timer fetch-release@preview.timer

echo "== Web server"
caddy validate --config "$here/caddy/Caddyfile" --adapter caddyfile
install -d -m 755 /etc/caddy/sites
install -m 644 "$here/caddy/Caddyfile" /etc/caddy/Caddyfile
install -m 644 "$here/caddy/sites/preview.caddy" /etc/caddy/sites/
if [[ "${1:-}" == --live || -e /etc/caddy/sites/live.caddy ]]; then
  install -m 644 "$here/caddy/sites/live.caddy" /etc/caddy/sites/
fi
systemctl enable --now caddy
systemctl reload caddy

echo "Done. On a new server, the next step is --lock-ssh: see docs/architecture.md."
