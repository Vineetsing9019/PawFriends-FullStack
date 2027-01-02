-- Animal Haven: the whole MySQL 8 schema as it was when Flyway was added (round 3).
-- It is exactly what Hibernate's "ddl-auto=update" used to create from the entity classes
-- (taken with mysqldump from a database made that way), so an existing database already matches it.
--
-- Rules for this folder:
--   * never change this file again: Flyway remembers its checksum and refuses to start if it differs;
--   * every later change to a table is a NEW file: V2__what_changed.sql, V3__... (ALTER TABLE ...),
--     together with the matching change in the entity class (the app checks that both agree).
--
-- Tables come in this order because of the foreign keys: users and category first, then pet, then the rest.

-- one row = one person who can log in
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `active` bit(1) NOT NULL,
  `address` varchar(255) DEFAULT NULL,
  `city` varchar(255) DEFAULT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `demo_account` bit(1) NOT NULL,
  `email` varchar(255) NOT NULL,
  `name` varchar(255) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `role` varchar(255) DEFAULT NULL,
  `token_version` int NOT NULL,
  `verified` bit(1) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK6dotkott2kjsp8vw4d0m25fb7` (`email`)
) ENGINE=InnoDB;

-- animal types: Dog, Cat, Bird ...
CREATE TABLE `category` (
  `id` int NOT NULL AUTO_INCREMENT,
  `description` varchar(255) DEFAULT NULL,
  `icon` varchar(255) DEFAULT NULL,
  `name` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK46ccwnsi9409t36lurvtyljak` (`name`)
) ENGINE=InnoDB;

-- one row = one animal
CREATE TABLE `pet` (
  `id` int NOT NULL AUTO_INCREMENT,
  `adopted_by_city` varchar(255) DEFAULT NULL,
  `adopted_by_name` varchar(255) DEFAULT NULL,
  `adopted_date` date DEFAULT NULL,
  `age` varchar(255) DEFAULT NULL,
  `breed` varchar(255) DEFAULT NULL,
  `city` varchar(255) DEFAULT NULL,
  `color` varchar(255) DEFAULT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `description` varchar(1000) DEFAULT NULL,
  `gender` varchar(255) DEFAULT NULL,
  `health_notes` varchar(500) DEFAULT NULL,
  `image_url` varchar(300) DEFAULT NULL,
  `name` varchar(255) DEFAULT NULL,
  `neutered` bit(1) DEFAULT NULL,
  `review_note` varchar(300) DEFAULT NULL,
  `size` varchar(255) DEFAULT NULL,
  `status` varchar(255) DEFAULT NULL,
  `vaccinated` bit(1) DEFAULT NULL,
  `adopted_by` int DEFAULT NULL,
  `category_id` int DEFAULT NULL,
  `posted_by` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_pet_status` (`status`),
  KEY `idx_pet_posted_by` (`posted_by`),
  KEY `idx_pet_city` (`city`),
  KEY `idx_pet_created_at` (`created_at`),
  KEY `FKie5ooel3y8knghgxd1qg9ajs4` (`adopted_by`),
  KEY `FK27he6ajeywvj8qjd8mmulygnl` (`category_id`),
  CONSTRAINT `FK27he6ajeywvj8qjd8mmulygnl` FOREIGN KEY (`category_id`) REFERENCES `category` (`id`),
  CONSTRAINT `FK9jqqvqmrgyf2xhgfdflt6ta6f` FOREIGN KEY (`posted_by`) REFERENCES `users` (`id`),
  CONSTRAINT `FKie5ooel3y8knghgxd1qg9ajs4` FOREIGN KEY (`adopted_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB;

-- one row = one person asking for one pet
CREATE TABLE `adoption_request` (
  `id` int NOT NULL AUTO_INCREMENT,
  `address` varchar(255) DEFAULT NULL,
  `admin_note` varchar(300) DEFAULT NULL,
  `decision_date` datetime(6) DEFAULT NULL,
  `experience` varchar(255) DEFAULT NULL,
  `has_other_pets` bit(1) DEFAULT NULL,
  `home_type` varchar(255) DEFAULT NULL,
  `message` varchar(1000) DEFAULT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `request_date` datetime(6) DEFAULT NULL,
  `status` varchar(255) DEFAULT NULL,
  `visit_date` datetime(6) DEFAULT NULL,
  `visit_place` varchar(255) DEFAULT NULL,
  `pet_id` int DEFAULT NULL,
  `user_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_request_status` (`status`),
  KEY `idx_request_pet_status` (`pet_id`,`status`),
  KEY `idx_request_user` (`user_id`),
  KEY `idx_request_date` (`request_date`),
  CONSTRAINT `FKgcmiejxkuidblm6oho0wllk46` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `FKtdj99dn3unagfejemwupfjenu` FOREIGN KEY (`pet_id`) REFERENCES `pet` (`id`)
) ENGINE=InnoDB;

-- the heart button: one row per (person, pet)
CREATE TABLE `favorite` (
  `id` int NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `pet_id` int DEFAULT NULL,
  `user_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKoodbgen6i6iro6u2twr30u46c` (`user_id`,`pet_id`),
  KEY `FKfcbqhey8aaypcl38aumjxoo1r` (`pet_id`),
  CONSTRAINT `FKa2lwa7bjrnbti5v12mga2et1y` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `FKfcbqhey8aaypcl38aumjxoo1r` FOREIGN KEY (`pet_id`) REFERENCES `pet` (`id`)
) ENGINE=InnoDB;

-- the bell icon
CREATE TABLE `notification` (
  `id` int NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `link` varchar(255) DEFAULT NULL,
  `message` varchar(255) DEFAULT NULL,
  `seen` bit(1) NOT NULL,
  `user_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_notification_user_seen` (`user_id`,`seen`),
  CONSTRAINT `FKnk4ftb5am9ubmkv1661h15ds9` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB;

-- email codes (verify email, reset password)
CREATE TABLE `otp_code` (
  `id` int NOT NULL AUTO_INCREMENT,
  `attempts` int NOT NULL,
  `code` varchar(255) DEFAULT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `expires_at` datetime(6) DEFAULT NULL,
  `pending_city` varchar(60) DEFAULT NULL,
  `pending_name` varchar(60) DEFAULT NULL,
  `pending_password_hash` varchar(100) DEFAULT NULL,
  `pending_phone` varchar(20) DEFAULT NULL,
  `purpose` varchar(255) DEFAULT NULL,
  `used` bit(1) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_otp_email_purpose` (`email`,`purpose`)
) ENGINE=InnoDB;

-- happy adoption stories
CREATE TABLE `story` (
  `id` int NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `text` varchar(1500) DEFAULT NULL,
  `pet_id` int DEFAULT NULL,
  `user_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FKmb3yxr90wtxoa4e3wpy4w5t3u` (`pet_id`),
  KEY `FKsw852hm0bw9owsnyjifithh6b` (`user_id`),
  CONSTRAINT `FKmb3yxr90wtxoa4e3wpy4w5t3u` FOREIGN KEY (`pet_id`) REFERENCES `pet` (`id`),
  CONSTRAINT `FKsw852hm0bw9owsnyjifithh6b` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB;

-- messages from the Contact page
CREATE TABLE `contact_message` (
  `id` int NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `message` varchar(2000) DEFAULT NULL,
  `name` varchar(255) DEFAULT NULL,
  `seen` bit(1) NOT NULL,
  `subject` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;

