-- CREATE DATABASE
CREATE DATABASE IF NOT EXISTS bus_automation;
USE bus_automation;

-- TABLE: students
CREATE TABLE students (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(15),
    route_name VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- TABLE: drivers
CREATE TABLE drivers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    driver_id VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(15),
    bus_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- TABLE: buses (20+ buses, 15+ seaters)
CREATE TABLE buses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    bus_number VARCHAR(20) UNIQUE NOT NULL,
    capacity INT NOT NULL CHECK (capacity >= 15),
    route_assigned VARCHAR(50),
    fuel_level ENUM('Enough', 'Low', 'Critical') DEFAULT 'Enough',
    cleanliness ENUM('OK', 'Not OK') DEFAULT 'OK',
    mechanical_status ENUM('OK', 'Issue') DEFAULT 'OK',
    is_ready BOOLEAN DEFAULT FALSE,
    maintenance_needed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- TABLE: routes
CREATE TABLE routes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    route_name VARCHAR(50) UNIQUE NOT NULL,
    city VARCHAR(50),
    distance_km INT,
    estimated_time_min INT
);

-- TABLE: travel_requests
CREATE TABLE travel_requests (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id VARCHAR(20),
    route_name VARCHAR(50),
    shift ENUM('Half-Day', 'Full-Day') NOT NULL,
    request_date DATE,
    status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(student_id)
);

-- TABLE: bus_allocations
CREATE TABLE bus_allocations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    bus_id INT,
    route_name VARCHAR(50),
    shift ENUM('Half-Day', 'Full-Day') NOT NULL,
    allocation_date DATE,
    mto_approved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (bus_id) REFERENCES buses(id)
);

-- TABLE: verified_boarding_list
CREATE TABLE verified_boarding_list (
    id INT PRIMARY KEY AUTO_INCREMENT,
    allocation_id INT,
    student_id VARCHAR(20),
    bus_id INT,
    route_name VARCHAR(50),
    shift ENUM('Half-Day', 'Full-Day'),
    boarding_status ENUM('Boarded', 'Not Boarded', 'Pending') DEFAULT 'Pending',
    verified_at TIMESTAMP,
    FOREIGN KEY (allocation_id) REFERENCES bus_allocations(id),
    FOREIGN KEY (student_id) REFERENCES students(student_id),
    FOREIGN KEY (bus_id) REFERENCES buses(id)
);

-- TABLE: mto_users
CREATE TABLE mto_users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100),
    full_name VARCHAR(100)
);

-- INSERT MTO DEFAULT USER
INSERT INTO mto_users (username, password, email, full_name) 
VALUES ('mto_admin', 'mto@123', 'mto@university.edu', 'Transport Officer');

-- INSERT 20+ BUSES (15+ seaters)
INSERT INTO buses (bus_number, capacity, route_assigned) VALUES
('UP01A1234', 15, 'Mukhani'),
('UP01A1235', 18, 'Rampur Road'),
('UP01A1236', 22, 'Nawabi Road'),
('UP01A1237', 25, 'Jolikot'),
('UP01A1238', 28, 'Bhowali'),
('UP01A1239', 15, 'Laldath'),
('UP01A1240', 18, 'Nainital'),
('UP01A1241', 22, 'Sattal'),
('UP01A1242', 25, 'Haldwani Main'),
('UP01A1243', 28, 'Kathgodam'),
('UP01A1244', 15, 'Kusumkhera'),
('UP01A1245', 18, 'Damuadhunga'),
('UP01A1246', 22, 'Haldwani City'),
('UP01A1247', 25, 'Mukhani Extended'),
('UP01A1248', 28, 'Rampur Road Extended'),
('UP01A1249', 15, 'Nawabi Road Extended'),
('UP01A1250', 18, 'Jolikot Extended'),
('UP01A1251', 22, 'Bhowali Extended'),
('UP01A1252', 25, 'Laldath Extended'),
('UP01A1253', 28, 'Haldwani Outer'),
('UP01A1254', 20, 'Nainital Road'),
('UP01A1255', 24, 'Bhimtal Local');

-- INSERT ROUTES
INSERT INTO routes (route_name, city, distance_km, estimated_time_min) VALUES
('Mukhani', 'Haldwani', 25, 45),
('Rampur Road', 'Haldwani', 22, 40),
('Nawabi Road', 'Haldwani', 20, 38),
('Jolikot', 'Haldwani', 28, 50),
('Bhowali', 'Bhowali', 15, 30),
('Laldath', 'Laldath', 18, 35),
('Nainital', 'Nainital', 35, 60),
('Sattal', 'Sattal', 30, 55),
('Kusumkhera', 'Haldwani', 12, 25),
('Damuadhunga', 'Haldwani', 14, 28);
-- Add bus_merges table
CREATE TABLE IF NOT EXISTS bus_merges (
    id INT PRIMARY KEY AUTO_INCREMENT,
    source_route VARCHAR(100) NOT NULL,
    target_route VARCHAR(100) NOT NULL,
    target_bus VARCHAR(50) NOT NULL,
    student_count INT NOT NULL,
    student_ids JSON NOT NULL,
    student_names JSON NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add index for faster queries
CREATE INDEX idx_merges_source ON bus_merges(source_route);
CREATE INDEX idx_merges_target ON bus_merges(target_route);
