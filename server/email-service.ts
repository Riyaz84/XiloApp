import * as admin from 'firebase-admin';

// Initialize Firebase Admin SDK for email notifications
let isFirebaseInitialized = false;
try {
  const requiredEnvVars = {
    projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    privateKey: process.env.FIREBASE_PRIVATE_KEY,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  };
  
  console.log('Firebase env check:', {
    hasProjectId: !!requiredEnvVars.projectId,
    hasPrivateKey: !!requiredEnvVars.privateKey,
    hasClientEmail: !!requiredEnvVars.clientEmail
  });

  if (!requiredEnvVars.projectId || !requiredEnvVars.privateKey || !requiredEnvVars.clientEmail) {
    throw new Error('Missing required Firebase environment variables');
  }

  if (!admin.apps || admin.apps.length === 0) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: requiredEnvVars.projectId,
        privateKey: requiredEnvVars.privateKey.replace(/\\n/g, '\n'),
        clientEmail: requiredEnvVars.clientEmail,
      }),
      projectId: requiredEnvVars.projectId,
    });
    console.log('✅ Firebase Admin SDK initialized successfully');
    isFirebaseInitialized = true;
  } else {
    isFirebaseInitialized = true;
  }
} catch (error) {
  console.warn('⚠️ Firebase Admin SDK initialization failed:', error);
  console.warn('Email notifications will use fallback method');
  isFirebaseInitialized = false;
}

export interface EmailParams {
  to: string;
  from: string;
  subject: string;
  text?: string;
  html?: string;
}

export async function sendEmail(params: EmailParams): Promise<boolean> {
  try {
    // Use Firebase Admin SDK for email notifications
    if (isFirebaseInitialized && admin.apps && admin.apps.length > 0) {
      return await sendEmailViaFirebase(params);
    }
    
    // Fallback: log the email content (for development/testing)
    console.log('📧 Email notification (Firebase not configured):');
    console.log(`To: ${params.to}`);
    console.log(`From: ${params.from}`);
    console.log(`Subject: ${params.subject}`);
    console.log(`Content: ${params.text || params.html}`);
    
    return true;
  } catch (error) {
    console.error('❌ Email sending error:', error);
    return false;
  }
}

async function sendEmailViaFirebase(params: EmailParams): Promise<boolean> {
  try {
    // Create a notification using Firebase Cloud Messaging
    const message = {
      notification: {
        title: params.subject,
        body: params.text || 'You have a new notification from Zilo',
      },
      data: {
        email: params.to,
        subject: params.subject,
        content: params.text || '',
        html: params.html || '',
        timestamp: new Date().toISOString(),
        type: 'email_notification'
      },
      topic: 'all_users', // Send to all subscribed users
    };

    const response = await admin.messaging().send(message);
    console.log(`Firebase notification sent successfully: ${response}`);
    
    // Also store the notification in a collection for retrieval
    await storeNotificationInFirestore(params);
    
    return true;
  } catch (error) {
    console.error('Firebase messaging error:', error);
    return false;
  }
}

async function storeNotificationInFirestore(params: EmailParams): Promise<void> {
  try {
    const db = admin.firestore();
    await db.collection('notifications').add({
      to: params.to,
      from: params.from,
      subject: params.subject,
      text: params.text,
      html: params.html,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      read: false,
      type: 'email'
    });
    console.log('Notification stored in Firestore');
  } catch (error) {
    console.error('Error storing notification in Firestore:', error);
  }
}

