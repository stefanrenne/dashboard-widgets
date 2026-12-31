# Calendar

A month with a coloured dot per event and the chosen day's events below it, or with
`view: agenda` a list of the coming events, as homepage's calendar widget. Events come from
**integrations**: Sonarr (episodes), Radarr (cinema, physical and digital releases), Lidarr
(albums) and Readarr (books), and any iCal feed (Google Calendar, Nextcloud, ...). Use the
arrows to page through months. Items link to the service's page (its `href`, or `baseUrl`);
`dimDone: true` dims the ones an *arr has a file of already.

An integration of an *arr needs only its type: `- type: sonarr` takes the Sonarr service on the
dashboard (the one with a `sonarr` widget), whose `url` and `key` the dashboard fills in on the
server. With several, name one with `service_name` (homepage's `service_group` and
`service_name` work too). For an *arr that is not on the dashboard, give `url` and `key`
yourself. `unmonitored: true` also shows unmonitored
items (homepage's `params: { unmonitored: true }` works too). An iCal integration takes the feed's `url` and a `name` (`showName: true` puts
it before each title); for Google Calendar use **Settings > your calendar > Integrate calendar >
Secret address in iCal format**. Repeating events are expanded (daily, weekly with days,
monthly, yearly; with `INTERVAL`, `COUNT`, `UNTIL` and `EXDATE`, and a changed occurrence
replaces the one it moves).

An **iCloud** integration (`type: icloud`) reads the calendars of your Apple ID without making
anything public; `type: caldav` does the same for another CalDAV server with its `url`: Nextcloud
(`https://cloud.lan/remote.php/dav`), Fastmail and others. It finds the account's event
calendars itself, reminder lists left out, and shows all of them, each in its own colour, or only
those named in `calendars`. Shared calendars come along. `color` gives every calendar of the
integration one colour, and `showName: true` puts the calendar's name before each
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

One Apple ID for several cards goes in a provider in `settings.yaml`, which an entry names with
`provider:`; it fills the keys the entry leaves out, on the server only:

```yaml
# settings.yaml
providers:
  icloud:
    username: "{{DASHBOARD_VAR_ICLOUD_USERNAME}}"
    password: "{{DASHBOARD_VAR_ICLOUD_PASSWORD}}"

# services.yaml, in the widget
integrations:
  - type: icloud
    provider: icloud
```

Revoke it on the same page to cut the dashboard off; changing your Apple ID password revokes
every app-specific password.

A **Google** integration (`type: google`) reads Google Calendar: the calendars ticked in its list
(or those named in `calendars`), each in its own colour; repeating events come expanded from
Google. (A single calendar also works without OAuth through its secret address in iCal format,
as `type: ical` above.)

For Google, the widget needs an OAuth client of your own and a refresh token: Google takes no
password for calendars and contacts. Once, in about fifteen minutes (one client and one refresh
token serve the Calendar and Contacts widgets both):

1. In the [Google Cloud console](https://console.cloud.google.com), create a project (the
   project menu at the top > **New project**), for example `Dashboard`.
2. **APIs & Services > Library**: enable the **Google Calendar API** and the **People API**.
3. **Google Auth Platform** (APIs & Services > OAuth consent screen) > **Get started**: an app
   name such as `Dashboard`, your address as the support and contact address, audience
   **External**.
4. **Audience**: choose **Publish app** so the status is **In production**. In **Testing**,
   Google's refresh tokens stop working after seven days. Your app is not verified by Google;
   for your own account that is fine.
5. **Clients > Create client**: type **Web application**, and under **Authorized redirect URIs**
   add `https://developers.google.com/oauthplayground`. Copy the **Client ID** and the
   **Client secret**.
6. Open the [OAuth 2.0 Playground](https://developers.google.com/oauthplayground). Under the gear
   (top right) tick **Use your own OAuth credentials** and fill in the client ID and secret.
7. In **Step 1**, type these scopes in the box (separated by a space) and choose **Authorize
   APIs**: `https://www.googleapis.com/auth/calendar.readonly
   https://www.googleapis.com/auth/contacts.readonly`. Sign in with your Google account; at
   "Google hasn't verified this app" choose **Advanced > Go to Dashboard**, and allow both.
8. In **Step 2**, choose **Exchange authorization code for tokens** and copy the **Refresh
   token**. Put `clientId`, `clientSecret` and `refreshToken` in a provider or
   `{{DASHBOARD_VAR_...}}`, never in a file you share.

The widget gets a short-lived access token with the refresh token itself and renews it. It only
reads. Remove its access at [myaccount.google.com/permissions](https://myaccount.google.com/permissions)
to cut the dashboard off.

Birthdays come from your contacts, not from a calendar (an iPhone or Mac makes its Birthdays
calendar from Contacts itself): the [Contacts](https://getdashboard.dev/widgets/collection/contacts.html) widget lists them, with the same
Apple ID and app-specific password.

`view: agenda` lists the events of the coming `days` (default 62, at most 400), at most
`maxEvents` of them.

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
            - type: sonarr             # the Sonarr service on this dashboard
              color: teal
            - type: radarr
            - type: ical
              url: "{{DASHBOARD_VAR_FAMILY_CALENDAR_URL}}"
              name: Family
              color: zinc
              showName: true
            - type: icloud
              username: "{{DASHBOARD_VAR_ICLOUD_USERNAME}}"
              password: "{{DASHBOARD_VAR_ICLOUD_APP_PASSWORD}}"
              calendars: [Home, Work]    # optional: all event calendars by default
            - type: google
              clientId: "{{DASHBOARD_VAR_GOOGLE_CLIENT_ID}}"
              clientSecret: "{{DASHBOARD_VAR_GOOGLE_CLIENT_SECRET}}"
              refreshToken: "{{DASHBOARD_VAR_GOOGLE_REFRESH_TOKEN}}"
```
