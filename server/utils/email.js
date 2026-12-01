const path = require('path');
const dotenv = require('dotenv');
const nodemailer = require('nodemailer');

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const REQUEST_TIMEOUT_MS = 10000;

function refreshEnvIfNeeded() {
    if (!(process.env.BREVO_API_KEY || '').trim() && !(process.env.BREVO_SMTP_KEY || '').trim()) {
        dotenv.config({ path: path.join(__dirname, '../.env'), override: true, quiet: true });
    }
}

function escapeHtml(value = '') {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function wrapEmailLayout(title, bodyHtml) {
    return `
        <div style="font-family: Arial, Helvetica, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background-color: #f9fafb; color: #111827;">
            <div style="background-color: #111827; color: #ffffff; padding: 20px 24px; border-radius: 12px 12px 0 0;">
                <h1 style="margin: 0; font-size: 20px; letter-spacing: 0.5px;">Eventora</h1>
                <p style="margin: 4px 0 0; font-size: 13px; color: #d1d5db;">${escapeHtml(title)}</p>
            </div>
            <div style="background-color: #ffffff; padding: 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px; line-height: 1.6;">
                ${bodyHtml}
                <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
                <p style="margin: 0; font-size: 12px; color: #6b7280;">This email was sent by Eventora.</p>
            </div>
        </div>
    `;
}

async function sendViaBrevoApi({ toEmail, toName, subject, htmlContent }) {
    const apiKey = (process.env.BREVO_API_KEY || '').trim();
    const senderEmail = (process.env.BREVO_SENDER_EMAIL || process.env.EMAIL_USER || '').trim();
    const senderName = (process.env.BREVO_SENDER_NAME || 'Eventora').trim();

    if (!apiKey) {
        return { sent: false, provider: 'none', error: 'BREVO_API_KEY is not configured' };
    }
    if (!senderEmail || senderEmail === 'your-actual-gmail@gmail.com') {
        return { sent: false, provider: 'none', error: 'BREVO_SENDER_EMAIL is not configured' };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
        const response = await fetch(BREVO_API_URL, {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                'api-key': apiKey
            },
            body: JSON.stringify({
                sender: { name: senderName, email: senderEmail },
                to: [{ email: toEmail, ...(toName ? { name: toName } : {}) }],
                subject,
                htmlContent
            }),
            signal: controller.signal
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(data.message || `Brevo API error (${response.status})`);
        }

        console.log(`Brevo API email sent to ${toEmail} (messageId: ${data.messageId || 'n/a'})`);
        return { sent: true, provider: 'brevo-api', messageId: data.messageId };
    } finally {
        clearTimeout(timeoutId);
    }
}

async function sendViaSmtp({ toEmail, subject, htmlContent, textContent }) {
    const brevoSmtpUser = (process.env.BREVO_SMTP_USER || '').trim();
    const brevoSmtpKey = (process.env.BREVO_SMTP_KEY || '').trim();

    if (brevoSmtpUser && brevoSmtpKey) {
        const senderEmail = (process.env.BREVO_SENDER_EMAIL || brevoSmtpUser).trim();
        const senderName = (process.env.BREVO_SENDER_NAME || 'Eventora').trim();
        const transporter = nodemailer.createTransport({
            host: 'smtp-relay.brevo.com',
            port: 587,
            secure: false,
            auth: { user: brevoSmtpUser, pass: brevoSmtpKey }
        });
        const info = await transporter.sendMail({
            from: `"${senderName}" <${senderEmail}>`,
            to: toEmail,
            subject,
            text: textContent,
            html: htmlContent
        });
        console.log(`Brevo SMTP email sent to ${toEmail} (messageId: ${info.messageId})`);
        return { sent: true, provider: 'brevo-smtp', messageId: info.messageId };
    }

    const gmailUser = (process.env.EMAIL_USER || '').trim();
    const gmailPass = (process.env.EMAIL_PASS || '').trim();
    if (
        gmailUser &&
        gmailPass &&
        gmailUser !== 'your-actual-gmail@gmail.com' &&
        gmailPass !== 'your-16-digit-gmail-app-password'
    ) {
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: { user: gmailUser, pass: gmailPass }
        });
        const info = await transporter.sendMail({
            from: gmailUser,
            to: toEmail,
            subject,
            text: textContent,
            html: htmlContent
        });
        console.log(`Gmail SMTP email sent to ${toEmail}`);
        return { sent: true, provider: 'gmail', messageId: info.messageId };
    }

    return { sent: false, provider: 'none', error: 'No email provider configured in server/.env' };
}

