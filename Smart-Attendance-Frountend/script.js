// Global Data
let students = JSON.parse(localStorage.getItem("students")) || [];
let attendance = JSON.parse(localStorage.getItem("attendance")) || {};
let currentUser = localStorage.getItem("currentUser") || "";

// Show Sections
function showSection(sectionId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(sectionId).classList.add('active');
  if (sectionId === "dashboard") renderDashboard();
  if (sectionId === "students") renderStudents();
  if (sectionId === "attendance") renderAttendance();
}

// Login
function togglePassword() { document.getElementById("password").type = document.getElementById("password").type === 'password' ? 'text' : 'password'; }

function login() {
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;
  if (!username || !password) { document.getElementById("errorMsg").innerText = "Enter username & password"; return; }
  currentUser = username;
  localStorage.setItem("currentUser", username);
  showSection("dashboard");
}

// Logout
function logout() { currentUser = ""; localStorage.removeItem("currentUser"); showSection("login"); }

// Dashboard
function renderDashboard() {
  document.getElementById("welcomeMsg").innerText = `Welcome, ${currentUser}`;
  document.getElementById("totalStudents").innerText = students.length;
  const today = new Date().toISOString().split("T")[0];
  let todayAttendance = 0, absentCount = 0;
  for (let key in attendance) { if (attendance[key].date === today) { todayAttendance++; if (attendance[key].status === "Absent") absentCount++; } }
  document.getElementById("attendanceToday").innerText = todayAttendance;
  document.getElementById("absentStudents").innerText = absentCount;
  const recentList = document.getElementById("recentList"); recentList.innerHTML = "";
  for (let key in attendance) {
    let li = document.createElement("li");
    li.innerText = `${key.split("_")[0]} - ${attendance[key].status} (${attendance[key].date})`;
    recentList.appendChild(li);
  }
}

// Students
function renderStudents() {
  const tbody = document.querySelector("#studentsTable tbody"); tbody.innerHTML = "";
  students.forEach((s, index) => {
    let tr = document.createElement("tr");
    tr.innerHTML = `<td>${s.id}</td><td>${s.name}</td><td>${s.class}</td>
      <td>
        <button onclick="editStudent(${index})">✏️</button>
        <button onclick="deleteStudent(${index})">🗑️</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

function showAddStudentForm() { document.getElementById("studentForm").style.display = "block"; }
function hideAddStudentForm() { document.getElementById("studentForm").style.display = "none"; }

function saveStudent() {
  const id = document.getElementById("studentId").value;
  const name = document.getElementById("studentName").value;
  const sClass = document.getElementById("studentClass").value;
  if (id && name && sClass) {
    students.push({ id, name, class: sClass });
    localStorage.setItem("students", JSON.stringify(students));
    renderStudents();
    hideAddStudentForm();
  } else alert("Fill all fields");
}

function editStudent(index) {
  const s = students[index];
  document.getElementById("studentId").value = s.id;
  document.getElementById("studentName").value = s.name;
  document.getElementById("studentClass").value = s.class;
  students.splice(index, 1);
  showAddStudentForm();
}

function deleteStudent(index) { if (confirm("Are you sure?")) { students.splice(index, 1); localStorage.setItem("students", JSON.stringify(students)); renderStudents(); } }

function searchStudent() {
  const query = document.getElementById("searchStudent").value.toLowerCase();
  const tbody = document.querySelector("#studentsTable tbody"); tbody.innerHTML = "";
  students.filter(s => s.name.toLowerCase().includes(query) || s.id.toLowerCase().includes(query))
    .forEach((s, index) => {
      let tr = document.createElement("tr");
      tr.innerHTML = `<td>${s.id}</td><td>${s.name}</td><td>${s.class}</td>
      <td><button onclick="editStudent(${index})">✏️</button><button onclick="deleteStudent(${index})">🗑️</button></td>`;
      tbody.appendChild(tr);
    });
}

// Attendance
function renderAttendance() {
  const tbody = document.querySelector("#attendanceTable tbody"); tbody.innerHTML = "";
  const date = document.getElementById("attendanceDate").value;
  students.forEach(s => {
    const key = s.id + "_" + date;
    const status = attendance[key]?.status || "Absent";
    let tr = document.createElement("tr");
    tr.innerHTML = `<td>${s.id}</td><td>${s.name}</td>
      <td><select onchange="updateAttendance('${s.id}',this.value)">
        <option value="Present" ${status === 'Present' ? 'selected' : ''}>Present</option>
        <option value="Absent" ${status === 'Absent' ? 'selected' : ''}>Absent</option>
      </select></td>`;
    tbody.appendChild(tr);
  });
}

function updateAttendance(id, status) {
  const date = document.getElementById("attendanceDate").value;
  const key = id + "_" + date;
  attendance[key] = { status, date };
  localStorage.setItem("attendance", JSON.stringify(attendance));
}

function markAllPresent() { const date = document.getElementById("attendanceDate").value; students.forEach(s => updateAttendance(s.id, "Present")); renderAttendance(); }
function markAllAbsent() { const date = document.getElementById("attendanceDate").value; students.forEach(s => updateAttendance(s.id, "Absent")); renderAttendance(); }

// Facial Scan Feature
let webcam = document.getElementById("webcam");
let canvas = document.getElementById("scanCanvas");
let ctx = canvas.getContext("2d");
let scanning = false;
let lineY = 0;
let scanInterval;

async function startFaceScan() {
  document.getElementById("scanStatus").innerText = "Status: Scanning...";
  scanning = true;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    webcam.srcObject = stream;
  } catch (err) { alert("Cannot access webcam: " + err); return; }
  lineY = 0;
  scanInterval = setInterval(drawScanLine, 20);
}

function drawScanLine() {
  if (!scanning) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(102,126,234,0.2)";
  ctx.fillRect(0, lineY, canvas.width, 4);
  lineY += 2;
  if (lineY > canvas.height) { lineY = 0; }
}

function stopFaceScan() {
  scanning = false; clearInterval(scanInterval); ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (webcam.srcObject) webcam.srcObject.getTracks().forEach(track => track.stop());
  document.getElementById("scanStatus").innerText = "Status: Done";
}

// Initialize
if (currentUser) showSection("dashboard"); else showSection("login");
