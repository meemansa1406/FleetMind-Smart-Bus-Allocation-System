from flask import Blueprint, request, jsonify, session
from auth import driver_login_required
from models import Driver, Bus, Database
import json

driver_bp = Blueprint('driver', __name__, url_prefix='/api/driver')

@driver_bp.route('/login', methods=['POST'])
def login():
    data = request.json
    driver_id = data.get('driver_id')
    password = data.get('password')
    
    driver = Driver.get_by_id(driver_id)
    
    if driver and password == 'driver123':
        session['user_id'] = driver_id
        session['role'] = 'driver'
        session['name'] = driver['name']
        session['bus_id'] = driver['bus_id']
        
        bus = Bus.get_by_id(driver['bus_id'])
        
        return jsonify({
            'success': True,
            'driver': {
                'id': driver['driver_id'],
                'name': driver['name'],
                'bus': bus
            }
        })
    
    return jsonify({'error': 'Invalid credentials'}), 401

@driver_bp.route('/dashboard', methods=['GET'])
@driver_login_required
def get_dashboard():
    driver_id = session['user_id']
    bus_id = session['bus_id']
    
    bus = Bus.get_by_id(bus_id)
    boarding_list = Driver.get_boarding_list(driver_id)
    
    return jsonify({
        'driver_name': session.get('name'),
        'bus': bus,
        'boarding_list': boarding_list,
        'has_boarding_list': len(boarding_list) > 0
    })

@driver_bp.route('/my-boarding-list', methods=['GET'])
@driver_login_required
def get_my_boarding_list():
    driver_id = session['user_id']
    
    db = Database()
    cursor = db.get_cursor()
    
    cursor.execute("SELECT route_assigned FROM drivers WHERE driver_id = %s", (driver_id,))
    driver = cursor.fetchone()
    driver_route = driver['route_assigned'] if driver else None
    
    cursor.execute("""
        SELECT tr.student_id, s.name as student_name, tr.route_name, tr.shift
        FROM travel_requests tr
        JOIN students s ON tr.student_id = s.student_id
        WHERE tr.route_name = %s AND tr.status = 'Dispatched'
    """, (driver_route,))
    regular_students = cursor.fetchall()
    
    cursor.execute("""
        SELECT student_ids, student_names, source_route
        FROM bus_merges
        WHERE target_route = %s
    """, (driver_route,))
    merges = cursor.fetchall()
    
    merged_students = []
    for merge in merges:
        student_ids = json.loads(merge['student_ids'])
        student_names = json.loads(merge['student_names'])
        for i, student_id in enumerate(student_ids):
            merged_students.append({
                'student_id': student_id,
                'student_name': student_names[i] if i < len(student_names) else student_id,
                'route_name': merge['source_route'],
                'shift': 'Half-Day',
                'is_merged': True,
                'merged_from': merge['source_route']
            })
    
    cursor.close()
    db.close()
    
    all_students = list(regular_students) + merged_students
    
    return jsonify({
        'success': True,
        'driver_route': driver_route,
        'boarding_list': all_students
    })

@driver_bp.route('/update-status', methods=['POST'])
@driver_login_required
def update_bus_status():
    data = request.json
    bus_id = session['bus_id']
    
    fuel_level = data.get('fuel_level')
    cleanliness = data.get('cleanliness')
    mechanical_status = data.get('mechanical_status')
    is_ready = data.get('is_ready', False)
    
    if Driver.update_bus_status(bus_id, fuel_level, cleanliness, mechanical_status, is_ready):
        return jsonify({'success': True, 'message': 'Bus status updated successfully'})
    
    return jsonify({'error': 'Failed to update status'}), 500

@driver_bp.route('/verify-student', methods=['POST'])
@driver_login_required
def verify_student():
    data = request.json
    student_id = data.get('student_id')
    
    db = Database()
    cursor = db.get_cursor()
    
    cursor.execute("""
        UPDATE verified_boarding_list 
        SET boarding_status = 'Boarded', verified_at = NOW()
        WHERE student_id = %s AND bus_id = %s
    """, (student_id, session['bus_id']))
    
    db.commit()
    cursor.close()
    db.close()
    
    return jsonify({'success': True, 'message': f'Student {student_id} verified'})

@driver_bp.route('/logout', methods=['POST'])
@driver_login_required
def logout():
    session.clear()
    return jsonify({'success': True})