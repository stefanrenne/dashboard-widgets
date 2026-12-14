# Docker logs

The last lines of one container's log, newest at the bottom, in a small panel that scrolls.
Lines with `error`, `fatal`, `panic`, `exception` or `critical` in them are marked; set
`errorPattern` (a regex) for another rule. `filter` shows only the lines that match a text or
regex, `stream: stderr` only what the container writes to its error output, and
`timestamps: true` puts Docker's time before each line.

`attention` is true while one of the shown lines is marked as an error, so a service can show the
card only when something went wrong: `filter: widget.attention == true`.

It reads Docker through the servers in
[docker.yaml](https://getdashboard.dev/configuration/docker.html), as a service's `container:`
does: the service's `server:`, or the only server there. Name another one with
`server: <name>`, or give a `url` (with `tlsCa`, `tlsCert` and `tlsKey` as PEM text for TLS) or a
`socket` instead.

The dashboard only reads from Docker. Give it a
[docker-socket-proxy](https://github.com/Tecnativa/docker-socket-proxy) with `CONTAINERS=1`
rather than the socket itself (the logs are part of the containers API).

Logs can hold more than you would expect (addresses, tokens a program prints at start): the
lines reach every browser that can open the dashboard, so keep this widget on a dashboard behind
a login, or narrow it down with `filter`.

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
          timestamps: true
```
