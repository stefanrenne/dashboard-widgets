# Docker logs

The last lines of one container's log, newest at the bottom, in a small panel that scrolls.
An entry of several lines stays together: lines that start with a space (a stack trace's
`   at ...`, pretty-printed JSON) and lines of only brackets (the `[` and `]` around a JSON body)
belong to the line before them, and its first line gives the entry its time and level.

Lines with `error`, `err`, `fatal`, `panic`, `exception` or `critical` in them are marked; set
`errorPattern` (a regex) for another rule. The level word that comes first in a line decides:
`[Warn] HTTP Error 400`, `WARN: Error when processing` and `WRN Response: 404 Client Error` are
warnings, not errors, and `[debug] ... "error": ...` is no error either: `debug`, `dbg` and
`trace` count as info, like `info`, `inf` and `notice`. `level` shows only the lines of that log level or
higher: `warn` the warnings and errors, `error` only the errors, `info` every line with a level
(`warnPattern` and `infoPattern` change how those are recognised). `stream: stderr` shows only
what the container writes to its error output, and `timestamps: true` puts Docker's time before
each line. `maxAge` shows only lines of at most that age (`30m`, `24h`, `7d`): with
`level: error` and `maxAge: 24h` the card shows the errors of the last day.

`attention` is true while one of the shown lines is marked as an error, so a service can show the
card only when something went wrong: `filter: widget.attention == true`. `lines` is the number of
entries shown, so the widget itself can hide while there is nothing to show, such as no errors in
the last day: `filter: widgets.docker-logs.lines == 0` on the widget.

It reads Docker through the servers in
[docker.yaml](https://getdashboard.dev/configuration/docker.html), as a service's `container:`
does: the service's `server:`, or the only server there. Name another one with
`server: <name>`. A server in docker.yaml is required: the widget has no address of its own.

The dashboard only reads from Docker. Give it a
[docker-socket-proxy](https://github.com/Tecnativa/docker-socket-proxy) with `CONTAINERS=1`
rather than the socket itself (the logs are part of the containers API).

Logs can hold more than you would expect (addresses, tokens a program prints at start): the
lines reach every browser that can open the dashboard, so keep this widget on a dashboard behind
a login, or narrow it down with `level`.

Learn more about [Docker logs](https://docs.docker.com/reference/cli/docker/container/logs/).

## Fields

No blocks: the lines are drawn by the widget.

## Example

```yaml
# services.yaml
- Media:
    - Plex:
        href: http://plex.lan:32400
        server: green                  # a server of docker.yaml
        container: plex
        widget:
          type: docker-logs
          container: plex
          lines: 8
          level: error
          timestamps: true
```
