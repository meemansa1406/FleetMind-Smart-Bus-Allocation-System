-- INSERT SAMPLE STUDENTS (password: student123)
INSERT INTO students (student_id, name, email, password, phone, route_name) VALUES
('STU001', 'Amit Sharma', 'amit@university.edu', 'scrypt:32768:8:1$KzNqXzJm$8a7b6c5d4e3f2a1b', '9876543210', 'Mukhani'),
('STU002', 'Priya Verma', 'priya@university.edu', 'scrypt:32768:8:1$KzNqXzJm$8a7b6c5d4e3f2a1b', '9876543211', 'Rampur Road'),
('STU003', 'Rahul Nautiyal', 'rahul@university.edu', 'scrypt:32768:8:1$KzNqXzJm$8a7b6c5d4e3f2a1b', '9876543212', 'Nawabi Road'),
('STU004', 'Neha Bisht', 'neha@university.edu', 'scrypt:32768:8:1$KzNqXzJm$8a7b6c5d4e3f2a1b', '9876543213', 'Jolikot'),
('STU005', 'Kunal Joshi', 'kunal@university.edu', 'scrypt:32768:8:1$KzNqXzJm$8a7b6c5d4e3f2a1b', '9876543214', 'Bhowali'),
('STU006', 'Simran Kaur', 'simran@university.edu', 'scrypt:32768:8:1$KzNqXzJm$8a7b6c5d4e3f2a1b', '9876543215', 'Mukhani'),
('STU007', 'Vikram Singh', 'vikram@university.edu', 'scrypt:32768:8:1$KzNqXzJm$8a7b6c5d4e3f2a1b', '9876543216', 'Rampur Road'),
('STU008', 'Pooja Pant', 'pooja@university.edu', 'scrypt:32768:8:1$KzNqXzJm$8a7b6c5d4e3f2a1b', '9876543217', 'Laldath');

-- INSERT SAMPLE DRIVERS (password: driver123)
INSERT INTO drivers (driver_id, name, email, password, phone, bus_id) VALUES
('DRV001', 'Rajesh Kumar', 'rajesh@bus.com', 'scrypt:32768:8:1$LmNpOqRs$9b8c7d6e5f4g3h2i', '9988776655', 1),
('DRV002', 'Mohan Singh', 'mohan@bus.com', 'scrypt:32768:8:1$LmNpOqRs$9b8c7d6e5f4g3h2i', '9988776656', 2),
('DRV003', 'Suresh Rawat', 'suresh@bus.com', 'scrypt:32768:8:1$LmNpOqRs$9b8c7d6e5f4g3h2i', '9988776657', 3);