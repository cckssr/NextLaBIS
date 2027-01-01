---
title: Installation
description: Install NextLaBIS on a server, connect it to openBIS, upgrade it, and go back to an earlier version.
sidebar:
  order: 1
covers:
  - packaging
---

NextLaBIS is a web server of its own next to an existing openBIS. It changes nothing in the configuration of openBIS, and the official openBIS interfaces keep working. It has no database and stores no files.

## Requirements

- **openBIS** 7, or the newest release of 20.10.
- **A server** with Docker or Podman, or with Node.js 26. NextLaBIS uses about 60 MB of memory when idle.
- **A host name of its own**, e.g. `nextlabis.example.org`, with a certificate. NextLaBIS cannot run below a path such as `example.org/nextlabis`.
- **A web server for https** in front of it, such as nginx, on the same computer. Passwords pass through NextLaBIS, so never offer it to users without https.

NextLaBIS needs the address that users open in the browser for openBIS, without a path: for `https://openbis.example.org/openbis/webapp/eln-lims/` that is `https://openbis.example.org`. The web server at this address also leads to the files. With the internal port 8080 the login works, but files are missing.

Test it on the server that will run NextLaBIS. The answer must be a number, `3` for openBIS 20.10 or `7` for openBIS 7:

```bash
curl https://openbis.example.org/openbis/openbis/rmi-application-server-v3.json \
  --header 'Content-Type: application/json' \
  --data '{"jsonrpc":"2.0","id":"1","method":"getMajorVersion","params":[]}'
```

## Install it with Docker

