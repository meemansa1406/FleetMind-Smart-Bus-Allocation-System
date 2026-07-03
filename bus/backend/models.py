import mysql.connector
from mysql.connector import Error
from config import Config
from datetime import datetime
import json

class Database:
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance.connection = None
        return cls._instance
    
    def connect(self):
        try:
            if self.connection is None or not self.connection.is_connected():
                self.connection = mysql.connector.connect(**Config.DB_CONFIG)
            return self.connection
        except Error as e:
            print(f"Database connection error: {e}")
            return None
    
    def get_cursor(self):
        conn = self.connect()
        return conn.cursor(dictionary=True) if conn else None
    
    def commit(self):
        if self.connection and self.connection.is_connected():
            self.connection.commit()
    
    def close(self):
        if self.connection and self.connection.is_connected():
            self.connection.close()

class Student:
    @staticmethod
    def get_by_id(student_id):
        db = Database()
        cursor = db.get_cursor()
        if cursor:
            cursor.execute("SELECT * FROM students WHERE student_id = %s", (student_id,))
            result = cursor.fetchone()
            cursor.close()
            db.close()
            return result
        return None
    
    @staticmethod
    def create_travel_request(student_id, route_name, shift):
        db = Database()
        cursor = db.get_cursor()
        if cursor:
            today = datetime.now().date()
            cursor.execute("""
                INSERT INTO travel_requests (student_id, route_name, shift, request_date)
                VALUES (%s, %s, %s, %s)
            """, (student_id, route_name, shift, today))
            db.commit()
            cursor.close()
            db.close()
            return True
        return False
    
    @staticmethod
    def get_my_allocations(student_id):
        db = Database()
        cursor = db.get_cursor()
        if cursor:
            cursor.execute("""
                SELECT vbl.*, b.bus_number, b.capacity, ba.shift
                FROM verified_boarding_list vbl
                JOIN buses b ON vbl.bus_id = b.id
                JOIN bus_allocations ba ON vbl.allocation_id = ba.id
                WHERE vbl.student_id = %s AND vbl.boarding_status = 'Pending'
            """, (student_id,))
            result = cursor.fetchall()
            cursor.close()
            db.close()
            return result
        return []

class Driver:
    @staticmethod
    def get_by_id(driver_id):
        db = Database()
        cursor = db.get_cursor()
        if cursor:
            cursor.execute("SELECT * FROM drivers WHERE driver_id = %s", (driver_id,))
            result = cursor.fetchone()
            cursor.close()
            db.close()
            return result
        return None
    
    @staticmethod
    def update_bus_status(bus_id, fuel_level, cleanliness, mechanical_status, is_ready):
        db = Database()
        cursor = db.get_cursor()
        if cursor:
            cursor.execute("""
                UPDATE buses 
                SET fuel_level = %s, cleanliness = %s, mechanical_status = %s, is_ready = %s
                WHERE id = %s
            """, (fuel_level, cleanliness, mechanical_status, is_ready, bus_id))
            db.commit()
            cursor.close()
            db.close()
            return True
        return False
    
    @staticmethod
    def get_boarding_list(driver_id):
        db = Database()
        cursor = db.get_cursor()
        if cursor:
            cursor.execute("""
                SELECT s.name, s.student_id, s.phone, vbl.route_name, vbl.shift, vbl.boarding_status
                FROM verified_boarding_list vbl
                JOIN students s ON vbl.student_id = s.student_id
                JOIN drivers d ON d.bus_id = vbl.bus_id
                WHERE d.driver_id = %s AND vbl.boarding_status = 'Pending'
            """, (driver_id,))
            result = cursor.fetchall()
            cursor.close()
            db.close()
            return result
        return []

class MTO:
    @staticmethod
    def verify_login(username, password):
        db = Database()
        cursor = db.get_cursor()
        if cursor:
            cursor.execute("SELECT * FROM mto_users WHERE username = %s", (username,))
            user = cursor.fetchone()
            cursor.close()
            db.close()
            if user and password == user['password']:
                return user
        return None
    
    @staticmethod
    def get_all_travel_requests():
        db = Database()
        cursor = db.get_cursor()
        if cursor:
            cursor.execute("""
                SELECT tr.*, s.name, s.phone
                FROM travel_requests tr
                JOIN students s ON tr.student_id = s.student_id
                WHERE tr.status = 'Pending'
                ORDER BY tr.route_name, tr.shift
            """)
            result = cursor.fetchall()
            cursor.close()
            db.close()
            return result
        return []
    
    @staticmethod
    def get_available_buses():
        db = Database()
        cursor = db.get_cursor()
        if cursor:
            cursor.execute("""
                SELECT * FROM buses 
                WHERE is_ready = TRUE AND maintenance_needed = FALSE
                ORDER BY capacity
            """)
            result = cursor.fetchall()
            cursor.close()
            db.close()
            return result
        return []
    
    @staticmethod
    def create_verified_boarding_list(allocation_id, bus_id, student_ids, route_name, shift):
        db = Database()
        cursor = db.get_cursor()
        if cursor:
            for student_id in student_ids:
                cursor.execute("""
                    INSERT INTO verified_boarding_list 
                    (allocation_id, student_id, bus_id, route_name, shift)
                    VALUES (%s, %s, %s, %s, %s)
                """, (allocation_id, student_id, bus_id, route_name, shift))
            db.commit()
            cursor.close()
            db.close()
            return True
        return False

class Bus:
    @staticmethod
    def get_all():
        db = Database()
        cursor = db.get_cursor()
        if cursor:
            cursor.execute("SELECT * FROM buses ORDER BY capacity")
            result = cursor.fetchall()
            cursor.close()
            db.close()
            return result
        return []
    
    @staticmethod
    def get_by_id(bus_id):
        db = Database()
        cursor = db.get_cursor()
        if cursor:
            cursor.execute("SELECT * FROM buses WHERE id = %s", (bus_id,))
            result = cursor.fetchone()
            cursor.close()
            db.close()
            return result
        return None

class BusMerge:
    @staticmethod
    def create_merge(source_route, target_route, target_bus, student_ids, student_names):
        db = Database()
        cursor = db.get_cursor()
        
        cursor.execute("""
            INSERT INTO bus_merges 
            (source_route, target_route, target_bus, student_count, student_ids, student_names, created_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """, (source_route, target_route, target_bus, len(student_ids), 
              json.dumps(student_ids), json.dumps(student_names), datetime.now()))
        
        db.commit()
        merge_id = cursor.lastrowid
        cursor.close()
        db.close()
        
        return merge_id
    
    @staticmethod
    def get_merges_for_route(route):
        db = Database()
        cursor = db.get_cursor()
        cursor.execute("""
            SELECT * FROM bus_merges 
            WHERE source_route = %s OR target_route = %s
            ORDER BY created_at DESC
        """, (route, route))
        merges = cursor.fetchall()
        cursor.close()
        db.close()
        return merges