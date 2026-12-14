#!/bin/sh
set -e

# Seule l'API applique les migrations ; le planificateur attend qu'elle soit prête.
if [ "$1" = "apache2-foreground" ]; then
    php artisan migrate --force
fi

# Le cache de configuration contient les variables de ce conteneur : il est créé au démarrage.
php artisan config:cache
php artisan route:cache
chown -R www-data:www-data storage bootstrap/cache

exec "$@"