async function sendEmail({ toEmail, toName, subject, htmlContent, textContent }) {
    refreshEnvIfNeeded();

    if (!toEmail) {
        return { sent: false, provider: 'none', error: 'Recipient email is missing' };
    }

    try {
        if ((process.env.BREVO_API_KEY || '').trim()) {
            return await sendViaBrevoApi({ toEmail, toName, subject, htmlContent });
        }
        return await sendViaSmtp({ toEmail, subject, htmlContent, textContent });
    } catch (error) {
        console.error(`Error sending email to ${toEmail}:`, error.message);
        return { sent: false, provider: 'error', error: error.message };
    }
}

const sendOTPEmail = async (userEmail, otp, type, details = {}) => {
    const isVerification = type === 'accountVerification';
    const subject = isVerification
        ? 'Eventora - Account Verification OTP'
        : details.eventTitle
            ? `Eventora - Booking OTP for ${details.eventTitle}`
            : 'Eventora - Event Booking OTP';

    const eventLine = details.eventTitle
        ? `<p style="margin: 0 0 12px;">Event: <strong>${escapeHtml(details.eventTitle)}</strong></p>`
        : '';

    const htmlContent = wrapEmailLayout(
        isVerification ? 'Account Verification' : 'Event Booking Verification',
        `
            <p style="margin: 0 0 12px;">Hello,</p>
            <p style="margin: 0 0 12px;">${
                isVerification
                    ? 'Use the OTP below to verify your Eventora account:'
                    : 'Use the OTP below to complete your event booking on Eventora:'
            }</p>
            ${eventLine}
            <div style="margin: 20px 0; padding: 16px; background-color: #f3f4f6; border-radius: 8px; text-align: center;">
                <span style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #111827;">${escapeHtml(otp)}</span>
            </div>
            <p style="margin: 0; font-size: 13px; color: #4b5563;">This OTP is valid for 5 minutes. If you did not request this, you can safely ignore this email.</p>
        `
    );

    const textContent = `${isVerification ? 'Your account verification OTP is:' : 'Your event booking OTP is:'} ${otp}`;
    return sendEmail({ toEmail: userEmail, subject, htmlContent, textContent });
};

const sendBookingRequestEmail = async (userEmail, userName, eventTitle, details = {}) => {
    const subject = `Eventora - Booking Request Received: ${eventTitle}`;
    const amountText = details.amount === 0 ? 'Free' : `₹${details.amount ?? 0}`;
    const htmlContent = wrapEmailLayout(
        'Booking Request Submitted',
        `
            <p style="margin: 0 0 12px;">Dear ${escapeHtml(userName || 'User')},</p>
            <p style="margin: 0 0 12px;">We have received your booking request for <strong>${escapeHtml(eventTitle)}</strong>. It is currently <strong>pending admin confirmation</strong>.</p>
            <ul style="padding-left: 18px; margin: 12px 0;">
                ${details.date ? `<li><strong>Date:</strong> ${escapeHtml(details.date)}</li>` : ''}
                ${details.location ? `<li><strong>Location:</strong> ${escapeHtml(details.location)}</li>` : ''}
                <li><strong>Amount:</strong> ${escapeHtml(amountText)}</li>
            </ul>
            <p style="margin: 0;">You will receive another email once your booking is confirmed.</p>
        `
    );

    const textContent = `Dear ${userName || 'User'}, your booking request for ${eventTitle} has been received and is pending confirmation.`;
    return sendEmail({ toEmail: userEmail, toName: userName, subject, htmlContent, textContent });
};

