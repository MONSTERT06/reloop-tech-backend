#!/bin/sh
set -eu

: "${APP_KEY:?Configure a stable Laravel APP_KEY on the backend host before starting.}"

case "${APP_DEBUG:-false}" in
  false|0) ;;
  *) echo 'APP_DEBUG must be false on the public backend.' >&2; exit 1 ;;
esac

mkdir -p storage/app/private storage/app/public/product-photos \
    storage/framework/cache/data storage/framework/sessions storage/framework/views \
    storage/logs bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache

# Railway can restore Apache module symlinks when promoting a cached image.
# Enforce mod_php's single supported MPM again at runtime before Apache starts.
a2dismod -f mpm_event mpm_worker >/dev/null 2>&1 || true
a2enmod mpm_prefork >/dev/null

# Runtime host variables, not build-time .env files, provide credentials.
php artisan config:cache

case "${1:-web}" in
  web) exec apache2-foreground ;;
  scheduler) exec php artisan schedule:work ;;
  reverb) exec php artisan reverb:start --host=0.0.0.0 --port="${PORT:-8080}" ;;
  *) exec "$@" ;;
esac
