CREATE DATABASE IF NOT EXISTS salam_sarl
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON salam_sarl.* TO 'salam_user'@'%';
FLUSH PRIVILEGES;
