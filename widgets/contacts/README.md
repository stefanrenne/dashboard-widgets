# Contacts

`view: birthdays` (the default) lists the coming birthdays of your contacts, one row each with the name, the age they turn ("turns
36", when the year is known) and the day; today's birthdays are marked. It lists the coming
`days` (default a year, at most 400), at most `maxItems` of them. With `days: 1` it shows only
today's birthdays, each large with a cake and the age they turn, or that nobody has a birthday.

Birthdays come from the contacts themselves: the Birthdays calendar on an iPhone or Mac is made
by the device from Contacts, so it is not in iCloud's calendars. An **iCloud** integration
(`type: icloud`) reads iCloud Contacts, a **Google** integration (`type: google`) Google Contacts;
`type: carddav` reads another CardDAV server with its `url`: Nextcloud (`https://cloud.lan/remote.php/dav`), Fastmail and others. The widget finds the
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
            - type: google
              clientId: "{{DASHBOARD_VAR_GOOGLE_CLIENT_ID}}"
              clientSecret: "{{DASHBOARD_VAR_GOOGLE_CLIENT_SECRET}}"
              refreshToken: "{{DASHBOARD_VAR_GOOGLE_REFRESH_TOKEN}}"
```
