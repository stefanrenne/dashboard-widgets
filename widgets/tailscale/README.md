# Tailscale

One device in your tailnet: its Tailscale address, when it was last seen and when its key
expires (marked within a week, or when expired), as homepage's tailscale widget. More through
`fields`: the user, host name, name, client version, operating system, creation date, whether it
is authorized (marked when not), external, and has an update available (marked), and its tags.
Times show as spans ("2d 3h").

It needs an **OAuth client** or an **API access token**. An OAuth client does not expire: make one
on the [OAuth clients page](https://login.tailscale.com/admin/settings/oauth) with the scope
`devices:core:read` (read only), and fill in `clientId` and `clientSecret`; the widget asks
Tailscale for a short-lived token itself and renews it. An API access token from the
[keys page](https://login.tailscale.com/admin/settings/keys) goes in `key`, but expires after at
most 90 days. The device ID is under the machine's **Machine Details** in the
[machines page](https://login.tailscale.com/admin/machines) and ends in `CNTRL`.

Learn more about [Tailscale](https://tailscale.com/).

## Fields

`address`, `last_seen`, `expires`, `user`, `hostname`, `name`, `client_version`, `os`, `created`, `authorized`, `is_external`, `update_available`, `tags`

## Example

```yaml
# services.yaml
- Network:
    - Tailscale NAS:
        href: https://login.tailscale.com/admin/machines
        icon: tailscale
        widget:
          type: tailscale
          deviceid: n1234567CNTRL
          clientId: "{{DASHBOARD_VAR_TAILSCALE_CLIENT_ID}}"
          clientSecret: "{{DASHBOARD_VAR_TAILSCALE_CLIENT_SECRET}}"
          fields: [address, last_seen, expires, update_available]
```
