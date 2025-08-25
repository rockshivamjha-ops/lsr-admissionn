// LSR CSAS Admissions Portal — ONE FILE (copy-paste & run)
// --------------------------------------------------------
// How to run:
//   1) Save this file as server.js
//   2) npm i express bcryptjs jsonwebtoken body-parser cors
//   3) node server.js
//   4) Open http://localhost:5000

const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const bodyParser = require("body-parser");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ================= DATABASE (in-memory) =================
// Preloaded with the exact details you provided
const students = [
  {
    regNo: "253511135831",            // CSAS Application No
    name: "Siddhi Singh",
    program: "BA Political Science",
    college: "Lady Shri Ram College for Women",
    round: "Round 1",
    allotmentCategory: "UR",
    admissionStatus: "Allotted",       // Allotted / Confirmed / Withdrawn
    status: "Pending",                 // For admin approval workflow

    // Payment Info (as provided)
    payment: {
      status: "Successful",
      date: "31/07/2025",
      time: "04:35 PM",
      mode: "UPI",
      transactionId: "556113929872",
      amountPaid: 20400,               // ₹20,400
      totalAmount: 64200               // Total for 6 semesters
    },

    passwordHash: bcrypt.hashSync("Siddhi@07", 10)
  }
];

const admins = [
  { username: "admin1", passwordHash: bcrypt.hashSync("adminpass", 10) }
];

const JWT_SECRET = "secretKey"; // change for production

// ================= AUTH =================
app.post("/api/login", (req, res) => {
  const { regNo, password, role } = req.body || {};

  if (role === "student") {
    const student = students.find((s) => s.regNo === String(regNo));
    if (!student) return res.status(400).json({ msg: "Student not found" });
    const isMatch = bcrypt.compareSync(password || "", student.passwordHash);
    if (!isMatch) return res.status(400).json({ msg: "Invalid password" });
    const token = jwt.sign({ regNo: student.regNo, role: "student" }, JWT_SECRET, { expiresIn: "2h" });
    return res.json({ token });
  }

  if (role === "admin") {
    const admin = admins.find((a) => a.username === String(regNo));
    if (!admin) return res.status(400).json({ msg: "Admin not found" });
    const isMatch = bcrypt.compareSync(password || "", admin.passwordHash);
    if (!isMatch) return res.status(400).json({ msg: "Invalid password" });
    const token = jwt.sign({ username: regNo, role: "admin" }, JWT_SECRET, { expiresIn: "2h" });
    return res.json({ token });
  }

  return res.status(400).json({ msg: "Invalid role" });
});

function auth(req, res, next) {
  const token = req.headers["authorization"];
  if (!token) return res.status(403).json({ msg: "No token provided" });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (e) {
    res.status(401).json({ msg: "Invalid token" });
  }
}

// ================= STUDENT API =================
app.get("/api/student", auth, (req, res) => {
  if (req.user.role !== "student") return res.status(403).json({ msg: "Forbidden" });
  const student = students.find((s) => s.regNo === req.user.regNo);
  if (!student) return res.status(404).json({ msg: "Not found" });
  res.json(student);
});

// ================= ADMIN API =================
app.get("/api/admin/applications", auth, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ msg: "Forbidden" });
  res.json(students);
});

app.post("/api/admin/updateStatus", auth, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ msg: "Forbidden" });
  const { regNo, status } = req.body || {};
  const student = students.find((s) => s.regNo === String(regNo));
  if (!student) return res.status(400).json({ msg: "Student not found" });
  student.status = status;
  res.json({ msg: "Status updated", student });
});

