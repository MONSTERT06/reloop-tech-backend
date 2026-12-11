FROM php:8.2-apache

RUN apt-get update && apt-get install -y --no-install-recommends \
    git unzip libpng-dev libonig-dev libxml2-dev libzip-dev \
    && docker-php-ext-install pdo_mysql mbstring exif pcntl bcmath gd zip opcache \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

# mod_php requires prefork. Make the active MPM explicit because hosting builders
# can restore Apache module symlinks from a cache layer.
RUN a2dismod -f mpm_event mpm_worker \
    && a2enmod mpm_prefork

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /var/www/html

# Copy backend sources explicitly. Never bake local .env, database data or uploads into an image.
COPY composer.json composer.lock artisan ./
COPY app ./app
COPY bootstrap ./bootstrap
COPY config ./config
COPY database ./database
COPY routes ./routes
COPY resources/views ./resources/views
COPY resources/data ./resources/data
COPY public/index.php public/.htaccess ./public/

RUN mkdir -p storage/app/private storage/app/public/product-photos \
    storage/framework/cache/data storage/framework/sessions storage/framework/views \
    storage/logs bootstrap/cache \
    && composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction --no-progress \
    && chown -R www-data:www-data storage bootstrap/cache

COPY docker/production/apache-site.conf /etc/apache2/sites-available/000-default.conf
COPY docker/production/start.sh /usr/local/bin/reloop-start
RUN sed -i 's/^Listen 80$/Listen ${PORT}/' /etc/apache2/ports.conf \
    && chmod +x /usr/local/bin/reloop-start \
    && printf "upload_max_filesize=12M\npost_max_size=32M\nmax_file_uploads=10\n" > /usr/local/etc/php/conf.d/uploads.ini

ENV PORT=8080 APP_ENV=production APP_DEBUG=false LOG_CHANNEL=stderr
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/reloop-start"]
CMD ["web"]
