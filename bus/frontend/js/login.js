// Student Database
const students = {
    'STU001': { name: 'Amit Sharma', route: 'Mukhani' },
    'STU002': { name: 'Priya Verma', route: 'Rampur Road' },
    'STU003': { name: 'Rahul Nautiyal', route: 'Nawabi Road' },
    'STU004': { name: 'Neha Bisht', route: 'Jolikot' },
    'STU005': { name: 'Kunal Joshi', route: 'Bhowali' },
    // ADD NEW STUDENTS BELOW 
    'STU006': { name: 'Simran Kaur', route: 'Sattal' },
    'STU007': { name: 'Vikram Singh', route: 'Laldath' },
    'STU008': { name: 'Pooja Pant', route: 'Nainital' },
    'STU009': { name: 'Rohan Mehra', route: 'Mukhani' },
    'STU010': { name: 'Anjali Rawat', route: 'Rampur Road' }
};


// Driver Database
const drivers = {
    'DRV001': { name: 'Rajesh Kumar', bus: 'UP01A1234' },
    'DRV002': { name: 'Mohan Singh', bus: 'UP01A1235' },
    'DRV003': { name: 'Suresh Rawat', bus: 'UP01A1236' },
    // ADD NEW DRIVERS BELOW
    'DRV004': { name: 'Ramesh Chand', bus: 'UP01A1237' },
    'DRV005': { name: 'Naresh Kumar', bus: 'UP01A1238' },
    'DRV006': { name: 'Dinesh Yadav', bus: 'UP01A1239' }
};

// Set current date
function setCurrentDate() {
    const dateElement = document.getElementById('currentDate');
    if (dateElement) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const today = new Date().toLocaleDateString('en-US', options);
        dateElement.textContent = today;
    }
}

// Role switching
document.querySelectorAll('.role-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const role = btn.dataset.role;
        document.querySelectorAll('.login-form').forEach(form => form.classList.remove('active'));
        document.getElementById(`${role}-form`).classList.add('active');
    });
});

// Student Login
document.getElementById('studentLoginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const student_id = document.getElementById('student_id').value;
    const password = document.getElementById('student_password').value;
    
    if (students[student_id] && password === 'student123') {
        localStorage.setItem('studentId', student_id);
        localStorage.setItem('studentName', students[student_id].name);
        localStorage.setItem('studentRoute', students[student_id].route);
        localStorage.setItem('userRole', 'student');
        
        console.log('Student logged in:', student_id, students[student_id].name);
        window.location.href = 'student.html';
    } else {
        alert('Invalid credentials!\n\nUse:\nStudent ID: STU001\nPassword: student123');
    }
});

// Driver Login - FIXED to show different names
document.getElementById('driverLoginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const driver_id = document.getElementById('driver_id').value;
    const password = document.getElementById('driver_password').value;
    
    if (drivers[driver_id] && password === 'driver123') {
        // Clear previous driver data
        localStorage.removeItem('driverName');
        
        // Set new driver data
        localStorage.setItem('driverId', driver_id);
        localStorage.setItem('driverName', drivers[driver_id].name);
        localStorage.setItem('driverBus', drivers[driver_id].bus);
        localStorage.setItem('userRole', 'driver');
        
        console.log('Driver logged in:', driver_id, drivers[driver_id].name);
        window.location.href = 'driver.html';
    } else {
        alert('Invalid credentials!\n\nUse:\nDriver ID: DRV001, DRV002, or DRV003\nPassword: driver123');
    }
});

// MTO Login
document.getElementById('mtoLoginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const username = document.getElementById('mto_username').value;
    const password = document.getElementById('mto_password').value;
    
    if (username === 'mto_admin' && password === 'mto@123') {
        localStorage.setItem('mtoName', 'Transport Officer');
        localStorage.setItem('userRole', 'mto');
        
        console.log('MTO logged in');
        window.location.href = 'mto.html';
    } else {
        alert('Invalid credentials!\n\nUse:\nUsername: mto_admin\nPassword: mto@123');
    }
});

// Forgot Password
document.getElementById('forgotPassword').addEventListener('click', (e) => {
    e.preventDefault();
    alert('Demo Credentials:\n\nStudent: STU001 / student123\nDriver: DRV001 / driver123\nMTO: mto_admin / mto@123');
});

setCurrentDate();