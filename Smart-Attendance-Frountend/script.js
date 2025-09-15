// ----- Data Storage -----
let students = JSON.parse(localStorage.getItem("students")) || [];
let studentPhotos = JSON.parse(localStorage.getItem("studentPhotos")) || {};
let attendance = JSON.parse(localStorage.getItem("attendance")) || {};

// ----- Navigation -----
function showSection(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.querySelectorAll('nav ul li a').forEach(a => a.classList.remove('active'));
  document.getElementById("nav" + id.charAt(0).toUpperCase() + id.slice(1)).classList.add('active');
  if (id === 'home') renderHome();
  if (id === 'student') renderStudents();
  if (id === 'admin') renderAttendance();
}

// ----- Home Dashboard -----
function renderHome() {
  document.getElementById("totalStudents").innerText = students.length;
  const today = new Date().toISOString().split("T")[0];
  let present = 0, absent = 0;
  for (let k in attendance) {
    if (attendance[k].date === today) {
      if (attendance[k].status === "Present") present++;
      else absent++;
    }
  }
  document.getElementById("attendanceToday").innerText = present;
  document.getElementById("absentStudents").innerText = absent;
}

// ----- Student CRUD -----
function addStudent() {
  let id = document.getElementById("studentId").value.trim();
  let name = document.getElementById("studentName").value.trim();
  let cls = document.getElementById("studentClass").value.trim();
  if (!id || !name || !cls) { alert("Please fill all fields"); return; }
  students.push({ id, name, cls });
  localStorage.setItem("students", JSON.stringify(students));
  alert("Student added! Capture photo now.");
  document.getElementById("studentId").value = "";
  document.getElementById("studentName").value = "";
  document.getElementById("studentClass").value = "";
  renderStudents();
}

function renderStudents() {
  let grid = document.getElementById("studentsGrid");
  grid.innerHTML = "";
  students.forEach(s => {
    let photo = s.id in studentPhotos ? studentPhotos[s.id] : "https://via.placeholder.com/100";
    let card = document.createElement("div");
    card.className = "student-card";
    card.innerHTML = `
            <img src="${photo}">
            <h3>${s.name}</h3>
            <p>ID: ${s.id}</p>
            <p>Class: ${s.cls}</p>
            <button onclick="deleteStudent('${s.id}')">Delete</button>
        `;
    grid.appendChild(card);
  });
}

function searchStudent() {
  let query = document.getElementById("searchStudent").value.toLowerCase();
  let grid = document.getElementById("studentsGrid");
  grid.innerHTML = "";
  students.filter(s => s.id.toLowerCase().includes(query) || s.name.toLowerCase().includes(query))
    .forEach(s => {
      let photo = s.id in studentPhotos ? studentPhotos[s.id] : "https://via.placeholder.com/100";
      let card = document.createElement("div");
      card.className = "student-card";
      card.innerHTML = `
                <img src="${photo}">
                <h3>${s.name}</h3>
                <p>ID: ${s.id}</p>
                <p>Class: ${s.cls}</p>
                <button onclick="deleteStudent('${s.id}')">Delete</button>
            `;
      grid.appendChild(card);
    });
}

function deleteStudent(id) {
  if (confirm("Delete this student?")) {
    students = students.filter(s => s.id !== id);
    delete studentPhotos[id];
    localStorage.setItem("students", JSON.stringify(students));
    localStorage.setItem("studentPhotos", JSON.stringify(studentPhotos));
    renderStudents();
  }
}

// ----- Camera for Register Page -----
let webcam = document.getElementById("registerWebcam");
navigator.mediaDevices.getUserMedia({ video: true })
  .then(stream => { webcam.srcObject = stream; })
  .catch(() => alert("Camera not accessible. Please allow camera access."));

function capturePhoto() {
  if (students.length === 0) { alert("Add a student first"); return; }
  let s = students[students.length - 1];
  let canvas = document.createElement("canvas");
  canvas.width = webcam.videoWidth;
  canvas.height = webcam.videoHeight;
  canvas.getContext("2d").drawImage(webcam, 0, 0, canvas.width, canvas.height);
  studentPhotos[s.id] = canvas.toDataURL("image/png");
  localStorage.setItem("studentPhotos", JSON.stringify(studentPhotos));
  document.getElementById("photoStatus").innerText = "Photo captured!";
  renderStudents();
}

// ----- Attendance -----
function renderAttendance() {
  let container = document.getElementById("attendanceTableContainer");
  container.innerHTML = "";
  let date = document.getElementById("attendanceDate").value || new Date().toISOString().split("T")[0];

  let table = document.createElement("table");
  table.innerHTML = `<thead><tr><th>ID</th><th>Name</th><th>Status</th></tr></thead>`;
  let tbody = document.createElement("tbody");

  students.forEach(s => {
    let key = s.id + "_" + date;
    let status = attendance[key]?.status || "Absent";
    let row = document.createElement("tr");
    row.innerHTML = `<td>${s.id}</td><td>${s.name}</td>
            <td>
                <select onchange="updateAttendance('${s.id}', this.value)">
                    <option value="Present" ${status === "Present" ? "selected" : ""}>Present</option>
                    <option value="Absent" ${status === "Absent" ? "selected" : ""}>Absent</option>
                </select>
            </td>`;
    tbody.appendChild(row);
  });
  table.appendChild(tbody);
  container.appendChild(table);
}

function updateAttendance(id, status) {
  let date = document.getElementById("attendanceDate").value || new Date().toISOString().split("T")[0];
  attendance[id + "_" + date] = { status, date };
  localStorage.setItem("attendance", JSON.stringify(attendance));
}

function markAllPresent() {
  let date = document.getElementById("attendanceDate").value || new Date().toISOString().split("T")[0];
  students.forEach(s => attendance[s.id + "_" + date] = { status: "Present", date });
  localStorage.setItem("attendance", JSON.stringify(attendance));
  renderAttendance();
}

function markAllAbsent() {
  let date = document.getElementById("attendanceDate").value || new Date().toISOString().split("T")[0];
  students.forEach(s => attendance[s.id + "_" + date] = { status: "Absent", date });
  localStorage.setItem("attendance", JSON.stringify(attendance));
  renderAttendance();
}

// ----- Face Scanning Animation -----
let scanVideo = document.getElementById("webcam");
let scanCanvas = document.getElementById("scanCanvas");
let scanCtx = scanCanvas.getContext("2d");

navigator.mediaDevices.getUserMedia({ video: true })
  .then(stream => { scanVideo.srcObject = stream; })
  .catch(() => document.getElementById("scanStatus").innerText = "Camera not accessible");

function animateScan() {
  scanCtx.clearRect(0, 0, scanCanvas.width, scanCanvas.height);
  let lines = 6;
  for (let i = 0; i < lines; i++) {
    scanCtx.strokeStyle = "#d4af37";
    scanCtx.lineWidth = 2;
    scanCtx.beginPath();
    scanCtx.moveTo(0, i * (scanCanvas.height / lines));
    scanCtx.lineTo(scanCanvas.width, i * (scanCanvas.height / lines));
    scanCtx.stroke();
  }
  requestAnimationFrame(animateScan);
}
animateScan();

// ----- Initialize -----
renderHome();
renderStudents();
renderAttendance();
