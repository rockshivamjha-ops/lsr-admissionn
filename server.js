const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const PDFDocument = require("pdfkit"); // for PDF generation

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.urlencoded({ extended: true }));

// Demo users
const users = [
  {
    role: "student",
    appNo: "253511135831",
    password: "Siddhi@07",
    name: "Siddhi Singh",
    course: "B.A. Political Science",
    admissionDate: "31/07/2025",
    payment: {
      status: "Successful",
      date: "31/07/2025",
      time: "04:35 PM",
      mode: "UPI",
      transactionId: "556113929872",
      amountPaid: 20400,
      totalFee: 64200
    }
  },
  {
    role: "admin",
    appNo: "admin1",
    password: "adminpass",
    name: "Admin User"
  }
];

// Serve login page
app.get("/", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>DU CSAS - Lady Shri Ram College</title>
      <script src="https://cdn.tailwindcss.com"></script>
    </head>
    <body class="bg-gray-100 flex items-center justify-center min-h-screen">
      <div class="bg-white rounded-2xl shadow-lg w-full max-w-md p-8">
        <div class="flex items-center justify-center mb-6">
          <img src="https://upload.wikimedia.org/wikipedia/en/thumb/0/0d/University_of_Delhi.svg/1200px-University_of_Delhi.svg.png" 
               alt="DU Logo" class="h-16 w-16 mr-3"/>
          <div>
            <h1 class="text-2xl font-bold text-indigo-900">University of Delhi</h1>
            <p class="text-sm text-gray-600">Lady Shri Ram College for Women</p>
          </div>
        </div>
        <h2 class="text-lg font-semibold text-center text-indigo-800 mb-4">CSAS Admission Portal</h2>
        <form action="/login" method="POST" class="space-y-4">
          <input type="text" name="appNo" placeholder="Application Number" required
            class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"/>
          <input type="password" name="password" placeholder="Password" required
            class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"/>
          <button type="submit"
            class="w-full bg-indigo-700 hover:bg-indigo-800 text-white font-semibold py-2 px-4 rounded-lg">
            Login
          </button>
        </form>
        <p class="mt-6 text-center text-sm text-gray-500">
          © 2025 Lady Shri Ram College for Women | University of Delhi
        </p>
      </div>
    </body>
    </html>
  `);
});

// Handle login
app.post("/login", (req, res) => {
  const { appNo, password } = req.body;
  const user = users.find(u => u.appNo === appNo && u.password === password);

  if (!user) {
    return res.send(`
      <script>
        alert("Invalid login credentials!");
        window.location.href = "/";
      </script>
    `);
  }

  if (user.role === "student") {
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Student Dashboard - DU CSAS</title>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body class="bg-gray-100 min-h-screen">
        <header class="bg-indigo-900 text-white p-4 flex items-center">
          <img src="https://upload.wikimedia.org/wikipedia/en/thumb/0/0d/University_of_Delhi.svg/1200px-University_of_Delhi.svg.png"
               class="h-10 w-10 mr-3"/>
          <h1 class="text-xl font-bold">DU CSAS - Lady Shri Ram College</h1>
        </header>
        <main class="p-6">
          <div class="bg-white p-6 rounded-2xl shadow-lg max-w-2xl mx-auto">
            <h2 class="text-xl font-semibold text-indigo-800 mb-4">Welcome, ${user.name}</h2>
            <p><b>Application No:</b> ${user.appNo}</p>
            <p><b>Course:</b> ${user.course}</p>
            <p><b>Admission Date:</b> ${user.admissionDate}</p>
            <hr class="my-4"/>
            <h3 class="text-lg font-semibold text-indigo-700 mb-2">Payment Details</h3>
            <p><b>Status:</b> ${user.payment.status}</p>
            <p><b>Date:</b> ${user.payment.date} at ${user.payment.time}</p>
            <p><b>Mode:</b> ${user.payment.mode}</p>
            <p><b>Transaction ID:</b> ${user.payment.transactionId}</p>
            <p><b>Amount Paid:</b> ₹${user.payment.amountPaid}</p>
            <p><b>Total Fee (6 semesters):</b> ₹${user.payment.totalFee}</p>
            <a href="/download-pdf/${user.appNo}" 
               class="mt-4 inline-block bg-indigo-700 hover:bg-indigo-800 text-white px-4 py-2 rounded-lg">
              Download Admission Confirmation PDF
            </a>
          </div>
        </main>
      </body>
      </html>
    `);
  } else if (user.role === "admin") {
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Admin Dashboard - DU CSAS</title>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body class="bg-gray-100 min-h-screen">
        <header class="bg-indigo-900 text-white p-4 flex items-center">
          <img src="https://upload.wikimedia.org/wikipedia/en/thumb/0/0d/University_of_Delhi.svg/1200px-University_of_Delhi.svg.png"
               class="h-10 w-10 mr-3"/>
          <h1 class="text-xl font-bold">Admin Panel - DU CSAS</h1>
        </header>
        <main class="p-6">
          <div class="bg-white p-6 rounded-2xl shadow-lg max-w-3xl mx-auto">
            <h2 class="text-xl font-semibold text-indigo-800 mb-4">Registered Students</h2>
            <table class="w-full border text-sm">
              <tr class="bg-indigo-100">
                <th class="border px-3 py-2">App No</th>
                <th class="border px-3 py-2">Name</th>
                <th class="border px-3 py-2">Course</th>
                <th class="border px-3 py-2">Admission Date</th>
                <th class="border px-3 py-2">Payment Status</th>
              </tr>
              ${users.filter(u => u.role === "student").map(s => `
                <tr>
                  <td class="border px-3 py-2">${s.appNo}</td>
                  <td class="border px-3 py-2">${s.name}</td>
                  <td class="border px-3 py-2">${s.course}</td>
                  <td class="border px-3 py-2">${s.admissionDate}</td>
                  <td class="border px-3 py-2">${s.payment.status}</td>
                </tr>
              `).join("")}
            </table>
          </div>
        </main>
      </body>
      </html>
    `);
  }
});

// PDF download route
app.get("/download-pdf/:appNo", (req, res) => {
  const student = users.find(u => u.appNo === req.params.appNo && u.role === "student");
  if (!student) return res.status(404).send("Student not found");

  const doc = new PDFDocument();
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "attachment; filename=admission_confirmation.pdf");
  doc.pipe(res);

  doc.image("https://upload.wikimedia.org/wikipedia/en/thumb/0/0d/University_of_Delhi.svg/1200px-University_of_Delhi.svg.png", 50, 20, { width: 60 });
  doc.fontSize(18).text("University of Delhi", 120, 30);
  doc.fontSize(14).text("Lady Shri Ram College for Women", 120, 55);

  doc.moveDown();
  doc.fontSize(16).text("Admission Confirmation", { align: "center" });
  doc.moveDown();

  doc.fontSize(12).text(`Name: ${student.name}`);
  doc.text(`Application No: ${student.appNo}`);
  doc.text(`Course: ${student.course}`);
  doc.text(`Admission Date: ${student.admissionDate}`);
  doc.moveDown();

  doc.fontSize(14).text("Payment Details");
  doc.fontSize(12).text(`Status: ${student.payment.status}`);
  doc.text(`Date: ${student.payment.date} at ${student.payment.time}`);
  doc.text(`Mode: ${student.payment.mode}`);
  doc.text(`Transaction ID: ${student.payment.transactionId}`);
  doc.text(`Amount Paid: ₹${student.payment.amountPaid}`);
  doc.text(`Total Fee (6 semesters): ₹${student.payment.totalFee}`);

  doc.end();
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
