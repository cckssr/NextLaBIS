# The context is the unpacked archive that build-archive.sh creates.
FROM node:26-alpine

# The address of a container is not known before; the one outside is set when
# the port is published.
ENV HOSTNAME=0.0.0.0 PORT=3000

WORKDIR /opt/nextlabis
COPY . .

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD ["node", "-e", "fetch(`http://localhost:${process.env.PORT}/api/health`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]

CMD ["node", "server.js"]