// ================= FRONTEND (React served inline) =================
app.get("/", (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>LSR Admissions Portal</title>
  <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
  <script src="https://unpkg.com/axios/dist/axios.min.js"></script>
  <script src="https://unpkg.com/babel-standalone@6/babel.min.js"></script>
  <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet">
  <style> body { background: #f7fafc; } </style>
</head>
<body>
  <div id="root"></div>

  <script type="text/babel">
    const { useState, useEffect } = React;

    function App() {
      const [isAuth, setIsAuth] = useState(false);
      const [role, setRole] = useState(null);
      const [student, setStudent] = useState(null);
      const [adminApps, setAdminApps] = useState([]);

      useEffect(() => {
        const token = localStorage.getItem("token");
        const r = localStorage.getItem("role");
        if (token && r) {
          setIsAuth(true);
          setRole(r);
          if (r === "student") fetchStudent(token);
          if (r === "admin") fetchAdmin(token);
        }
      }, []);

      const fetchStudent = (token) => {
        axios.get("/api/student", { headers: { Authorization: token } })
          .then(res => setStudent(res.data))
          .catch(() => alert("Failed to load student profile"));
      };

      const fetchAdmin = (token) => {
        axios.get("/api/admin/applications", { headers: { Authorization: token } })
          .then(res => setAdminApps(res.data))
          .catch(() => alert("Failed to load applications"));
      };

      const handleLogin = (e) => {
        e.preventDefault();
        const form = e.target;
        const regNo = form.regNo.value;
        const password = form.password.value;
        const role = form.role.value;
        axios.post("/api/login", { regNo, password, role })
          .then(res => {
            localStorage.setItem("token", res.data.token);
            localStorage.setItem("role", role);
            setIsAuth(true);
            setRole(role);
            if (role === "student") fetchStudent(res.data.token);
            if (role === "admin") fetchAdmin(res.data.token);
          })
          .catch(() => alert("Login failed"));
      };

      const logout = () => {
        localStorage.clear();
        setIsAuth(false);
        setRole(null);
        setStudent(null);
        setAdminApps([]);
      };

      if (!isAuth) {
        return (
          <div className="flex h-screen items-center justify-center p-4">
            <form onSubmit={handleLogin} className="bg-white p-6 rounded-2xl shadow w-full max-w-md">
              <h2 className="text-2xl font-bold mb-6 text-center text-blue-700">LSR Admissions Login</h2>
              <label className="block text-sm mb-1">Role</label>
              <select name="role" className="w-full mb-4 p-2 border rounded">
                <option value="student">Student</option>
                <option value="admin">Admin</option>
              </select>
              <label className="block text-sm mb-1">{/* dynamic label handled by placeholder */}</label>
              <input name="regNo" placeholder="Application No (student) / Username (admin)" className="w-full mb-4 p-2 border rounded" required />
              <input name="password" type="password" placeholder="Password" className="w-full mb-6 p-2 border rounded" required />
              <button className="w-full bg-blue-600 text-white py-2 rounded-xl hover:bg-blue-700">Login</button>
              <p className="text-xs text-gray-500 mt-4">
                Student demo: 253511135831 / Siddhi@07 • Admin demo: admin1 / adminpass
              </p>
            </form>
          </div>
        );
      }

      if (role === "student" && student) {
        return (
          <div className="p-6">
            <div className="flex justify-between items-center mb-4">
              <h1 className="text-2xl font-bold">Welcome, {student.name}</h1>
              <button onClick={logout} className="bg-red-500 text-white px-4 py-2 rounded-xl">Logout</button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="bg-white p-6 rounded-2xl shadow">
                <h2 className="text-xl font-semibold mb-3">Admission Details</h2>
                <p><strong>Application No:</strong> {student.regNo}</p>
                <p><strong>Program:</strong> {student.program}</p>
                <p><strong>College:</strong> {student.college}</p>
                <p><strong>Round:</strong> {student.round}</p>
                <p><strong>Category:</strong> {student.allotmentCategory}</p>
                <p><strong>Admission Status:</strong> {student.admissionStatus}</p>
                <p><strong>Admin Decision:</strong> {student.status}</p>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow">
                <h2 className="text-xl font-semibold mb-3">Payment Details</h2>
                <p><strong>Status:</strong> {student.payment.status}</p>
                <p><strong>Date:</strong> {student.payment.date}</p>
                <p><strong>Time:</strong> {student.payment.time}</p>
                <p><strong>Mode:</strong> {student.payment.mode}</p>
                <p><strong>Transaction ID:</strong> {student.payment.transactionId}</p>
                <p><strong>Amount Paid:</strong> ₹{student.payment.amountPaid.toLocaleString()}</p>
                <p><strong>Total Amount (6 Semesters):</strong> ₹{student.payment.totalAmount.toLocaleString()}</p>
              </div>
            </div>
          </div>
        );
      }

      if (role === "admin") {
        return (
          <div className="p-6">
            <div className="flex justify-between items-center mb-4">
              <h1 className="text-2xl font-bold">Admin Dashboard</h1>
              <button onClick={logout} className="bg-red-500 text-white px-4 py-2 rounded-xl">Logout</button>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-100 text-left">
                    <th className="p-2">Application No</th>
                    <th className="p-2">Name</th>
                    <th className="p-2">Program</th>
                    <th className="p-2">College</th>
                    <th className="p-2">Round</th>
                    <th className="p-2">Category</th>
                    <th className="p-2">Admission</th>
                    <th className="p-2">Admin Status</th>
                    <th className="p-2">Payment</th>
                    <th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {adminApps.map((s) => (
                    <tr key={s.regNo} className="border-t">
                      <td className="p-2">{s.regNo}</td>
                      <td className="p-2">{s.name}</td>
                      <td className="p-2">{s.program}</td>
                      <td className="p-2">{s.college}</td>
                      <td className="p-2">{s.round}</td>
                      <td className="p-2">{s.allotmentCategory}</td>
                      <td className="p-2">{s.admissionStatus}</td>
                      <td className="p-2">{s.status}</td>
                      <td className="p-2">
                        {s.payment.status} ({s.payment.mode})<br/>
                        {s.payment.date} {s.payment.time}<br/>
                        Txn: {s.payment.transactionId}<br/>
                        ₹{s.payment.amountPaid.toLocaleString()} / ₹{s.payment.totalAmount.toLocaleString()}
                      </td>
                      <td className="p-2 space-x-2 whitespace-nowrap">
                        <button onclick={() => updateStatus(s.regNo, 'Approved')} className="bg-green-600 text-white px-3 py-1 rounded">Approve</button>
                        <button onclick={() => updateStatus(s.regNo, 'Rejected')} className="bg-red-600 text-white px-3 py-1 rounded">Reject</button>
                        <button onclick={() => updateStatus(s.regNo, 'Pending')} className="bg-gray-600 text-white px-3 py-1 rounded">Reset</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

        function updateStatus(regNo, status) {
          const token = localStorage.getItem('token');
          axios.post('/api/admin/updateStatus', { regNo, status }, { headers: { Authorization: token }})
            .then(() => {
              // refresh
              axios.get('/api/admin/applications', { headers: { Authorization: token }})
                .then(res => setAdminApps(res.data));
            })
            .catch(() => alert('Failed to update status'));
        }
      }

      return null;
    }

    ReactDOM.render(<App />, document.getElementById('root'));
  </script>
</body>
</html>`);
});

// ================= START SERVER =================
app.listen(5000, () => {
  console.log("\n✅ Server running on http://localhost:5000");
  console.log("Student login → 253511135831 / Siddhi@07");
  console.log("Admin login   → admin1 / adminpass\n");
});
