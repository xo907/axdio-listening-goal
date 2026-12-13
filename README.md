# Listening Goal

![Listening Goal](store/icon.png)

Set yourself a daily listening goal, like 30 minutes, and watch the ring fill as you listen. It counts the time music actually plays, on all your devices together, keeps a streak of days you reached it, and shows today's progress on the home page.

A plugin for [Axdio](https://github.com/xo907/axdio), the self-hosted music server. Works with Axdio 2.12.0 and newer.

## What it does

- Pick a daily goal (15 minutes to 2 hours) on the **Listening Goal** page. Admins set what everyone starts with.
- The ring fills with the time music really plays, not just songs started, added up across all your devices.
- A toast celebrates when you reach it, the page shows your streak of days in a row, and a 4-week calendar shows how
  close you got each day.
- The home page card shows today's progress and your streak.

Listened time is kept per listener on the server (the plugin's own storage, included when a listener downloads their
data and deleted with their account). It's kept for a little over a year.

## Install

In Axdio's admin panel, open **Plugin Store** and search for **Listening Goal** (it's listed under **Found on GitHub**).

Or choose **Plugins → Add a plugin** and paste:

```
https://github.com/xo907/axdio-listening-goal
```

Axdio installs the newest release and can keep it up to date on its own.

It adds: server code (routes, and storage of its own), player scripts and styles, admin settings.

## License

MIT
