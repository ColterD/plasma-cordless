# Security policy

## Supported versions

Only the latest commit on `main` is supported.

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**. Don't open a public issue for a security problem.

I maintain this in my spare time, so I can't promise a response time, but I read every report.

## Scope

The widget runs fixed `upower` commands as the logged-in user and parses their text output. It takes no network input and stores nothing. A report is in scope if it shows the widget running something other than those commands, or mishandling UPower output in a way that causes harm.
