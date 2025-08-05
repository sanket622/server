const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
require('dotenv').config();

const Lead = require('./models/Lead');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log('MongoDB connection error:', err));

// Email transporter
const transporter = nodemailer.createTransporter({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Routes
app.post('/api/leads', async (req, res) => {
  try {
    const { name, email, phone, businessType, message } = req.body;

    // Save to database
    const lead = new Lead({
      name,
      email,
      phone,
      businessType,
      message
    });

    await lead.save();

    // Send email to sales team
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: process.env.SALES_EMAIL,
      subject: 'New Demo Request from Growly Landing Page',
      html: `
        <h2>New Demo Request</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Phone:</strong> ${phone}</p>
        <p><strong>Business Type:</strong> ${businessType}</p>
        <p><strong>Message:</strong> ${message || 'No message provided'}</p>
        <p><strong>Submitted:</strong> ${new Date().toLocaleString()}</p>
      `
    };

    await transporter.sendMail(mailOptions);

    res.status(201).json({ message: 'Lead submitted successfully' });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to submit lead' });
  }
});

// Admin route to view leads
app.get('/admin/leads', async (req, res) => {
  try {
    const leads = await Lead.find().sort({ createdAt: -1 });
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Growly Leads</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; }
          tr:nth-child(even) { background-color: #f9f9f9; }
        </style>
      </head>
      <body>
        <h1>Growly Demo Requests</h1>
        <table>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Business Type</th>
            <th>Message</th>
            <th>Date</th>
          </tr>
          ${leads.map(lead => `
            <tr>
              <td>${lead.name}</td>
              <td>${lead.email}</td>
              <td>${lead.phone}</td>
              <td>${lead.businessType}</td>
              <td>${lead.message || '-'}</td>
              <td>${lead.createdAt.toLocaleDateString()}</td>
            </tr>
          `).join('')}
        </table>
      </body>
      </html>
    `;
    
    res.send(html);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch leads' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});