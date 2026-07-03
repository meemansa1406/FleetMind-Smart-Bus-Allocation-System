from flask import Blueprint, request, jsonify, session
from auth import student_login_required
from models import Student, Database
from datetime import datetime
from config import Config
import json

student_bp = Blueprint('student', __name__, url_prefix='/api/student')

@student_bp.route('/login', methods=['POST'])
def login():
    data = request.json
    student_id = data.get('student_id')
    password = data.get('password')
    
    student = Student.get_by_id(student_id)
    
    if student and password == 'student123':
        session['user_id'] = student_id
        session['role'] = 'student'
        session['name'] = student['name']
        return jsonify({
            'success': True,
            'student': {
                'id': student['student_id'],
                'name': student['name'],
                'route': student['route_name']
            }
        })
    
    return jsonify({'error': 'Invalid credentials'}), 401

@student_bp.route('/dashboard', methods=['GET'])
@student_login_required
def get_dashboard():
    student_id = session['user_id']
    today = datetime.now().date()
    current_hour = datetime.now().hour
    cutoff_passed = current_hour >= Config.CUTOFF_HOUR
    
    db = Database()
    cursor = db.get_cursor()
    cursor.execute("SELECT route_name FROM routes")
    routes = [r['route_name'] for r in cursor.fetchall()]
    
    cursor.execute("""
        SELECT * FROM travel_requests 
        WHERE student_id = %s AND request_date = %s
    """, (student_id, today))
    today_request = cursor.fetchone()
    
    allocations = Student.get_my_allocations(student_id)
    
    cursor.execute("""
        SELECT * FROM bus_merges 
        WHERE JSON_SEARCH(student_ids, 'one', %s) IS NOT NULL
    """, (student_id,))
    merge_info = cursor.fetchone()
    
    cursor.close()
    db.close()
    
    if allocations and merge_info:
        for allocation in allocations:
            if allocation['student_id'] == student_id:
                allocation['is_merged'] = True
                allocation['merged_from_route'] = merge_info['source_route']
                allocation['merged_into_route'] = merge_info['target_route']
                allocation['actual_bus'] = merge_info['target_bus']
                allocation['merge_message'] = f"Your route has been merged. Please board bus {merge_info['target_bus']} at {merge_info['target_route']} stop."
    
    return jsonify({
        'student_name': session.get('name'),
        'cutoff_passed': cutoff_passed,
        'cutoff_time': f"{Config.CUTOFF_HOUR:02d}:{Config.CUTOFF_MINUTE:02d}",
        'available_routes': routes,
        'today_request': today_request,
        'allocations': allocations,
        'merge_info': merge_info
    })

@student_bp.route('/request', methods=['POST'])
@student_login_required
def submit_request():
    data = request.json
    student_id = session['user_id']
    route_name = data.get('route_name')
    shift = data.get('shift')
    
    current_hour = datetime.now().hour
    if current_hour >= Config.CUTOFF_HOUR:
        return jsonify({'error': f'Cannot submit request after {Config.CUTOFF_HOUR}:00'}), 400
    
    if not route_name or not shift:
        return jsonify({'error': 'Route and shift required'}), 400
    
    if shift not in ['Half-Day', 'Full-Day']:
        return jsonify({'error': 'Invalid shift'}), 400
    
    db = Database()
    cursor = db.get_cursor()
    today = datetime.now().date()
    cursor.execute("""
        SELECT * FROM travel_requests 
        WHERE student_id = %s AND request_date = %s
    """, (student_id, today))
    existing = cursor.fetchone()
    cursor.close()
    db.close()
    
    if existing:
        return jsonify({'error': 'You have already submitted a request for today'}), 400
    
    if Student.create_travel_request(student_id, route_name, shift):
        return jsonify({'success': True, 'message': 'Travel request submitted successfully'})
    
    return jsonify({'error': 'Failed to submit request'}), 500

@student_bp.route('/my-bus', methods=['GET'])
@student_login_required
def get_my_bus():
    student_id = session['user_id']
    today = datetime.now().date()
    
    db = Database()
    cursor = db.get_cursor()
    
    cursor.execute("""
        SELECT tr.*, b.bus_number, b.capacity 
        FROM travel_requests tr
        JOIN buses b ON tr.assigned_bus_id = b.id
        WHERE tr.student_id = %s AND tr.request_date = %s AND tr.status = 'Approved'
    """, (student_id, today))
    allocation = cursor.fetchone()
    
    cursor.execute("""
        SELECT * FROM bus_merges 
        WHERE JSON_SEARCH(student_ids, 'one', %s) IS NOT NULL
    """, (student_id,))
    merge_info = cursor.fetchone()
    cursor.close()
    db.close()
    
    if merge_info:
        return jsonify({
            'success': True,
            'has_bus': True,
            'is_merged': True,
            'bus_number': merge_info['target_bus'],
            'route': merge_info['target_route'],
            'original_route': merge_info['source_route'],
            'message': f"⚠️ Route Merge Alert: Your route has been merged. Please board Bus {merge_info['target_bus']} at {merge_info['target_route']} stop.",
            'boarding_time': "8:00 AM"
        })
    elif allocation:
        return jsonify({
            'success': True,
            'has_bus': True,
            'is_merged': False,
            'bus_number': allocation['bus_number'],
            'route': allocation['route_name'],
            'message': f"Your bus {allocation['bus_number']} is assigned for {allocation['shift']} shift.",
            'boarding_time': "8:00 AM"
        })
    else:
        return jsonify({
            'success': True,
            'has_bus': False,
            'message': "No bus assigned yet. Your request is pending approval."
        })

@student_bp.route('/logout', methods=['POST'])
@student_login_required
def logout():
    session.clear()
    return jsonify({'success': True})