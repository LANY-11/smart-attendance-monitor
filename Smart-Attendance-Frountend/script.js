/* script.js
  Simple front-end-only Smart Attendance demo with simulated face recognition.
  Data persisted in localStorage keys: 'sa_students' and 'sa_attendance'.
*/

/* ---------- Utilities: storage helpers ---------- */
const STUD_KEY = "sa_students";
const ATT_KEY = "sa_attendance";

function loadStudents(){ return JSON.parse(localStorage.getItem(STUD_KEY) || "[]"); }
function saveStudents(list){ localStorage.setItem(STUD_KEY, JSON.stringify(list)); }

function loadAttendance(){ return JSON.parse(localStorage.getItem(ATT_KEY) || "[]"); }
function saveAttendance(list){ localStorage.setItem(ATT_KEY, JSON.stringify(list)); }

/* ---------- Simple SPA navigation ---------- */
function showSection(id){
  document.querySelectorAll(".section").forEach(s => s.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");
  // update some UIs
  if(id === "adminDash") showStudentTable();
  if(id === "studentDash") renderStudentDashboard();
}

/* ---------- Registration & face capture ---------- */
let regCameraStream = null;
let regEmbedding = null; // [r,g,b]

async function startCameraForRegistration(){
  document.getElementById("reg_cam").classList.remove("hidden");
  try {
    regCameraStream = await navigator.mediaDevices.getUserMedia({ video:true, audio:false });
    const video = document.getElementById("reg_video");
    video.srcObject = regCameraStream;
    video.play();
    document.getElementById("reg_msg").textContent = "Camera started. Click 'Take Snapshot' to capture face.";
  } catch(err){
    document.getElementById("reg_msg").textContent = "Camera error: " + err.message;
  }
}

function stopRegistrationCamera(){
  if(regCameraStream){
    regCameraStream.getTracks().forEach(t => t.stop());
    regCameraStream = null;
  }
  document.getElementById("reg_cam").classList.add("hidden");
  document.getElementById("reg_msg").textContent = "";
}

function captureRegistrationSnapshot(){
  const video = document.getElementById("reg_video");
  const canvas = document.getElementById("reg_canvas");
  const ctx = canvas.getContext("2d");
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  // compute average color embedding
  regEmbedding = computeAvgColor(canvas);
  const dataUrl = canvas.toDataURL("image/png");
  document.getElementById("reg_preview").innerHTML = `<img src="${dataUrl}" alt="preview" width="160" style="border-radius:8px"/>`;
  document.getElementById("reg_msg").textContent = "Snapshot captured. Now click Save Registration.";
}

/* ---------- Simple embedding: average RGB ---------- */
function computeAvgColor(canvas){
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  const img = ctx.getImageData(0,0,w,h).data;
  let r=0,g=0,b=0,count=0;
  // sample every 4th pixel to speed
  for(let i=0;i<img.length;i+=16){
    r += img[i]; g += img[i+1]; b += img[i+2];
    count++;
  }
  return [Math.round(r/count), Math.round(g/count), Math.round(b/count)];
}

function distanceEmbed(a,b){
  if(!a || !b) return Infinity;
  const dr = a[0]-b[0], dg = a[1]-b[1], db = a[2]-b[2];
  return Math.sqrt(dr*dr + dg*dg + db*db);
}

/* ---------- Save registration ---------- */
function saveRegistration(){
  const name = document.getElementById("reg_name").value.trim();
  const roll = document.getElementById("reg_roll").value.trim();
  const className = document.getElementById("reg_class").value.trim();
  const section = document.getElementById("reg_section").value.trim();
  if(!name || !roll){
    document.getElementById("reg_msg").textContent = "Name and Roll are required.";
    return;
  }
  if(!regEmbedding){
    document.getElementById("reg_msg").textContent = "Please capture a face snapshot first.";
    return;
  }
  const students = loadStudents();
  // ensure unique roll
  if(students.some(s => s.roll === roll)){
    document.getElementById("reg_msg").textContent = "A student with this roll already exists.";
    return;
  }
  const id = Date.now().toString();
  students.push({ id, name, roll, className, section, faceEmbedding: regEmbedding });
  saveStudents(students);
  document.getElementById("reg_msg").textContent = "Registered " + name + " successfully.";
  // cleanup
  stopRegistrationCamera();
  regEmbedding = null;
  document.getElementById("reg_preview").innerHTML = "";
  // clear fields
  document.getElementById("reg_name").value = "";
  document.getElementById("reg_roll").value = "";
  document.getElementById("reg_class").value = "";
  document.getElementById("reg_section").value = "";
}

/* ---------- Admin login (very simple) ---------- */
function loginAdmin(){
  const pwd = document.getElementById("admin_pwd").value;
  if(pwd === "chairpass"){
    sessionStorage.setItem("sa_role", "admin");
    showSection("adminDash");
  } else {
    alert("Wrong admin password (demo). Try: chairpass");
  }
}

function adminLogout(){
  sessionStorage.removeItem("sa_role");
  showSection("home");
}

/* ---------- Show table of students (Admin) ---------- */
function showStudentTable(){
  const students = loadStudents();
  const tbl = document.getElementById("students_table");
  if(students.length === 0){
    tbl.innerHTML = "<p class='muted'>No students registered yet.</p>";
    return;
  }
  let html = `<table><thead><tr><th>Name</th><th>Roll</th><th>Class</th><th>Face</th><th>Attendance %</th><th>Actions</th></tr></thead><tbody>`;
  const attendance = loadAttendance();
  students.forEach(s => {
    const pct = calcAttendancePercent(s.id, attendance);
    html += `<tr>
      <td>${s.name}</td>
      <td>${s.roll}</td>
      <td>${s.className || ""}/${s.section || ""}</td>
      <td>${s.faceEmbedding ? "Yes" : "No"}</td>
      <td>${pct}</td>
      <td>
        <button class="smallbtn" onclick="manualMark('${s.id}', true)">Mark Present</button>
        <button class="smallbtn" onclick="manualMark('${s.id}', false)">Mark Absent</button>
      </td>
    </tr>`;
  });
  html += `</tbody></table>`;
  tbl.innerHTML = html;
}

/* ---------- Manual marking ---------- */
function manualMark(studentId, present){
  const attendance = loadAttendance();
  const today = (new Date()).toISOString().slice(0,10);
  // if record exists for today, update
  const idx = attendance.findIndex(a => a.studentId === studentId && a.date === today);
  if(idx >= 0){
    attendance[idx].present = present ? 1 : 0;
    attendance[idx].timestamp = new Date().toISOString();
  } else {
    attendance.push({ id: Date.now().toString(), studentId, date: today, present: present ? 1 : 0, timestamp: new Date().toISOString() });
  }
  saveAttendance(attendance);
  showStudentTable();
  alert("Marked " + (present ? "Present" : "Absent") + " for the student for today.");
}

/* ---------- Face scanning (Admin) ---------- */
let scanStream = null;
let scanThreshold = 60; // tweak for demo

async function startFaceScanForAdmin(){
  document.getElementById("scan_area").classList.remove("hidden");
  document.getElementById("scan_msg").textContent = "Open camera and click 'Scan Snapshot' to recognize a student.";
  try {
    scanStream = await navigator.mediaDevices.getUserMedia({ video:true, audio:false });
    const video = document.getElementById("scan_video");
    video.srcObject = scanStream;
    video.play();
  } catch(err){
    document.getElementById("scan_msg").textContent = "Camera error: " + err.message;
  }
}

function stopScanCamera(){
  if(scanStream){
    scanStream.getTracks().forEach(t => t.stop());
    scanStream = null;
  }
  document.getElementById("scan_area").classList.add("hidden");
  document.getElementById("scan_msg").textContent = "";
}

function captureScanSnapshot(){
  const video = document.getElementById("scan_video");
  const canvas = document.getElementById("scan_canvas");
  const ctx = canvas.getContext("2d");
  ctx.drawImage(video,0,0,canvas.width,canvas.height);
  const emb = computeAvgColor(canvas);

  // compare with saved students
  const students = loadStudents();
  let best = { id:null, dist:Infinity };
  students.forEach(s => {
    if(s.faceEmbedding){
      const d = distanceEmbed(emb, s.faceEmbedding);
      if(d < best.dist){
        best = { id: s.id, dist: d };
      }
    }
  });

  if(best.id && best.dist <= scanThreshold){
    // recognized
    const student = students.find(s => s.id === best.id);
    markDetectedStudentAttendance(student);
    document.getElementById("scan_msg").textContent = `Recognized: ${student.name} (dist=${Math.round(best.dist)}) — marked present.`;
  } else {
    document.getElementById("scan_msg").textContent = `No match (best dist=${best.dist===Infinity? 'N/A': Math.round(best.dist)}). Try manual mark or re-capture.`;
  }
}

/* ---------- Mark attendance for recognized student ---------- */
function markDetectedStudentAttendance(student){
  const attendance = loadAttendance();
  const today = (new Date()).toISOString().slice(0,10);
  const idx = attendance.findIndex(a => a.studentId === student.id && a.date === today);
  if(idx >= 0){
    attendance[idx].present = 1;
    attendance[idx].timestamp = new Date().toISOString();
  } else {
    attendance.push({ id: Date.now().toString(), studentId: student.id, date: today, present: 1, timestamp: new Date().toISOString() });
  }
  saveAttendance(attendance);
  showStudentTable();
}

/* ---------- Student login / dashboard ---------- */
function loginStudent(){
  const roll = document.getElementById("student_roll").value.trim();
  if(!roll){ alert("Enter roll"); return; }
  const students = loadStudents();
  const s = students.find(x => x.roll === roll);
  if(!s){ alert("No student found with this roll"); return; }
  sessionStorage.setItem("sa_user", JSON.stringify({ role:"student", id:s.id }));
  showSection("studentDash");
}

function studentLogout(){
  sessionStorage.removeItem("sa_user");
  showSection("home");
}

function renderStudentDashboard(){
  const user = JSON.parse(sessionStorage.getItem("sa_user") || "null");
  if(!user || user.role !== "student"){ showSection("home"); return; }
  const students = loadStudents();
  const s = students.find(x => x.id === user.id);
  const infoDiv = document.getElementById("student_info");
  infoDiv.innerHTML = `<p><strong>${s.name}</strong><br/>Roll: ${s.roll}<br/>Class: ${s.className || ''} ${s.section || ''}</p>`;

  const attendance = loadAttendance().filter(a => a.studentId === s.id).sort((a,b)=> b.date.localeCompare(a.date));
  let out = `<table><thead><tr><th>Date</th><th>Status</th></tr></thead><tbody>`;
  attendance.forEach(r => out += `<tr><td>${r.date}</td><td>${r.present ? 'Present' : 'Absent'}</td></tr>`);
  out += `</tbody></table>`;
  if(attendance.length===0) out = "<p class='muted'>No attendance records yet.</p>";
  document.getElementById("student_attendance").innerHTML = out + `<p><strong>Attendance %: ${calcAttendancePercent(s.id, loadAttendance())}</strong></p>`;
}

/* ---------- Attendance percent helper ---------- */
function calcAttendancePercent(studentId, attendanceList){
  const logs = attendanceList.filter(l => l.studentId === studentId);
  if(logs.length===0) return "0% (0/0)";
  const total = logs.length;
  const present = logs.filter(l => l.present).length;
  const pct = Math.round((present/total)*100);
  return `${pct}% (${present}/${total})`;
}

/* ---------- Export CSV ---------- */
function exportAttendanceCSV(){
  const attendance = loadAttendance();
  if(attendance.length===0){ alert("No attendance data"); return; }
  const students = loadStudents();
  const rows = [['student_roll','student_name','date','present','timestamp']];
  attendance.forEach(r => {
    const s = students.find(x => x.id===r.studentId) || {};
    rows.push([s.roll||'', s.name||'', r.date, r.present ? '1' : '0', r.timestamp || '']);
  });
  const csv = rows.map(r => r.map(c=> `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `attendance_${(new Date()).toISOString().slice(0,10)}.csv`; a.click();
  URL.revokeObjectURL(url);
}

/* ---------- Init ---------- */
function initDemo(){
  showSection('home');
  // create a small seed admin & sample student for demo
  const students = loadStudents();
  if(students.length === 0){
    // add sample student *without* face (so you can test manual)
    const id = Date.now().toString();
    students.push({ id, name: "Demo Student", roll: "DS001", className:"BTech CS", section: "A", faceEmbedding: null });
    saveStudents(students);
  }
  // make sure admin is logged out
  sessionStorage.removeItem("sa_role");
  sessionStorage.removeItem("sa_user");
  // hide camera areas
  document.getElementById("reg_cam").classList.add("hidden");
  document.getElementById("scan_area").classList.add("hidden");
}

initDemo();
