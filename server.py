"""Listening Goal: keeps each listener's listened seconds per day, added up from all their devices."""
import re
import threading

from flask import jsonify, request

DAY = re.compile(r"^\d{4}-\d{2}-\d{2}$")
KEEP_DAYS = 400          # a little over a year, so the longest streak survives a long while


def register(api):
    lock = threading.Lock()

    def days_of(user):
        d = api.user_data(user, "days", {})
        return d if isinstance(d, dict) else {}

    def goal_of(user):
        try:
            g = int(api.user_data(user, "goal", 0) or 0)
        except (TypeError, ValueError):
            g = 0
        if not g:
            try:
                g = int(api.setting("listening_goal_default", 30) or 30)
            except (TypeError, ValueError):
                g = 30
        return max(1, min(g, 1440))

    def summary(user):
        return {"days": days_of(user), "goal": goal_of(user)}

    @api.route("me", access="user")
    def me():
        return jsonify(summary(api.user()))

    @api.route("listened", methods=("POST",), access="user")
    def listened():
        body = request.get_json(silent=True) or {}
        day = str(body.get("day", ""))
        try:
            seconds = float(body.get("seconds", 0))
        except (TypeError, ValueError):
            seconds = 0
        if not DAY.match(day) or not 0 < seconds <= 600:     # a device reports at most every few minutes
            return jsonify({"error": "That isn't a day and a number of seconds."}), 400
        user = api.user()
        with lock:
            days = days_of(user)
            days[day] = round(days.get(day, 0) + seconds, 1)
            if len(days) > KEEP_DAYS:
                days = {k: days[k] for k in sorted(days)[-KEEP_DAYS:]}
            api.set_user_data(user, "days", days)
        return jsonify(summary(user))

    @api.route("goal", methods=("POST",), access="user")
    def goal():
        try:
            minutes = int((request.get_json(silent=True) or {}).get("minutes", 0))
        except (TypeError, ValueError):
            minutes = 0
        if not 1 <= minutes <= 1440:
            return jsonify({"error": "Choose between 1 and 1440 minutes."}), 400
        api.set_user_data(api.user(), "goal", minutes)
        return jsonify(summary(api.user()))
