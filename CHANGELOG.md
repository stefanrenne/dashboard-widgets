# Changelog

Changes to the widget collection. Each widget also has its own `version` in its widget.yaml.

## [Unreleased]

### Added
- `calendar`: birthdays of your contacts as integrations: `icloud-birthdays` (iCloud Contacts),
  `carddav-birthdays` (another CardDAV server) and `google-birthdays` (Google Contacts, the same
  OAuth client as Google Calendar). A birthday is an all-day event with a cake and the age they
  turn. `view: agenda` with `days: 1` shows only today, each event large.
- `calendar`: an *arr integration needs only its type (needs the dashboard's next release):
  `- type: sonarr` takes the Sonarr service on the dashboard, its url and key; `service_name`
  picks one of several. Items link to the service's `href` when `baseUrl` is not set.
- `calendar`: an `integrations` entry takes `provider: <name>` (needs the dashboard's next
  release), so one Apple ID in settings.yaml `providers` serves every card and integration
  (`- type: icloud-calendar` with `provider: icloud`).
- `calendar`: its docs page describes every key of an `integrations` entry in a table of its
  own, and shows `view: agenda` in an image too.

### Changed
- `calendar`: the integration types `icloud`, `caldav` and `google` are now `icloud-calendar`,
  `caldav-calendar` and `google-calendar`; the old names still work. The agenda counts its days
  in `timezone`.
- `calendar`: items an *arr already has a file of are no longer dimmed; `dimDone: true` dims
  them again.
- `calendar`: the filter attribute `eventsToday` becomes `events`, the number of events the card
  shows: the agenda's list (at most `maxEvents`), or the month in view's. A `filter:` on
  `widget.eventsToday` names `widget.events` now (`filter: widget.events > 0` hides an empty card).
- `calendar`: `showName` and `unmonitored` go on the integration itself (`- type: ical`,
  `showName: true`), no longer under `params`; homepage's `params: { showName: true }` still works.

### Removed
- `contacts`: its birthdays are `calendar` integrations now. A `contacts` card becomes a
  `calendar` with `view: agenda`, `days` and `maxEvents` (for `maxItems`), and an integration
  `icloud-birthdays`, `carddav-birthdays` or `google-birthdays` (for `icloud`, `carddav`, `google`).

## [0.26.0] - 2026-12-29

### Added
- `calendar`, `contacts`: `type: google` for Google Calendar (the calendars ticked in its list,
  or those named in `calendars`) and the birthdays of Google Contacts, with an OAuth client of
  your own and a refresh token (`clientId`, `clientSecret`, `refreshToken`; one serves both
  widgets). The widgets renew the access token themselves; a revoked or expired refresh token
  shows as `Google token answered 400 (invalid_grant)`. The READMEs walk through the Google Cloud
  console and the OAuth 2.0 Playground.

## [0.25.0] - 2026-12-29

### Added
- `contacts`: with `days: 1` only today's birthdays, each large with a cake and the age they
  turn ("Turns 36 today"), or "No birthdays today", instead of the list.

## [0.24.0] - 2026-12-29

### Added
- `contacts`: a new widget with the coming birthdays of your contacts, from iCloud Contacts
  (`type: icloud`) or another CardDAV server (`type: carddav`): the name, the age they turn when
  the year is known (not for Apple's stand-in year 1604, or any year before 1800) and the day,
  today's marked. The Birthdays calendar of an iPhone or Mac is made from Contacts by the device,
  so it is not in iCloud's calendars. `view: birthdays` (the default; the first view), `days`
  (default a year) and `maxItems`.
- `calendar`: `type: icloud`, CalDAV at iCloud without a url, next to `type: caldav` for other
  servers (`caldav` without a url still goes to iCloud).
- `calendar`: `days` sets how far ahead `view: agenda` lists (default 62, as before; at most 400).

## [0.23.0] - 2026-12-23

### Added
- `calendar`: CalDAV integrations (`type: caldav`) for Apple iCloud (the default url), Nextcloud,
  Fastmail and other CalDAV servers, with a username and (for iCloud) an app-specific password.
  The widget finds the account's event calendars itself (reminder lists left out), in their own
  colours, or only those named in `calendars`; shared calendars come along. Nothing has to be
  made public, as for an iCal link. The calendars are looked up once an hour.

### Fixed
- `calendar`: a changed occurrence of a repeating event (`RECURRENCE-ID`, e.g. one meeting moved
  to another day) replaces that occurrence instead of showing next to it, in iCal feeds too.

## [0.22.1] - 2026-12-21

### Fixed
- `tailscale`: the test token in its fixture no longer looks like a Tailscale API key
  (`tskey-api-...`), which GitHub's secret scanning reported as a leaked key. It was made up.

## [0.22.0] - 2026-12-21

### Added
- `tailscale`: an OAuth client (`clientId`, `clientSecret`) instead of an API access token. It
  does not expire, as an access token does after at most 90 days; the widget gets a short-lived
  token for it itself, keeps it until it expires and renews it on a 401. `key` still works.

## [0.21.0] - 2026-12-19

### Changed
- `docker-logs`: an entry of several lines stays together: indented lines (a stack trace, a
  JSON body) and lines of only brackets belong to the line before them, which gives the entry its
  level. A JSON body with `"severity": "error"` under a `[Warn]` line is part of that warning,
  no error of its own. `lines` counts entries; empty lines are left out.
- `docker-logs`: the short level words of Go and .NET loggers: `ERR` is an error, `WRN` a warning
  (`WRN ... 404 Client Error` is no error), `INF`, `debug`, `DBG` and `trace` count as info.

## [0.20.2] - 2026-12-14

### Fixed
- `docker-logs`: the level word that comes first in a line decides its level, so
  `[Warn] HTTP Error 400` and `WARN: Error when processing` are warnings rather than errors;
  logrus' `ERRO` counts as an error.

## [0.20.1] - 2026-12-14

### Added
- `docker-logs`: the filter attribute `lines`, the number of lines shown, so the widget can hide
  while there is nothing to show: `filter: widgets.docker-logs.lines == 0` on the widget.

## [0.20.0] - 2026-12-14

### Changed
- `docker-logs`: the `filter` option is replaced by `level` (`all`, `info`, `warn`, `error`): only
  the lines of that log level or higher, with `warnPattern` and `infoPattern` next to
  `errorPattern`. A widget's `filter:` is now the dashboard's again: it hides the widget.
- `docker-logs`: `maxAge` (`30m`, `24h`, `7d`) shows only lines of at most that age, such as the
  errors of the last day with `level: error`.
- `docker-logs`: Docker is always a server of docker.yaml; the `url`, `socket`, `tlsCa`, `tlsCert`
  and `tlsKey` options are gone, and there is no default socket any more.

## [0.19.0] - 2026-12-14

### Changed
- `docker-logs`: reaches Docker through the servers in docker.yaml, as a service's `container:`
  does: the service's `server:` or the only server, or `server: <name>` in the widget; `url` and
  `socket` stay for a Docker elsewhere. Needs a dashboard with `connection: docker` in its widget
  API (0.29.0 or newer); an older one uses the default socket, or says so for `server:`.

### Fixed
- `docker-logs`: a failed refresh (a wrong `url`, a container Docker does not know) shows its
  message on the card; the card stayed empty.

## [0.18.0] - 2026-12-14

### Added
- `docker-logs`: the last lines of one container's log in a small panel, newest at the bottom,
  with error lines marked (`attention` and `errors` for a service's `filter:`); options to
  filter on a text or regex, show only stderr and show Docker's timestamps.

### Changed
- The widgets part of the documentation site (getdashboard.dev/widgets/) is published from here,
  with its own releases and version menu: its home page and the catalogue of widget packages by
  others are in `docs/` (they were in the dashboard repository).

## [0.17.0] - 2026-11-11

### Changed
- `homebridge`, `slskd`, `tailscale`: their yes/no filter attributes are booleans under the
  names the collection's other widgets use (`shelly.update`, `sabnzbd.paused`); the cards and
  `fields:` stay the same.
- `homebridge`: `widget.updates == 'updateAvailable'` becomes `widget.update`.
- `slskd`: `widget.updateStatus == 'updateAvailable'` becomes `widget.update`.
- `tailscale`: `widget.update_available == 'yes'` becomes `widget.update`,
  `widget.is_external == 'yes'` becomes `widget.external` and `widget.authorized == 'yes'`
  becomes `widget.authorized`.

## [0.16.0] - 2026-11-11

### Changed
- `openmeteo`, `openweathermap`: coordinates from the page are rounded to two decimals (as
  their `client.js` sends them) and checked; at most 50 locations are cached.
- `button`: its README says that `inheritEnv: true` no longer passes `DASHBOARD_VAR_*` /
  `DASHBOARD_FILE_*` (the dashboard's widget worker leaves them out).
- `button`: `script`, `command`, `user` and `inheritEnv` are `discoverable: false`: a button from
  a Docker label or Kubernetes annotation opens a link but runs nothing. Older dashboards ignore it.
- `button`: its README names the dashboard's admin password (formerly the action password,
  `DASHBOARD_ACTION_PASSWORD`), which can be in its settings.yaml, and its login page.

### Added
- `images:` in widget.yaml: the Docker images the dashboard's setup wizard recognises a service by, where the image's name is not the widget's id (`plexinc/pms-docker` for `plex`): `adguard`, `authentik`, `channelsdvrserver`, `emby`, `firefly`, `gitlab`, `gotify`, `immich`, `jdownloader`, `komodo`, `minecraft`, `mylar`, `npm`, `omada`, `plantit`, `plex`, `portainer`, `pterodactyl`, `pyload`, `seerr`, `speedtest`, `suwayomi`, `swagdashboard`, `tandoor`, `technitium`, `trilium`, `unifi`, `uptimekuma`, `urbackup`, `whatsupdocker`, `yourspotify`.

## [0.15.0] - 2026-11-04

### Added
- `button` with `user: root` asks for the dashboard's action password by default (`confirmWhen`
  in widget.yaml), once the dashboard has `DASHBOARD_ACTION_PASSWORD`; `confirm: password`,
  `always` or `none` on the entry changes that. Needs Dashboard 0.22.0; older ones ignore it.

## [0.14.0] - 2026-11-04

### Added
- Filter attributes with the raw value behind a formatted block, so a filter can compare numbers
  instead of "2d 4h" or "1.2 TB" text. Hours since start, `uptimeHours`: `diskstation`, `frigate`, `fritzbox`, `mikrotik`, `openwrt`,
  `glances` (with `uptime: true`), `truenas`, `unifi`, `uptimerobot` (also `hoursSinceDown`). Rates in MB/s: `fritzbox` `down`/`up`,
  `jdownloader` `downloadSpeed`, `nzbget` `rate`, `pyload` `speed`, `qui` and `rutorrent`
  `download`/`upload`. Sizes in GB: `backrest` `bytes_added_30`, `immich` `storage`, `jdownloader`
  `downloadBytesRemaining`, `maintainerr` `reclaimable`, `nextcloud` `freespace`, `nzbget` `remaining`,
  `unifi-drive` `available` (and `usedPercent`). Times: `headscale` and `tailscale` `hoursSinceSeen`,
  `tailscale` `daysUntilExpiry`, `ntfy` `hoursSinceMessage`, `apcups` and `sabnzbd` `timeleft` in minutes.

### Changed
- Filter attributes say what the value is and its unit ("movies monitored, released and not downloaded", "memory in use, in %") instead of the block's label, on the widgets' pages: `adguard`, `apcups`, `arcane`, `argocd`, `atsumeru`, `audiobookshelf`, `authentik`, `autobrr`, `azuredevops`, `backrest`, `bazarr`, `beszel`, `booklore`, `bookorbit`, `caddy`, `calibreweb`, `changedetectionio`, `channelsdvrserver`, `checkmk`, `cloudflared`, `crowdsec`, `deluge`, `dispatcharr`, `dockhand`, `downloadstation`, `duplicati`, `esphome`, `evcc`, `fileflows`, `flood`, `freshrss`, `frigate`, `fritzbox`, `gamedig`, `gatus`, `gitea`, `gitlab`, `glances`, `gluetun`, `gotify`, `grafana`, `hdhomerun`, `headscale`, `healthchecks`, `homebox`, `homebridge`, `http-status`, `immich`, `jackett`, `jdownloader`, `jellystat`, `karakeep`, `kavita`, `komga`, `komodo`, `kopia`, `kubernetes`, `kubernetes-pods`, `lidarr`, `linkwarden`, `longhorn`, `lubelogger`, `mailcow`, `maintainerr`, `mastodon`, `mealie`, `medusa`, `mikrotik`, `minecraft`, `miniflux`, `moonraker`, `mylar`, `myspeed`, `netalertx`, `netbird`, `netdata`, `nextcloud`, `nextdns`, `npm`, `ntfy`, `octoprint`, `omada`, `ombi`, `opendtu`, `openmediavault`, `openmeteo`, `openweathermap`, `openwrt`, `opnsense`, `paperlessngx`, `peanut`, `pfsense`, `photoprism`, `pihole`, `ping`, `plantit`, `plex`, `portainer`, `prometheus`, `prowlarr`, `proxmoxbackupserver`, `pterodactyl`, `pyload`, `qbittorrent`, `qnap`, `qui`, `radarr`, `readarr`, `resources`, `romm`, `rutorrent`, `sabnzbd`, `scrutiny`, `seerr`, `slskd`, `sonarr`, `sparkyfitness`, `speedtest`, `spoolman`, `sportarr`, `stash`, `stocks`, `strelaysrv`, `suwayomi`, `swagdashboard`, `syncthing`, `tailscale`, `tandoor`, `tdarr`, `technitium`, `traefik`, `transmission`, `trilium`, `truenas`, `tubearchivist`, `unifi`, `unifi-drive`, `unmanic`, `unraid`, `uptimekuma`, `uptimerobot`, `urbackup`, `vikunja`, `wallos`, `watchtower`, `wgeasy`, `whatsupdocker`, `xteve`, `yourspotify`, `zabbix`.

### Fixed
- `kubernetes-pods`' attribute `mem` is always in GB; it was in MB while the pods used less than 1 GB, as the card shows it.

## [0.13.0] - 2026-11-03

### Changed (breaking)
- Every widget moves to widget API 2 (Dashboard, formerly Homelab Dashboard): `apiVersion: 2`,
  `dash-` element and event names and `--dash-*` theme properties in `client.js`, and
  `{{DASHBOARD_VAR_*}}` in the README examples: `adguard`, `apcups`, `arcane`, `argocd`, `atsumeru`, `audiobookshelf`, `authentik`, `autobrr`, `azuredevops`, `backrest`, `bazarr`, `beszel`, `booklore`, `bookorbit`, `button`, `caddy`, `calendar`, `calibreweb`, `changedetectionio`, `channelsdvrserver`, `checkmk`, `cloudflared`, `coinmarketcap`, `crowdsec`, `custom-api`, `datetime`, `deluge`, `develancacheui`, `diskstation`, `dispatcharr`, `docker`, `dockhand`, `downloadstation`, `duplicati`, `emby`, `esphome`, `evcc`, `feed`, `filebrowser`, `fileflows`, `firefly`, `flood`, `freshrss`, `frigate`, `fritzbox`, `gamedig`, `gatus`, `ghostfolio`, `gitea`, `gitlab`, `glances`, `gluetun`, `gotify`, `grafana`, `greeting`, `hdhomerun`, `headscale`, `healthchecks`, `homeassistant`, `homebox`, `homebridge`, `http-status`, `iframe`, `immich`, `jackett`, `jdownloader`, `jellyfin`, `jellystat`, `karakeep`, `kavita`, `komga`, `komodo`, `kopia`, `kubernetes`, `kubernetes-pods`, `lidarr`, `linkwarden`, `logo`, `longhorn`, `lubelogger`, `mailcow`, `maintainerr`, `mastodon`, `mealie`, `medusa`, `mikrotik`, `minecraft`, `miniflux`, `mjpeg`, `moonraker`, `mylar`, `myspeed`, `navidrome`, `netalertx`, `netbird`, `netdata`, `nextcloud`, `nextdns`, `npm`, `ntfy`, `nzbget`, `octoprint`, `omada`, `ombi`, `opendtu`, `openmediavault`, `openmeteo`, `openweathermap`, `openwrt`, `opnsense`, `pangolin`, `paperlessngx`, `peanut`, `pfsense`, `photoprism`, `pihole`, `ping`, `plantit`, `plex`, `portainer`, `prometheus`, `prometheusmetric`, `prowlarr`, `proxmox`, `proxmoxbackupserver`, `proxmoxvm`, `pterodactyl`, `pulse`, `pyload`, `qbittorrent`, `qnap`, `qui`, `radarr`, `readarr`, `resources`, `romm`, `rutorrent`, `sabnzbd`, `scrutiny`, `search`, `seerr`, `shelly`, `slskd`, `sonarr`, `sparkyfitness`, `speedtest`, `spoolman`, `sportarr`, `stash`, `stocks`, `strelaysrv`, `suwayomi`, `swagdashboard`, `syncthing`, `tailscale`, `tandoor`, `tautulli`, `tdarr`, `technitium`, `tracearr`, `traefik`, `transmission`, `trilium`, `truenas`, `tubearchivist`, `unifi`, `unifi-drive`, `unmanic`, `unraid`, `uptimekuma`, `uptimerobot`, `urbackup`, `vikunja`, `wallos`, `watchtower`, `wgeasy`, `whatsupdocker`, `xteve`, `yourspotify`, `zabbix`.
- The collection is `stefanrenne/dashboard-widgets`; `logo` shows Dashboard's new mark, and
  `button` runs `user: root` scripts through `/usr/local/bin/dashboard-root`. Needs Dashboard 0.19.0.

## [0.12.4] - 2026-11-03

### Fixed
- `button` has 4px around it, as a block: two buttons on a card no longer touch, and stand 8px
  apart and from the card's edge, as blocks do.

## [0.12.3] - 2026-11-03

### Removed
- `docker`'s attributes `healthy` and `unhealthy`: `attention` already says it (true while the
  container is unhealthy, stopped or not found), so `filter: container.attention == false` hides
  a card while all is well.

### Fixed
- `http-status` publishes `code: null` without a connection, instead of the status block's
  "offline" (which the dashboard dropped with a warning in its log).

## [0.12.2] - 2026-11-02

### Changed
- `search` no longer reads the old option name `filter`; use `filterServices`. Before 1.0 old
  names are not kept.

## [0.12.1] - 2026-11-02

### Changed
- `search`'s option `filter` is now `filterServices`, so `filter` stays the dashboard's word for
  hiding a card (and, later, a widget). The old name still works.

## [0.12.0] - 2026-11-02

### Added
- `proxmoxvm` publishes `cpu` (%) and `memory` (MB) as filter attributes, null while stopped.
- `homeassistant` publishes `peopleHome`, `lightsOn` and `switchesOn` as numbers, or with `custom`
  each entry's value as `custom1` to `custom4`.
- `calendar` publishes `eventsToday` (in its `timezone`, UTC without one) and `failed`, the
  integrations that did not answer.
- `feed` publishes `items` and `recent`, the items of the last 24 hours.
- Raw numbers behind formatted blocks, for a filter: `qbittorrent`, `deluge`, `transmission`,
  `flood` and `downloadstation` publish `download` and `upload` (MB/s); `sabnzbd` `rate` (MB/s)
  and `paused`; `diskstation` `volumeFree` (GB) and `volumeFreePercent`; `filebrowser`
  `available` (GB) and `usedPercent`; `unraid` `arrayFree` and `pool1Free` to `pool4Free` (GB);
  `duplicati` `hoursSinceBackup`; `kopia` `hoursSinceRun` and `failed`.

### Changed
- Each widget's fixture lives in its own folder, `widgets/<id>/fixture.json`, instead of
  `fixtures/<id>.json`, so a widget and its test data move together.
- A release is made only for a tag on a commit on `main`; a tag elsewhere fails the release.
- Every README example runs on its widget's fixture as written, checked by a test
  (`scripts/readme-example.mjs`). The fixtures of `arcane` (environment 0), `cloudflared` (the
  example's ids), `glances` (API 4 sensors, uptime and disks), `homeassistant` and `jackett`
  (the login) answer what their examples ask; TrueNAS's WebSocket fake moved to `scripts/fakes.mjs`.
- The `sabnzbd` fixture downloads three jobs (45.7 MB/s, 12:30 left) instead of an empty queue, so
  the docs image and the dashboard's screenshots show what the widget does.

## [0.11.2] - 2026-11-02

### Changed
- `calendar` shows the viewer's month again, as before 0.11.1, and asks the server for that month
  when the data is for another one (a server clock or time zone that is not the viewer's). 0.11.1
  showed the server's month instead, which put the docs site's example on a month without events.
  Its test runs on a fixed date now.
- The GitHub release text lists only the widgets that are new or updated since the previous
  release, each with what changed (`scripts/release-notes.mjs`), instead of every widget; the
  release has one zip of the collection instead of one per widget.

## [0.11.1] - 2026-11-02

### Fixed
- `calendar` shows the month its data names: drawn before the data arrived, it kept today's
  month. This also made a test fail from November on, which stopped the 0.11.0 release; 0.11.1
  is that release with this fix.

## [0.11.0] - 2026-11-02

### Added
- `docker` publishes `healthy` and `unhealthy` filter attributes from the container's Docker
  healthcheck (both false without one), for a service's `filter: container.healthy`.

## [0.10.1] - 2026-10-31

### Changed
- The fake services and the options every widget needs for its fixture moved from the tests to
  `scripts/fakes.mjs`, so the dashboard's docs site uses them for each widget's example image.

## [0.10.0] - 2026-10-31

### Added
- Filter attributes for every widget that has something to filter on (167 widgets), for the
  dashboard's service `filter:`: their number and state blocks, `attention` when they mark
  anything, `status` for status checks, `streams` for the media servers, and raw values for
  `proxmox` (VMs and containers running and stopped, nodes, CPU, memory) and `speedtest`
  (download and upload in Mbit/s). Each widget's docs page lists them. Every changed widget's
  minor version went up.

## [0.9.1] - 2026-10-31

### Changed
- READMEs no longer name the dashboard version a feature needs (`button`, `unifi`), and
  `shelly`'s attributes are listed on its docs page from widget.yaml instead of twice.
- `whatsupdocker`'s example spells What’s up Docker with a typographic apostrophe, so it
  highlights as YAML on the docs site; a test checks every README example for this.

## [0.9.0] - 2026-10-31

### Added
- `shelly` (1.1.0): publishes the attributes `update`, `version` and `available` for the
  dashboard's service `filter:` (dashboard 0.12.0 or newer), so a card can show only while a
  firmware update waits: `filter: widget.update == false`.

## [0.8.2] - 2026-10-31

### Changed
- `shelly` (1.0.2): no `update` block when the device is up to date, so the card shows only the
  firmware version; the block (marked) appears when an update is available or being installed.

## [0.8.1] - 2026-10-31

### Changed
- `shelly` (1.0.1): a refused password (401) says so on the card ("The password was refused –
  check "password""), or asks for `password` when none is set, with the raw error below it,
  instead of only "Shelly Shelly.CheckForUpdate answered 401".

## [0.8.0] - 2026-10-30

### Added
- `shelly` (1.0.0): a Shelly device's firmware version and an available update (marked), with an
  **Update firmware** button that starts it through the widget API's `action` call. Gen2, Gen3
  and Gen4 over the RPC API (digest auth as `admin`), Gen1 over `/shelly` and `/ota` (basic auth);
  `beta: true` also offers beta firmware. Needs dashboard 0.10.0 or newer for the button's quiet
  success (0.8.0 or newer for the button).

## [0.7.0] - 2026-10-25

### Changed
- `button` (1.2.0): a spinner instead of the label while the run lasts; a successful run shows a
  check for a moment and no dialog, a failed one opens the result dialog. Needs dashboard 0.10.0
  or newer for the quiet success (an older one shows the dialog every time).

## [0.6.0] - 2026-10-25

### Added
- `button` (1.1.0): `user: root` runs the script as root in the dashboard container, for files
  that must stay owned by root. Needs dashboard 0.9.0 or newer with `HD_ALLOW_ROOT_SCRIPTS=true`;
  without it the button says so.

## [0.5.0] - 2026-10-25

### Added
- `button` (1.0.0): a full-width button on a card or in the header that opens a link (`href`), or
  runs a bash script (`script`, relative to the config folder) or a shell command (`command`) on
  the dashboard's server through the widget API's new `action` call. The run gets only `PATH` and
  `HOME` unless `inheritEnv: true`, is stopped with everything it started after `timeout` seconds
  (default 300), and returns the last 64 kB of output and the exit code. Needs a dashboard with
  `action` support (0.8.0 or newer).

## [0.4.1] - 2026-10-25

### Added
- `docker` (1.4.0): `rx` and `tx`, the data received and sent over the container's networks, as
  homepage's RX and TX next to CPU and memory.

## [0.4.0] - 2026-10-25

The dashboard's built-in widgets moved here, so every widget is now in this collection; the
dashboard's next release needs this one.

### Added
- `http-status`, `ping`, `docker`, `kubernetes-pods` and `proxmoxvm`: the widgets behind a
  service's `siteMonitor:`, `ping:`, `container:`, `app:` and `proxmoxNode:`, moved here from the
  dashboard with the same options.
- `custom-api` (also `customapi`), `iframe`, `kubernetes`, and the header widgets `datetime`,
  `greeting`, `logo`, `resources` and `search`, moved here from the dashboard with the same
  options. The dashboard's built-in copies win over these until its next release.

### Changed
- `kubernetes-pods` has its own copy of the Kubernetes connection code instead of importing it
  from `kubernetes`, so the folder can be installed on its own.
- `resources`: shorter French and Croatian labels for CPU temperature and uptime, without
  abbreviations.

## [0.3.0] - 2026-10-25

Every service widget of homepage now has a counterpart here (or built into the dashboard): about
150 new widgets, each in the dashboard's 17 languages. openmeteo, openweathermap and stocks moved
here from the dashboard; this release is needed by dashboard 0.5.0.

### Added
- `glances`: CPU, memory, CPU temperature, uptime and disks from Glances (API 3 or 4), as
  homepage's glances info widget.
- `longhorn`: storage used in total and per node from the Longhorn API, with `provider: longhorn`,
  as homepage's longhorn info widget.
- `unifi` (also `unifi_console`): uptime, WAN status and LAN/WLAN users and devices from a UniFi
  Network controller, with an API key or a local account (UniFi OS or classic), as in homepage.
- `openmeteo`, `openweathermap` and `stocks` (Finnhub), moved here from the dashboard's built-in
  widgets: they talk to an outside service. Same options, plus `url` (another API server, e.g.
  your own Open-Meteo). A stock's block label is its symbol through `vars`. The dashboard keeps
  its built-in copies until its next release, and those win over these meanwhile.
- `pihole`: queries, blocked (also as a share) and the blocklist size, Pi-hole 5 and 6 (with a session from the password), as homepage's pihole widget.
- `adguard`: queries, blocked, filtered and processing time of AdGuard Home, as homepage's adguard widget.
- `plex`: active streams and the movie, TV and album counts of a Plex Media Server, as homepage's plex widget.
- `jellyfin` and `emby`: a row per stream with position and progress, and the library counts with `enableBlocks`, as homepage's widgets (without media control: the widgets only read).
- `homeassistant`: people at home, lights and switches on, or up to four states and templates of your own (`custom`), as homepage's homeassistant widget.
- `proxmox`: VMs and containers running, and the CPU and memory of a Proxmox VE cluster or one node, as homepage's proxmox widget.
- `proxmoxbackupserver`: datastore usage, failed tasks of the last 24 hours (marked), CPU and memory, as homepage's proxmoxbackupserver widget.
- `qbittorrent`: torrents downloading and seeding with their rates, downloads per row with `enableLeechProgress` (problems first), a login or an API key, as homepage's qbittorrent widget.
- `transmission`: torrents downloading and seeding with their rates, as homepage's transmission widget.
- `deluge`: torrents downloading and seeding with their rates, downloads per row with `enableLeechProgress`, as homepage's deluge widget.
- `nzbget`: download rate (paused is marked), remaining and downloaded, as homepage's nzbget widget.
- `lidarr` and `readarr`: wanted and queued (marked with errors or warnings), artists and books, as homepage's widgets.
- `jackett` (configured and errored indexers, also with an admin password) and `ombi` (pending, approved and available requests), as homepage's widgets.
- `nextcloud`: free space, active users, files and shares (and the older cpuload and memoryusage through `fields`), as homepage's nextcloud widget.
- `immich`: users, photos, videos and storage, as homepage's immich widget.
- `paperlessngx` (inbox and total documents) and `uptimekuma` (monitors up and down, uptime and the incident of a status page), as homepage's widgets.
- `traefik` (routers, services and middlewares, marked with errors or warnings) and `npm` (Nginx Proxy Manager proxy hosts), as homepage's widgets.
- `truenas`: load, uptime and alerts, and pools per row with `enablePools`, over the REST API or (`version: 2`, TrueNAS 25.04 and later) the WebSocket API, as homepage's truenas widget.
- `diskstation`: uptime, free space on a volume (marked below 10%), CPU and memory of a Synology NAS, as homepage's diskstation widget.
- `openmediavault`: services, S.M.A.R.T. results or Downloader downloads, chosen with `method`, as homepage's openmediavault widget.
- `speedtest` (Speedtest Tracker), `gitea` (also Forgejo) and `grafana`, as homepage's widgets; the mock can answer with headers.
- `tailscale`, `authentik`, `audiobookshelf` and `navidrome`, as homepage's widgets.
- `frigate`, `scrutiny` and `watchtower`, as homepage's widgets; the mock can answer plain text.
- `syncthing`: devices connected, how far in sync, errors and the shared data, as homepage's syncthing widget.
- `calendar`: a month or an agenda with releases from Sonarr, Radarr, Lidarr and Readarr and events from iCal feeds, integrations by `service_group`/`service_name` as in homepage (needs the dashboard's service references).
- `apcups`: status, load, battery charge and runtime left of an APC UPS over apcupsd's network protocol, as homepage's apcups widget.
- `arcane`, `argocd`, `atsumeru` and `autobrr`, as homepage's widgets.
- `azuredevops`: the last run of a pipeline (failed marked) and open pull requests, as homepage's azuredevops widget.
- `backrest` (latest and 30-day backups, failures marked) and `booklore` (libraries, books, reading and finished), as homepage's widgets.
- `beszel`, `bookorbit`, `caddy` and `calibreweb`, as homepage's widgets.
- `changedetectionio`, `channelsdvrserver`, `checkmk`, `cloudflared`, `coinmarketcap` and `crowdsec`, as homepage's widgets.
- `develancacheui`, `dispatcharr`, `dockhand`, `downloadstation`, `esphome` and `evcc`, as homepage's widgets.
- Widgets for Duplicati, RSS and Atom feeds, File Browser, FileFlows, Firefly III, Flood, FreshRSS and the FRITZ!Box.
- Widgets for game servers (Valve's server query), Gatus, Ghostfolio, GitLab, Gluetun, Gotify, HDHomeRun and Headscale.
- Widgets for Healthchecks, Homebox, Homebridge, JDownloader (through My.JDownloader), Jellystat, Karakeep and Kavita.
- Widgets for Komga, Komodo, Kopia, Linkwarden, LubeLogger, Mailcow, Maintainerr and Mastodon.
- Widgets for Mealie, Medusa, MikroTik, Minecraft, Miniflux, MJPEG streams, Moonraker (Klipper) and Mylar3.
- Widgets for MySpeed, NetAlertX, NetBird, Netdata, NextDNS, ntfy, OctoPrint and TP-Link Omada.
- Widgets for OpenDTU, OPNsense, OpenWrt, Pangolin, PeaNUT (Network UPS Tools), pfSense, PhotoPrism and Plant-it.
- Widgets for Prometheus, Prometheus Metric (PromQL queries), Pterodactyl, Pulse, pyLoad, QNAP, qui and RomM.
- Widgets for ruTorrent, slskd, SparkyFitness, Spoolman, Sportarr, the Syncthing Relay Server, Suwayomi and SWAG Dashboard.
- Widgets for Tandoor, Technitium DNS Server, Tracearr, Trilium, Tube Archivist, UniFi Drive (`unifi-drive`, also `unifi_drive`), Unmanic and UptimeRobot.
- Widgets for UrBackup, Vikunja, Wallos, wg-easy, xTeVe, Your Spotify and Zabbix.
- seerr also answers to homepage's `overseerr` (and `jellyseerr`).
- Twelve more languages for every widget, the dashboard's set: Catalan, Hebrew, Croatian,
  Hungarian, Italian, Norwegian Bokmål, Portuguese, Russian, Swedish, Vietnamese and Chinese
  (simplified and traditional), within the label length rules.
- The first widgets with a `client.js` (their own look in the browser); tests render them in jsdom.

## [0.2.1] - 2026-10-24

### Added
- A `README.md` per widget with the setup in the service, every field and an example. It is the
  widget's page on the [documentation site](https://stefanrenne.github.io/homelab-dashboard/widgets/collection/).

### Changed
- The dashboard installs this collection by default (`#latest`); list it in `settings.yaml` only
  to pin a release or use `only:`. No widget code changed, so the widget versions stay the same.

## [0.2.0] - 2026-10-24

### Added
- Twelve widgets with homepage's field names: radarr, sonarr, bazarr, prowlarr, sabnzbd, seerr,
  stash, tautulli, tdarr, whatsupdocker, portainer and unraid.
- Queues that lead with problems and stop at `queueLimit` with "+N more"; counts that need
  attention marked; labels that fit a phone in five languages; decimal units and one time format.
- Validated against live services (all but tdarr and whatsupdocker).
