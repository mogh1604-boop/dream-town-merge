#!/usr/bin/env bash
# Read-only inventory for an existing Linux VPS. This script makes no changes.
set -u

printf '\n=== Ghazamaza VPS preflight (read-only) ===\n'
printf 'Collected at: '; date -Is 2>/dev/null || date
printf '\n--- OS / kernel ---\n'
(cat /etc/os-release 2>/dev/null | sed -n '1,8p') || true
uname -a 2>/dev/null || true
printf '\n--- CPU / memory ---\n'
(getconf _NPROCESSORS_ONLN 2>/dev/null || true)
(free -h 2>/dev/null || true)
printf '\n--- disk ---\n'
(df -hT / /opt 2>/dev/null || df -hT / 2>/dev/null || true)
printf '\n--- listening TCP/UDP ports ---\n'
(ss -tulpen 2>/dev/null || ss -tulpn 2>/dev/null || true)
printf '\n--- running systemd service names ---\n'
(systemctl list-units --type=service --state=running --no-legend 2>/dev/null | awk '{print $1}' | sort || true)
printf '\n--- Docker / Compose ---\n'
if command -v docker >/dev/null 2>&1; then
  docker --version 2>/dev/null || true
  docker compose version 2>/dev/null || true
  printf '\nRunning containers (names/images/ports only):\n'
  docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}' 2>/dev/null || true
else
  printf 'Docker is not installed.\n'
fi
printf '\n--- firewall status ---\n'
if command -v ufw >/dev/null 2>&1; then ufw status 2>/dev/null || true; else printf 'ufw not installed.\n'; fi
printf '\n=== End of read-only report ===\n'
printf 'No services, ports, firewall rules, files, or containers were changed.\n'
