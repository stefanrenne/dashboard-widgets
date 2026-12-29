# Contacts

`view: birthdays` (the default) lists the coming birthdays of your contacts, one row each with the name, the age they turn ("turns
36", when the year is known) and the day; today's birthdays are marked. It lists the coming
`days` (default a year, at most 400), at most `maxItems` of them. With `days: 1` it shows only
today's birthdays, each large with a cake and the age they turn, or that nobody has a birthday.

Birthdays come from the contacts themselves: the Birthdays calendar on an iPhone or Mac is made
by the device from Contacts, so it is not in iCloud's calendars. An **iCloud** integration
(`type: icloud`) reads iCloud Contacts; `type: carddav` reads another CardDAV server with its
`url`: Nextcloud (`https://cloud.lan/remote.php/dav`), Fastmail and others. The widget finds the
address books of the account itself and reads them again after an hour. Several integrations
come together in one list; `color` gives each its own colour.

For iCloud, `username` is your Apple ID and `password` an **app-specific password**; your own
Apple ID password does not work (two-factor authentication refuses it). One app-specific password
serves the [Calendar](https://getdashboard.dev/widgets/collection/calendar.html) widget too:

1. Sign in at [account.apple.com](https://account.apple.com) with your Apple ID.
2. Open **Sign-In and Security > App-Specific Passwords** and choose **Generate an app-specific
   password** (or the **+**).
3. Give it a name you will recognise, such as `Dashboard`, and choose **Create**; confirm with
   your Apple ID password when asked.
4. Copy the password it shows (`xxxx-xxxx-xxxx-xxxx`): Apple shows it only once. Put it in
   `password` through a provider or `{{DASHBOARD_VAR_...}}`, never in a file you share.

A year Apple keeps for "no year" (1604), and any year before 1800, gives no age. `timezone` sets
the zone the days are counted in (default the viewer's).

Learn more about [CardDAV](https://en.wikipedia.org/wiki/CardDAV).

## Fields

No blocks: the list is drawn by the widget.

## Example

```yaml
# services.yaml
- Home:
    - Birthdays:
        icon: mdi-cake-variant
        widget:
          type: contacts
          view: birthdays
          days: 31
          maxItems: 8
          integrations:
            - type: icloud
              username: "{{DASHBOARD_VAR_ICLOUD_USERNAME}}"
              password: "{{DASHBOARD_VAR_ICLOUD_APP_PASSWORD}}"
```