const sendBookingEmail = async (userEmail, userName, eventTitle, details = {}) => {
    const subject = `Eventora - Booking Confirmed: ${eventTitle}`;
    const htmlContent = wrapEmailLayout(
        'Booking Confirmation',
        `
            <p style="margin: 0 0 12px;">Dear ${escapeHtml(userName || 'User')},</p>
            <p style="margin: 0 0 12px;">Great news! Your booking for <strong>${escapeHtml(eventTitle)}</strong> has been <strong>confirmed</strong>.</p>
            <ul style="padding-left: 18px; margin: 12px 0;">
                ${details.date ? `<li><strong>Date:</strong> ${escapeHtml(details.date)}</li>` : ''}
                ${details.location ? `<li><strong>Location:</strong> ${escapeHtml(details.location)}</li>` : ''}
                ${details.paymentStatus ? `<li><strong>Payment Status:</strong> ${escapeHtml(details.paymentStatus)}</li>` : ''}
            </ul>
            <p style="margin: 0;">You can view your booking anytime from your Eventora dashboard.</p>
        `
    );

    const textContent = `Dear ${userName || 'User'}, your booking for ${eventTitle} has been confirmed.`;
    return sendEmail({ toEmail: userEmail, toName: userName, subject, htmlContent, textContent });
};

const sendBookingCancelledEmail = async (userEmail, userName, eventTitle) => {
    const subject = `Eventora - Booking Cancelled: ${eventTitle}`;
    const htmlContent = wrapEmailLayout(
        'Booking Cancelled',
        `
            <p style="margin: 0 0 12px;">Dear ${escapeHtml(userName || 'User')},</p>
            <p style="margin: 0;">Your booking for <strong>${escapeHtml(eventTitle)}</strong> has been cancelled.</p>
        `
    );
    const textContent = `Dear ${userName || 'User'}, your booking for ${eventTitle} has been cancelled.`;
    return sendEmail({ toEmail: userEmail, toName: userName, subject, htmlContent, textContent });
};

const sendEventNotificationEmail = async (userEmail, userName, event, bookUrl) => {
    const subject = `Eventora - Event Reminder: ${event.title}`;
    const priceText = event.price === 0 ? 'Free' : `₹${event.price}`;
    const dateText = event.whenText || (event.date ? new Date(event.date).toDateString() : 'TBA');
    const htmlContent = wrapEmailLayout(
        'Event Notification',
        `
            <p style="margin: 0 0 12px;">Hi ${escapeHtml(userName || 'there')},</p>
            <p style="margin: 0 0 12px;">Here are the details for <strong>${escapeHtml(event.title)}</strong>:</p>
            <ul style="padding-left: 18px; margin: 12px 0;">
                <li><strong>Date:</strong> ${escapeHtml(dateText)}</li>
                <li><strong>Location:</strong> ${escapeHtml(event.location || 'TBA')}</li>
                <li><strong>Ticket Price:</strong> ${escapeHtml(priceText)}</li>
                <li><strong>Seats Remaining:</strong> ${escapeHtml(String(event.availableSeats ?? 0))}</li>
            </ul>
            ${
                bookUrl
                    ? `<p style="margin: 20px 0;"><a href="${escapeHtml(bookUrl)}" style="display: inline-block; background-color: #111827; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 700;">View & Book Event</a></p>`
                    : ''
            }
        `
    );
    const textContent = `Hi ${userName || 'there'}, check out ${event.title} on ${dateText} at ${event.location}. Book here: ${bookUrl || ''}`;
    return sendEmail({ toEmail: userEmail, toName: userName, subject, htmlContent, textContent });
};

module.exports = {
    sendEmail,
    sendOTPEmail,
    sendBookingRequestEmail,
    sendBookingEmail,
    sendBookingCancelledEmail,
    sendEventNotificationEmail
};
