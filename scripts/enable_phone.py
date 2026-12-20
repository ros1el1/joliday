"""One-time Joliday project configuration. Run locally with Python 3."""
import getpass
import json
import sys
import urllib.error
import urllib.request

PROJECT = "bqumvhnmpxdqhpryavgq"
URL = f"https://api.supabase.com/v1/projects/{PROJECT}/config/auth"
SETTINGS = {"external_phone_enabled": True, "sms_autoconfirm": True}


def configure(token):
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    for method in ("PATCH", "GET"):
        body = json.dumps(SETTINGS).encode() if method == "PATCH" else None
        request = urllib.request.Request(URL, body, headers, method=method)
        with urllib.request.urlopen(request, timeout=20) as response:
            if method == "GET":
                config = json.load(response)
                return all(config.get(key) is True for key in SETTINGS)


if __name__ == "__main__":
    if not sys.stdin.isatty():
        sys.exit("Run this script in an interactive terminal.")
    print(f"Enable phone signup without proof of number ownership on {PROJECT}.")
    if input("Type ENABLE to continue: ") != "ENABLE":
        sys.exit("Cancelled.")
    token = getpass.getpass("Supabase personal access token (hidden): ").strip()
    if not token.startswith("sbp_"):
        sys.exit("Use a personal access token from your Supabase account.")
    try:
        if not configure(token):
            sys.exit("Settings unconfirmed. Check Supabase Auth before testing.")
    except urllib.error.HTTPError as error:
        sys.exit(f"Supabase returned HTTP {error.code}. Check project access and provider requirements.")
    except (urllib.error.URLError, TimeoutError, ValueError):
        sys.exit("Could not verify settings. Check your connection and Supabase dashboard.")
    print("Phone provider and automatic confirmation enabled. Revoke your temporary token.")
