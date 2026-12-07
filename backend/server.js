import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Resend } from 'resend';
import nodemailer from 'nodemailer';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

// Nodemailer SMTP Transporter (for direct sending to ANY email address)
const smtpUser = process.env.SMTP_USER || process.env.GMAIL_USER || '';
const rawPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASS || '';
const smtpPass = rawPass.replace(/\s+/g, '');

const mailTransporter = (smtpUser && smtpPass)
  ? nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: smtpUser,
        pass: smtpPass
      }
    })
  : null;

// 0. Root check
app.get('/', (req, res) => {
  res.json({
    service: 'ResQ Healthcare Backend API',
    status: 'running',
    health: '/api/health'
  });
});

// 1. Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    timestamp: new Date().toISOString(),
    services: {
      gemini: Boolean(GEMINI_API_KEY),
      resend: Boolean(process.env.RESEND_API_KEY),
      smtp: Boolean(mailTransporter),
      twilio: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_API_KEY_SID)
    }
  });
});

// 2. Email Notifications (Direct to Patient)
app.post('/api/notify/email', async (req, res) => {
  const { to, subject, type, data } = req.body;

  if (!to) {
    return res.status(400).json({ error: 'Recipient email "to" is required.' });
  }

  try {
    let emailSubject = subject || 'ResQ Healthcare Notification';
    let htmlContent = '';

    if (type === 'consultation') {
      emailSubject = subject || `Your Doctor Consultation: Dr. ${data.doctorName || 'Specialist'}`;
      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px;">
          <h2 style="color: #0A84FF; margin-bottom: 8px;">ResQ Tele-Health Consultation</h2>
          <p style="color: #555; font-size: 14px;">Your consultation has been confirmed.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 16px 0;" />
          <p><strong>Doctor:</strong> ${data.doctorName || 'Specialist'}</p>
          <p><strong>Specialty:</strong> ${data.specialty || 'General Medicine'}</p>
          <p><strong>Symptoms Described:</strong> ${data.symptoms || 'General Checkup'}</p>
          ${data.meetUrl ? `
            <div style="margin: 24px 0;">
              <a href="${data.meetUrl}" target="_blank" style="background-color: #0A84FF; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                Join Video Consultation
              </a>
            </div>
            <p style="font-size: 12px; color: #888;">Meeting Link: <a href="${data.meetUrl}">${data.meetUrl}</a></p>
          ` : '<p style="color: #e67e22;">The doctor will provide the meeting link shortly.</p>'}
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 11px; color: #999;">ResQ Healthcare System - Emergency and Medical Support</p>
        </div>
      `;
    } else if (type === 'order') {
      emailSubject = subject || `ResQ Order Confirmation #${data.orderNumber || ''}`;
      const itemsList = (data.items || []).map(item => `<li>${item.name || item.medicine_name} x ${item.quantity} - ₹${item.price * item.quantity}</li>`).join('');
      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px;">
          <h2 style="color: #30D158;">Order Confirmed!</h2>
          <p>Thank you for ordering with ResQ Pharmacy & Medical Rentals.</p>
          <p><strong>Order ID:</strong> ${data.orderNumber || data.id}</p>
          <p><strong>Total Amount:</strong> ₹${data.total || 0}</p>
          <h3>Items:</h3>
          <ul>${itemsList || '<li>Medicines / Medical items</li>'}</ul>
          <p><strong>Delivery Address:</strong> ${data.deliveryAddress || 'Registered Address'}</p>
        </div>
      `;
    } else if (type === 'emergency') {
      emailSubject = subject || `URGENT: Emergency SOS Alert - Case #${data.caseId || ''}`;
      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 2px solid #FF453A; border-radius: 12px;">
          <h2 style="color: #FF453A;">Emergency SOS Incident Reported</h2>
          <p><strong>Patient:</strong> ${data.patientName || 'Anonymous'}</p>
          <p><strong>Urgency:</strong> ${data.urgency || 'CRITICAL'}</p>
          <p><strong>Location:</strong> ${data.location || 'Unknown'}</p>
          <p><strong>Symptoms:</strong> ${data.symptoms || 'Emergency medical assistance requested'}</p>
          <p style="color: #888; font-size: 12px;">Timestamp: ${new Date().toLocaleString()}</p>
        </div>
      `;
    } else if (type === 'rental') {
      emailSubject = subject || `ResQ Medical Equipment Booking: ${data.itemName || 'Equipment'}`;
      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px;">
          <h2 style="color: #0A84FF;">Equipment Booking Confirmed!</h2>
          <p>Your medical equipment reservation is confirmed with <strong>${data.vendorName || 'ResQ Partner Vendor'}</strong>.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 16px 0;" />
          <p><strong>Item:</strong> ${data.itemName || 'Equipment'}</p>
          <p><strong>Patient / Renter:</strong> ${data.patientName || 'Registered User'}</p>
          <p><strong>Rental Period:</strong> ${data.startDate || 'N/A'} to ${data.endDate || 'N/A'} (${data.days || 1} days)</p>
          <p><strong>Total Lease:</strong> ₹${data.total || 0} (Security Deposit: ₹${data.deposit || 0})</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 11px; color: #999;">ResQ Healthcare System - Medical Equipment Rentals</p>
        </div>
      `;
    } else {
      htmlContent = `<p>${data.message || 'Notification from ResQ Healthcare.'}</p>`;
    }

    // Generate plain-text fallback alongside HTML for better inbox deliverability
    const plainTextContent = htmlContent
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|h1|h2|h3|li|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    // Method A: Direct send via Gmail SMTP / Nodemailer (sends directly to ANY recipient in the world)
    if (mailTransporter) {
      const info = await mailTransporter.sendMail({
        from: `"ResQ Healthcare" <${smtpUser}>`,
        replyTo: smtpUser,
        to: to,
        subject: emailSubject,
        text: plainTextContent,
        html: htmlContent
      });
      console.log(`[SMTP] Email sent directly to ${to} (Message ID: ${info.messageId}, Response: ${info.response})`);
      return res.json({
        success: true,
        method: 'smtp',
        messageId: info.messageId,
        accepted: info.accepted,
        rejected: info.rejected
      });
    }

    // Method B: Send directly via Resend
    if (!resend) {
      return res.status(500).json({ error: 'No email service configured (Resend or SMTP).' });
    }

    const fromAddress = process.env.RESEND_FROM || 'ResQ Healthcare <onboarding@resend.dev>';
    const { data: resendData, error: resendError } = await resend.emails.send({
      from: fromAddress,
      to: [to],
      subject: emailSubject,
      html: htmlContent
    });

    if (resendError) {
      console.error('Resend API error:', resendError);
      return res.status(400).json({ error: resendError.message });
    }

    console.log(`[Resend] Email sent directly to ${to} (Email ID: ${resendData?.id})`);
    res.json({ success: true, method: 'resend', emailId: resendData?.id });
  } catch (err) {
    console.error('Server error sending email:', err);
    res.status(500).json({ error: err.message || 'Failed to send email.' });
  }
});

