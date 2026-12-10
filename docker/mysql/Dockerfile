FROM mysql:8.0

LABEL maintainer="Salam SARL" \
      description="Custom MySQL 8.0 image for Salam SARL"

ENV MYSQL_DATABASE=salam_sarl \
    MYSQL_USER=salam_user \
    MYSQL_PASSWORD=salam_password \
    MYSQL_ROOT_PASSWORD=salam_root_password \
    TZ=UTC

COPY my.cnf /etc/mysql/conf.d/salam-custom.cnf
COPY init.sql /docker-entrypoint-initdb.d/01-init.sql

EXPOSE 3306
