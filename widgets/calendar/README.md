# Calendar

A month with a coloured dot per event and the chosen day's events below it, or with
`view: agenda` a list of the coming events, as homepage's calendar widget. Events come from
**integrations**: Sonarr (episodes), Radarr (cinema, physical and digital releases), Lidarr
(albums) and Readarr (books), and any iCal feed (Google Calendar, Nextcloud, ...). Use the
arrows to page through months; done items (a file is there) are dimmed, and items link to
`baseUrl` when it is set.

An integration of an *arr points to a service on the dashboard with `service_group` and
`service_name`, as in homepage: the dashboard fills in that widget's `url` and `key` on the
server. Or give `url` and `key` yourself. `params: { unmonitored: true }` also shows unmonitored
items. An iCal integration takes the feed's `url` and a `name` (`params: { showName: true }` puts
it before each title); for Google Calendar use **Settings > your calendar > Integrate calendar >
Secret address in iCal format**. Repeating events are expanded (daily, weekly with days,
monthly, yearly; with `INTERVAL`, `COUNT`, `UNTIL` and `EXDATE`, and a changed occurrence
replaces the one it moves).

A **CalDAV** integration reads the calendars of an account without making anything public:
Apple iCloud (the default `url`, `https://caldav.icloud.com`), Nextcloud
(`https://cloud.lan/remote.php/dav`), Fastmail and others. It finds the account's event
calendars itself, reminder lists left out, and shows all of them, each in its own colour, or only
those named in `calendars`. Shared calendars come along. `color` gives every calendar of the
integration one colour, and `params: { showName: true }` puts the calendar's name before each
title.

For iCloud, `username` is your Apple ID and `password` an **app-specific password**; your own
Apple ID password does not work (two-factor authentication refuses it):

1. Sign in at [account.apple.com](https://account.apple.com) with your Apple ID.
2. Open **Sign-In and Security > App-Specific Passwords** and choose **Generate an app-specific
   password** (or the **+**).
3. Give it a name you will recognise, such as `Dashboard`, and choose **Create**; confirm with
   your Apple ID password when asked.
4. Copy the password it shows (`xxxx-xxxx-xxxx-xxxx`): Apple shows it only once. Put it in
   `password` through a provider or `{{DASHBOARD_VAR_...}}`, never in a file you share.

Revoke it on the same page to cut the dashboard off; changing your Apple ID password revokes
every app-specific password.

A **CardDAV** integration (`type: carddav`) shows the **birthdays** of your contacts, as
all-day events every year with the age they turn when the year is known ("turns 36"). The
Birthdays calendar on an iPhone or Mac is made by the device from Contacts and is not in iCloud's
calendars, so it comes from the contacts: iCloud Contacts is the default `url`
(`https://contacts.icloud.com`), with the same Apple ID and app-specific password as above;
Nextcloud's is `https://cloud.lan/remote.php/dav`. The contacts are read again after an hour.
`view: birthdays` lists the coming birthdays of a year, one row each with the name, the age
and the day, today's marked; it leaves other events out, so it suits a card of its own.

`view: agenda` lists the events of the coming `days` (default 62, at most 400; birthdays 366),
at most `maxEvents` of them.

`timezone` sets the zone the days are counted in (default the viewer's). `showTime: true` shows
the time of today's events.

Learn more about [iCalendar](https://icalendar.org/).

## Fields

No blocks: the calendar is drawn by the widget.

## Example

```yaml
# services.yaml
- Home:
    - Calendar:
        widget:
          type: calendar
          view: monthly                # or agenda
          firstDayInWeek: monday
          maxEvents: 10
          showTime: true
          integrations:
            - type: sonarr
              service_group: Media     # the Sonarr service on this dashboard
              service_name: Sonarr
              color: teal
              baseUrl: https://sonarr.lan
            - type: radarr
              service_group: Media
              service_name: Radarr
            - type: ical
              url: "{{DASHBOARD_VAR_FAMILY_CALENDAR_URL}}"
              name: Family
              color: zinc
              params:
                showName: true
            - type: caldav               # iCloud
              username: "{{DASHBOARD_VAR_ICLOUD_USERNAME}}"
              password: "{{DASHBOARD_VAR_ICLOUD_APP_PASSWORD}}"
              calendars: [Home, Work]    # optional: all event calendars by default
    - Birthdays:
        widget:
          type: calendar
          view: birthdays
          maxEvents: 8
          integrations:
            - type: carddav              # iCloud Contacts
              username: "{{DASHBOARD_VAR_ICLOUD_USERNAME}}"
              password: "{{DASHBOARD_VAR_ICLOUD_APP_PASSWORD}}"
              name: Birthdays
```
