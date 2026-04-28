# Deploy Notes

## One-time setup performed at launch

### 1. Cloudflare Tunnel ingress

Added to `/home/bigbox/.cloudflared/config.yml` above the catch-all:

```yaml
- hostname: autobb.app
  service: http://localhost:3060
```

### 2. Apex DNS route

The plan assumed apex DNS already pointed at the tunnel. It didn't (only the
yard/wiki/charts subdomains had routes). Created the apex route with:

```bash
cloudflared tunnel route dns autobb autobb.app
```

This adds a CNAME at the apex (Cloudflare CNAME-flattens it to A/AAAA records
automatically).

### 3. Tunnel restart

```bash
sudo systemctl restart autobb-tunnel
cloudflared --config /home/bigbox/.cloudflared/config.yml tunnel ingress validate
```

## Update / redeploy

```bash
cd /home/bigbox/code/buildsbyautowebsite
git pull
docker compose up -d --build web
```

If you've added a real Cal.com URL:

```bash
PUBLIC_CAL_URL=https://cal.com/your-handle/discovery-20 docker compose up -d --build web
```

(Persist the env var by setting it in `~/.profile` or a systemd-managed
environment file — compose reads from the shell at build time.)

## Rollback

```bash
docker compose rm -fs web
docker run -d --name buildsbyautowebsite -p 127.0.0.1:3060:80 buildsbyautowebsite:<previous-tag>
```

To roll back the tunnel ingress only (e.g. if `autobb.app` apex needs to point
elsewhere again), restore from `/home/bigbox/.cloudflared/config.yml.bak.<date>`
and `sudo systemctl restart autobb-tunnel`.

## Healthcheck

```bash
docker inspect buildsbyautowebsite --format '{{.State.Health.Status}}'
curl -sI https://autobb.app/
```