// 3. SMS Notification via Twilio
app.post('/api/notify/sms', async (req, res) => {
  const { to, message } = req.body;
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const apiKeySid = process.env.TWILIO_API_KEY_SID;
  const apiSecret = process.env.TWILIO_API_SECRET;
  const fromPhone = process.env.TWILIO_FROM_PHONE;

  if (!accountSid || !apiKeySid || !apiSecret || !fromPhone) {
    return res.status(400).json({
      error: 'Twilio SMS requires TWILIO_ACCOUNT_SID (starts with AC...) and TWILIO_FROM_PHONE in backend/.env'
    });
  }

  try {
    const authPair = `${apiKeySid}:${apiSecret}`;
    const base64Auth = Buffer.from(authPair).toString('base64');
    
    const params = new URLSearchParams({
      To: to,
      From: fromPhone,
      Body: message
    });

    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${base64Auth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params.toString()
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.message || 'Twilio SMS failed');
    }

    res.json({ success: true, sid: result.sid });
  } catch (err) {
    console.error('Twilio SMS error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 4. Secure AI Proxy for Gemini
app.post('/api/ai/analyze', async (req, res) => {
  const { prompt, photoBase64 } = req.body;

  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: 'Gemini API key not configured on server.' });
  }

  try {
    const contents = [];
    const parts = [{ text: prompt }];

    if (photoBase64) {
      const match = photoBase64.match(/^data:(image\/[a-zA-Z+.-]+);base64,(.+)$/);
      if (match) {
        parts.push({
          inlineData: {
            mimeType: match[1],
            data: match[2]
          }
        });
      }
    }

    contents.push({ parts });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API error: ${errText}`);
    }

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    res.json({ result: rawText });
  } catch (err) {
    console.error('AI analysis error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`ResQ Healthcare Backend running on http://localhost:${PORT}`);
});