1. Create a folder, e.g. `/opt/nextlabis`. Download `compose.yaml` and `nextlabis.env` into it from the [release](https://github.com/cckssr/NextLaBIS/releases).
2. Set `OPENBIS_URL` in `nextlabis.env`. The other [settings](#settings) are optional.
3. Start it, and look at the log:

   ```bash
   docker compose up --detach --wait
   docker compose logs
   ```

4. Continue with [https](#set-up-https).

## Install it without containers

1. Install Node.js 26. `node --version` must start with `v26`, and `/usr/bin/node` must exist; otherwise change the path in `nextlabis.service`.
2. Download `nextlabis-<version>.tar.gz` and `SHA256SUMS` from the [release](https://github.com/cckssr/NextLaBIS/releases), and check the file:

   ```bash
   sha256sum --check --ignore-missing SHA256SUMS
   ```

3. Unpack it as root, and create the settings. `0.1.0` stands for the downloaded version:

   ```bash
   mkdir -p /opt/nextlabis/releases /etc/nextlabis
   tar -xzf nextlabis-0.1.0.tar.gz -C /opt/nextlabis/releases
   ln -sfn releases/nextlabis-0.1.0 /opt/nextlabis/current
   cp /opt/nextlabis/current/examples/nextlabis.env /etc/nextlabis/
   cp /opt/nextlabis/current/examples/nextlabis.service /etc/systemd/system/
   ```

4. Set `OPENBIS_URL` in `/etc/nextlabis/nextlabis.env`. The other [settings](#settings) are optional.
5. Start it, and look at the log:

   ```bash
   systemctl daemon-reload
   systemctl enable --now nextlabis
   journalctl -u nextlabis -o cat
   ```

6. Continue with [https](#set-up-https).

## Set up https

NextLaBIS only listens on the same computer, on port 3000. A web server receives the users and passes them on. `nginx.conf`, in the release and in the folder `examples` of the archive, is a complete example for nginx: change the host name and the paths of the certificate. Another web server must

- pass on the header `Host`, and set `X-Forwarded-Proto` to `https`, so that the cookie of the login is only sent with https,
- not buffer the answers, because pages arrive in parts,
- accept requests of up to 8 MiB, because files are uploaded in parts of this size. nginx accepts only 1 MiB without `client_max_body_size`.

## Check it

```bash
curl http://localhost:3000/api/health          # {"status":"ok","version":"0.1.0"}
curl http://localhost:3000/api/health/openbis  # {"status":"ok"}
```

Then open the host name in a browser and sign in with an openBIS account. The menu of the user shows the version.

## Settings

All settings are environment variables in `nextlabis.env`, and take effect after a restart. [Configuration](../modules/configuration.md) describes each of them. With Docker, `docker compose up --detach` reads them again; `docker compose restart` does not.

**A certificate of a private authority:** if openBIS uses one, Node.js does not trust it. Set `NODE_EXTRA_CA_CERTS` to the path of a PEM file with the certificate of the authority. With Docker, `compose.yaml` shows how to pass the file on. Never switch off the check of certificates, because NextLaBIS sends passwords to this address.

## Branding

The look is changed with files in a folder next to `nextlabis.env`, never in the program. [Branding](../modules/branding.md) describes the files, and `examples/branding` in the archive is a complete example.

- **Docker:** create the folder `branding` next to `compose.yaml`, and remove the `#` and the space after it before `volumes:` and before the line of `branding` there.
- **Without containers:** create `/etc/nextlabis/branding`.

In both cases, set `BRANDING_DIR=/etc/nextlabis/branding` in `nextlabis.env` and apply the [settings](#settings). Every user of the computer must be able to read the folder (`chmod -R a+rX`), because NextLaBIS runs as a user of its own.

## Upgrade

An upgrade replaces the program, never the settings or the look. All users have to sign in again, so choose a quiet time. Unsaved changes stay in the browsers.

1. Read the [notes of the releases](https://github.com/cckssr/NextLaBIS/releases) since the installed version.
2. Install the new version:
   - **Docker:** change the version in `compose.yaml`, then `docker compose up --detach --wait`.
   - **Without containers:** unpack the new archive next to the old one, then

     ```bash
     ln -sfn releases/nextlabis-0.2.0 /opt/nextlabis/current
     systemctl restart nextlabis
     ```

3. [Check it](#check-it).

| Place                                                    | Content                | In an upgrade                                          |
| -------------------------------------------------------- | ---------------------- | ------------------------------------------------------ |
| Image, or `/opt/nextlabis/releases/nextlabis-<version>/` | Program                | Is replaced; changes in it are lost                    |
| `nextlabis.env`                                          | Settings               | Stays                                                  |
| `branding/`                                              | Look                   | Stays                                                  |
| `compose.yaml`, `nextlabis.service`, `nginx.conf`        | Copies of the examples | Stay; the notes of a release say if they need a change |

**To go back**, do the same with the old version. NextLaBIS has no data that would have to be converted. All data is in openBIS, so its backup is enough; of NextLaBIS, only the settings and the look are worth one.

## If something does not work

| Symptom                                              | Reason                                                 | What to do                                                                                                                  |
| ---------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| NextLaBIS ends at once; the log says `OPENBIS_URL …` | The address is missing or wrong                        | Follow the message                                                                                                          |
| `/api/health/openbis` says `unreachable`             | The log has the reason in `cause`                      | `ENOTFOUND` or `ECONNREFUSED`: wrong address or firewall. `SELF_SIGNED_CERT_IN_CHAIN` or similar: see [Settings](#settings) |
| `/api/health/openbis` says `unsupported`             | openBIS is older than 20.10                            | Upgrade openBIS                                                                                                             |
| The login works, but files are missing               | `OPENBIS_URL` leads directly to the application server | Use the address of the web server                                                                                           |
| Uploads fail, and a web server is named as the reason | It limits the size of a request | Allow 8 MiB, see [Set up https](#set-up-https) |
| Users are signed out again and again                 | Several NextLaBIS servers run behind one address       | Run only one; the sessions are in its memory                                                                                |
| An error page shows a code                           | An error on the server                                 | Search the code in the log, see [Errors and logging](../modules/logging.md)                                                 |