export function generateMeetingConfirmationEmail(
  clientName: string,
  meetingTitle: string,
  meetingDate: string,
  meetingTime: string,
  duration: number,
  location: string,
  description?: string,
  organizerName?: string
): { subject: string; html: string; text: string } {
  const formattedDate = new Date(meetingDate).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const subject = `Meeting Confirmation: ${meetingTitle}`;
  
  const text = `
Hello ${clientName},

This is to confirm your upcoming meeting:

Meeting: ${meetingTitle}
Date: ${formattedDate}
Time: ${meetingTime}
Duration: ${duration} minutes
Location: ${location}
${description ? `\nDescription: ${description}` : ''}

${organizerName ? `This meeting has been scheduled by ${organizerName}.` : ''}

If you need to reschedule or have any questions, please let us know.

Best regards,
Zilo Team
  `.trim();

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Meeting Confirmation</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #3b82f6; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }
    .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
    .meeting-details { background-color: white; padding: 20px; border-radius: 8px; border-left: 4px solid #3b82f6; margin: 20px 0; }
    .detail-row { margin: 10px 0; }
    .label { font-weight: bold; color: #374151; }
    .value { color: #6b7280; }
    .footer { margin-top: 30px; text-align: center; color: #6b7280; font-size: 14px; }
    .button { display: inline-block; background-color: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="header">
    <h1>Meeting Confirmation</h1>
  </div>
  
  <div class="content">
    <p>Hello <strong>${clientName}</strong>,</p>
    
    <p>This is to confirm your upcoming meeting. Please save this information for your records.</p>
    
    <div class="meeting-details">
      <h3 style="margin-top: 0; color: #3b82f6;">${meetingTitle}</h3>
      
      <div class="detail-row">
        <span class="label">📅 Date:</span>
        <span class="value">${formattedDate}</span>
      </div>
      
      <div class="detail-row">
        <span class="label">🕐 Time:</span>
        <span class="value">${meetingTime}</span>
      </div>
      
      <div class="detail-row">
        <span class="label">⏱️ Duration:</span>
        <span class="value">${duration} minutes</span>
      </div>
      
      <div class="detail-row">
        <span class="label">📍 Location:</span>
        <span class="value">${location}</span>
      </div>
      
      ${description ? `
      <div class="detail-row">
        <span class="label">📝 Description:</span>
        <span class="value">${description}</span>
      </div>
      ` : ''}
    </div>
    
    ${organizerName ? `<p><em>This meeting has been scheduled by ${organizerName}.</em></p>` : ''}
    
    <p>If you need to reschedule or have any questions, please don't hesitate to reach out.</p>
    
    <div class="footer">
      <p>Best regards,<br>
      <strong>Zilo Team</strong></p>
      
      <p style="font-size: 12px; margin-top: 20px;">
        This is an automated confirmation email from Zilo.
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();

  return { subject, html, text };
}

export function generateMeetingReminderEmail(
  clientName: string,
  meetingTitle: string,
  meetingDate: string,
  meetingTime: string,
  duration: number,
  location: string,
  description?: string,
  organizerName?: string
): { subject: string; html: string; text: string } {
  const formattedDate = new Date(meetingDate).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const subject = `🔔 Reminder: Meeting in 15 minutes - ${meetingTitle}`;
  
  const text = `
Hello ${clientName},

This is a friendly reminder that you have a meeting in 15 minutes:

Meeting: ${meetingTitle}
Date: ${formattedDate}
Time: ${meetingTime}
Duration: ${duration} minutes
Location: ${location}
${description ? `\nDescription: ${description}` : ''}

Please make sure you're ready to join at the scheduled time.

${organizerName ? `Meeting organized by ${organizerName}.` : ''}

Best regards,
Zilo Team
  `.trim();

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Meeting Reminder</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #f59e0b; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }
    .content { background-color: #fef3c7; padding: 30px; border-radius: 0 0 8px 8px; }
    .meeting-details { background-color: white; padding: 20px; border-radius: 8px; border-left: 4px solid #f59e0b; margin: 20px 0; }
    .detail-row { margin: 10px 0; }
    .label { font-weight: bold; color: #374151; }
    .value { color: #6b7280; }
    .footer { margin-top: 30px; text-align: center; color: #6b7280; font-size: 14px; }
    .reminder-badge { background-color: #dc2626; color: white; padding: 8px 16px; border-radius: 20px; font-size: 14px; font-weight: bold; display: inline-block; margin: 15px 0; }
    .countdown { background-color: #fef2f2; color: #dc2626; padding: 15px; border-radius: 8px; text-align: center; font-weight: bold; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🔔 Meeting Reminder</h1>
    <div class="reminder-badge">Starting in 15 minutes!</div>
  </div>
  
  <div class="content">
    <p>Hello <strong>${clientName}</strong>,</p>
    
    <div class="countdown">
      ⏰ Your meeting is starting in <strong>15 minutes</strong>
    </div>
    
    <div class="meeting-details">
      <h3 style="margin-top: 0; color: #f59e0b;">${meetingTitle}</h3>
      
      <div class="detail-row">
        <span class="label">📅 Date:</span>
        <span class="value">${formattedDate}</span>
      </div>
      
      <div class="detail-row">
        <span class="label">🕐 Time:</span>
        <span class="value">${meetingTime}</span>
      </div>
      
      <div class="detail-row">
        <span class="label">⏱️ Duration:</span>
        <span class="value">${duration} minutes</span>
      </div>
      
      <div class="detail-row">
        <span class="label">📍 Location:</span>
        <span class="value">${location}</span>
      </div>
      
      ${description ? `
      <div class="detail-row">
        <span class="label">📝 Description:</span>
        <span class="value">${description}</span>
      </div>
      ` : ''}
    </div>
    
    <p><strong>Please make sure you're ready to join at the scheduled time.</strong></p>
    
    ${organizerName ? `<p><em>Meeting organized by ${organizerName}.</em></p>` : ''}
    
    <div class="footer">
      <p>Best regards,<br>
      <strong>Zilo Team</strong></p>
      
      <p style="font-size: 12px; margin-top: 20px;">
        This is an automated reminder email from Zilo.
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();

  return { subject, html, text };
}

// Generate welcome email content for new user registration
export function generateWelcomeEmail(
  userEmail: string,
  userName?: string
): { subject: string; html: string; text: string } {
  const displayName = userName || userEmail.split('@')[0];
  
  const subject = 'Welcome to Zilo - Your Enterprise Meeting Platform';
  
  const text = `
Hello ${displayName},

Welcome to Zilo! Thank you for joining our enterprise-grade meeting management platform.

With Zilo, you can:
• Schedule and manage client meetings with ease
• Track meeting history and follow-ups
• Integrate with your calendar seamlessly
• Access advanced AI assistance for meeting management
• Collaborate with your team effectively

To get started:
1. Complete your profile setup
2. Connect your calendar
3. Schedule your first meeting
4. Explore our AI assistant features

If you have any questions or need assistance, our support team is here to help.

Welcome aboard!

Best regards,
The Zilo Team
  `.trim();

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Zilo</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #6366f1 0%, #3b82f6 100%); color: white; padding: 30px; border-radius: 12px 12px 0 0; text-align: center; }
    .logo { font-size: 32px; font-weight: bold; margin-bottom: 10px; }
    .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 12px 12px; }
    .welcome-message { background-color: white; padding: 25px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #6366f1; }
    .features { background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .feature-item { margin: 12px 0; padding: 8px 0; }
    .feature-icon { color: #6366f1; font-weight: bold; margin-right: 8px; }
    .getting-started { background-color: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0; border: 1px solid #dbeafe; }
    .cta-button { display: inline-block; background: linear-gradient(135deg, #6366f1 0%, #3b82f6 100%); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
    .footer { margin-top: 30px; text-align: center; color: #6b7280; font-size: 14px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">🗓️ Zilo</div>
    <h1 style="margin: 0; font-size: 24px;">Welcome to Zilo!</h1>
    <p style="margin: 10px 0 0 0; opacity: 0.9;">Your Enterprise Meeting Management Platform</p>
  </div>
  
  <div class="content">
    <div class="welcome-message">
      <h2 style="margin-top: 0; color: #6366f1;">Hello ${displayName}! 👋</h2>
      <p>Thank you for joining Zilo, the enterprise-grade meeting management platform trusted by business professionals worldwide.</p>
      <p>You now have access to powerful tools that will transform how you manage client meetings and business relationships.</p>
    </div>
    
    <div class="features">
      <h3 style="margin-top: 0; color: #374151;">What you can do with Zilo:</h3>
      <div class="feature-item">
        <span class="feature-icon">📅</span>
        <strong>Smart Scheduling:</strong> Schedule and manage client meetings with intelligent calendar integration
      </div>
      <div class="feature-item">
        <span class="feature-icon">📊</span>
        <strong>Meeting Analytics:</strong> Track meeting history, follow-ups, and client engagement
      </div>
      <div class="feature-item">
        <span class="feature-icon">🤖</span>
        <strong>AI Assistant:</strong> Get intelligent meeting recommendations and automated follow-ups
      </div>
      <div class="feature-item">
        <span class="feature-icon">🔒</span>
        <strong>Enterprise Security:</strong> Bank-grade security with SSO and data protection
      </div>
      <div class="feature-item">
        <span class="feature-icon">👥</span>
        <strong>Team Collaboration:</strong> Seamless collaboration with your team members
      </div>
    </div>
    
    <div class="getting-started">
      <h3 style="margin-top: 0; color: #1e40af;">Ready to get started?</h3>
      <p><strong>1.</strong> Complete your profile setup</p>
      <p><strong>2.</strong> Connect your calendar for seamless integration</p>
      <p><strong>3.</strong> Schedule your first client meeting</p>
      <p><strong>4.</strong> Explore our AI assistant features</p>
    </div>
    
    <div class="footer">
      <p>Need help getting started? Our support team is here to assist you.</p>
      <p style="font-size: 12px; margin-top: 20px; opacity: 0.7;">
        This is an automated welcome email from Zilo.<br>
        © 2025 Nexsys IA Consulting. All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();

  return { subject, html, text };
}

// Generate password reset email content
export function generatePasswordResetEmail(
  userEmail: string,
  resetLink: string,
  userName?: string
): { subject: string; html: string; text: string } {
  const displayName = userName || userEmail.split('@')[0];
  
  const subject = 'Reset Your Zilo Password';
  
  const text = `
Hello ${displayName},

We received a request to reset your password for your Zilo account.

To reset your password, please click the link below:
${resetLink}

This link will expire in 24 hours for security reasons.

If you didn't request this password reset, please ignore this email. Your password will remain unchanged.

For security reasons:
• Never share this reset link with anyone
• Make sure you're on the official Zilo website when entering your new password
• Choose a strong, unique password

If you're having trouble with the link, copy and paste it into your browser.

Best regards,
The Zilo Team
  `.trim();

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Zilo Password</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); color: white; padding: 30px; border-radius: 12px 12px 0 0; text-align: center; }
    .logo { font-size: 32px; font-weight: bold; margin-bottom: 10px; }
    .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 12px 12px; }
    .reset-message { background-color: white; padding: 25px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626; }
    .security-notice { background-color: #fef3cd; padding: 20px; border-radius: 8px; margin: 20px 0; border: 1px solid #fde68a; }
    .reset-button { display: inline-block; background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); color: white; padding: 16px 32px; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; font-size: 16px; }
    .reset-link { background-color: #f3f4f6; padding: 15px; border-radius: 6px; margin: 15px 0; word-break: break-all; font-family: monospace; font-size: 14px; }
    .footer { margin-top: 30px; text-align: center; color: #6b7280; font-size: 14px; }
    .warning { color: #d97706; font-weight: bold; }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">🗓️ Zilo</div>
    <h1 style="margin: 0; font-size: 24px;">Password Reset Request</h1>
    <p style="margin: 10px 0 0 0; opacity: 0.9;">Secure your account access</p>
  </div>
  
  <div class="content">
    <div class="reset-message">
      <h2 style="margin-top: 0; color: #dc2626;">Hello ${displayName}! 🔐</h2>
      <p>We received a request to reset the password for your Zilo account (<strong>${userEmail}</strong>).</p>
      <p>If you made this request, click the button below to reset your password:</p>
      
      <div style="text-align: center; margin: 25px 0;">
        <a href="${resetLink}" class="reset-button">Reset My Password</a>
      </div>
      
      <p class="warning">⏰ This link will expire in 24 hours for security reasons.</p>
    </div>
    
    <div class="security-notice">
      <h3 style="margin-top: 0; color: #d97706;">🛡️ Security Notice</h3>
      <p><strong>If you didn't request this password reset:</strong></p>
      <ul style="margin: 10px 0;">
        <li>Please ignore this email - your password will remain unchanged</li>
        <li>Consider changing your password if you suspect unauthorized access</li>
        <li>Contact our support team if you have security concerns</li>
      </ul>
      
      <p><strong>For your security:</strong></p>
      <ul style="margin: 10px 0;">
        <li>Never share this reset link with anyone</li>
        <li>Make sure you're on the official Zilo website</li>
        <li>Choose a strong, unique password</li>
      </ul>
    </div>
    
    <div style="background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
      <p><strong>Having trouble with the button?</strong> Copy and paste this link into your browser:</p>
      <div class="reset-link">${resetLink}</div>
    </div>
    
    <div class="footer">
      <p>Need help? Contact our support team - we're here to help!</p>
      <p style="font-size: 12px; margin-top: 20px; opacity: 0.7;">
        This is an automated security email from Zilo.<br>
        © 2025 Nexsys IA Consulting. All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();

  return { subject, html, text };
}