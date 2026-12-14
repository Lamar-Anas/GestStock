# syntax=docker/dockerfile:1
FROM php:8.2-apache-bookworm

RUN apt-get update \
 && apt-get install -y --no-install-recommends curl default-mysql-client unzip \
 && rm -rf /var/lib/apt/lists/* \
 && docker-php-ext-install opcache pdo_mysql \
 && a2enmod rewrite \
 && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY --from=docker apache.conf /etc/apache2/sites-available/000-default.conf
COPY --from=docker --chmod=755 demarrer.sh /usr/local/bin/demarrer

WORKDIR /var/www/html
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction --prefer-dist
COPY . .
RUN composer dump-autoload --optimize --no-dev \
 && mkdir -p storage/app/private/sauvegardes storage/logs storage/framework/cache/data storage/framework/sessions storage/framework/views \
 && chown -R www-data:www-data storage bootstrap/cache

ENTRYPOINT ["demarrer"]
CMD ["apache2-foreground"]
